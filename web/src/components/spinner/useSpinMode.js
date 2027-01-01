"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { trackEvent } from "@/lib/analytics";
import { excludeSpun, ieltsTimerSeconds, recommendedFramework, IELTS_FRAMEWORKS, INTERVIEW_FRAMEWORKS } from "@/lib/spinner/spin";

// Logic Luyện nói tự do (/speak) — tách khỏi trang ở lát G để giao diện cũ (SpeakV1)
// và Cozy (components/v2/speak) dùng chung. Hành vi + API giữ nguyên.


// Fetches + owns the spun-history list for one item_type, shared by every
// mode so the history panel and the spin-pool exclusion logic stay in sync.
//
// The most-recently-landed item is tracked separately as `pendingId` and kept
// OUT of `excludedIds` on purpose: it's already saved to history (so it shows
// up in the history panel right away), but it stays visible/spinnable in the
// wheel until the user spins again. `commitPending()` is called from
// ReelSpinner's onSpinStart right as a new spin begins — it folds the pending
// id into the real exclusion set and returns the up-to-date id set
// synchronously, so that very spin already excludes it (not just the next
// render after).
function useSpinHistory(itemType) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [pendingId, setPendingId] = useState(null);
  const pendingIdRef = useRef(null);

  const refresh = useCallback(() => {
    fetch(`/api/spinner/history?item_type=${itemType}`)
      .then((r) => r.json())
      .then((d) => { setItems(d.items || []); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, [itemType]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { pendingIdRef.current = pendingId; }, [pendingId]);

  const excludedIds = useMemo(() => {
    const ids = new Set(items.map((i) => i.id));
    if (pendingId != null) ids.delete(pendingId);
    return ids;
  }, [items, pendingId]);

  const logSpin = useCallback((id, label) => {
    if (!id) return;
    setItems((prev) => [{ id, label, spun_at: new Date().toISOString() }, ...prev]);
    setPendingId(id);
    trackEvent("spin", { item_type: itemType });
    fetch("/api/spinner/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: id, item_type: itemType }),
    }).catch(() => {});
  }, [itemType]);

  // Called at the start of a new spin — folds the previously-pending id into
  // the real exclusion set and hands back the fresh Set synchronously.
  const commitPending = useCallback(() => {
    if (pendingIdRef.current == null) return excludedIds;
    const ids = new Set(excludedIds);
    ids.add(pendingIdRef.current);
    setPendingId(null);
    return ids;
  }, [excludedIds]);

  const removeFromHistory = useCallback((id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setPendingId((prev) => (prev === id ? null : prev));
    fetch("/api/spinner/history", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: id, item_type: itemType }),
    }).catch(() => {});
  }, [itemType]);

  return { items, loaded, excludedIds, logSpin, commitPending, removeFromHistory };
}

// AI-generated vocab suggestions for the currently-landed question. Fetches
// fresh every time (no caching, per user's choice — variety over reuse) so
// spinning the same question twice yields different suggested words. Failure
// just resolves to an empty array — this is a bonus feature that should
// never block or error out the core spin/speak flow.
function useVocabSuggestions() {
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);

  const fetchFor = useCallback((question, kind) => {
    if (!question) { setWords([]); setLoading(false); return; }
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setWords([]);
    fetch("/api/spinner/vocab-suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, kind }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (requestIdRef.current !== requestId) return; // stale response from a previous spin
        setWords(d.words || []);
      })
      .catch(() => {
        if (requestIdRef.current === requestId) setWords([]);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) setLoading(false);
      });
  }, []);

  return { words, loading, fetchFor };
}

const MODE_CONFIG = {
  topics: { itemType: "topic", vocabKind: "ielts", initialCategory: null, frameworks: IELTS_FRAMEWORKS },
  interview: { itemType: "interview", vocabKind: "interview", initialCategory: "behavioral", frameworks: INTERVIEW_FRAMEWORKS },
  deepTalk: { itemType: "deep_talk", vocabKind: "deep_talk", initialCategory: null, frameworks: undefined },
};

// IELTS tải cả kho một lần rồi lọc Part ở máy; Phỏng vấn / Deep Talk tải lại theo nhóm.
function poolUrl(mode, category) {
  if (mode === "topics") return "/api/spinner/topics?language=en";
  if (mode === "interview") return `/api/spinner/interview?category=${category}`;
  return `/api/spinner/deep-talk${category ? `?category=${category}` : ""}`;
}

/** Trạng thái một chế độ quay: kho câu, nhóm lọc, câu vừa trúng, lịch sử, gợi ý từ, hộp hẹn giờ. */
export function useSpinMode(mode) {
  const cfg = MODE_CONFIG[mode];
  const [all, setAll] = useState([]);
  const [category, setCategoryRaw] = useState(cfg.initialCategory);
  const [landed, setLanded] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const history = useSpinHistory(cfg.itemType);
  const vocab = useVocabSuggestions();

  const url = poolUrl(mode, category);
  useEffect(() => {
    fetch(url)
      .then((r) => r.json())
      .then((d) => setAll(d.topics || d.questions || []))
      .catch(() => setAll([]));
  }, [url]);

  // IELTS lọc Part ở máy; lọc ra rỗng thì dùng cả kho.
  const pool = useMemo(() => {
    if (mode !== "topics") return all;
    const filtered = category ? all.filter((t) => t.category === category) : all;
    return filtered.length > 0 ? filtered : all;
  }, [mode, all, category]);

  const items = useMemo(() => excludeSpun(pool, history.excludedIds), [pool, history.excludedIds]);

  const handleLanded = (item) => {
    setLanded(item);
    history.logSpin(item?.id, item?.text);
    vocab.fetchFor(item?.text, cfg.vocabKind);
  };

  const handleSpinStart = () => excludeSpun(pool, history.commitPending());

  // Phỏng vấn luôn có một nhóm (không có "tất cả").
  const setCategory = (v) => setCategoryRaw(mode === "interview" ? v || "behavioral" : v);

  return {
    category, setCategory, items, landed, handleLanded, handleSpinStart, timerOpen, setTimerOpen, history, vocab,
    timerSeconds: mode === "topics" ? ieltsTimerSeconds(landed) : 90,
    frameworks: cfg.frameworks,
    recommendedFrameworkId: recommendedFramework(mode, landed),
  };
}
