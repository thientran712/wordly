"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dedupeSaved } from "@/lib/learning/vocabulary";
import { REMINDED_PAGE_SIZE, groupReminded, shouldLoadMoreReminded, remindedWithin7Days } from "@/lib/learning/reminded";
import { normalizeWordSource } from "@/lib/word-source/pool";
import { togglePin } from "@/lib/word-source/ui";

// Dữ liệu Sổ từ → Từ của tôi (plan Phase 2 lát C). Chỉ gọi API có sẵn:
// /api/translate-history (từ đã lưu + lịch ôn), /api/billing/status (n/30),
// /api/word-source (ghim), /api/suggestion-log (đã nhắc), /api/learning/schedule (Nhớ rồi/Còn khó),
// DELETE + /restore (xoá có hoàn tác).
const UNDO_MS = 6000;

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
};

async function fetchSaved() {
  const d = await getJson("/api/translate-history?saved=1&limit=200");
  return dedupeSaved(d.history);
}

export async function fetchRemindedItems() {
  const all = [];
  for (let pages = 1; ; pages++) {
    const page = await getJson(`/api/suggestion-log?limit=${REMINDED_PAGE_SIZE}&offset=${all.length}`);
    const items = page.items || [];
    all.push(...items);
    if (!shouldLoadMoreReminded({ lastPage: items, hasMore: page.hasMore, pagesLoaded: pages })) break;
  }
  return all;
}

export function useNotebook() {
  const [status, setStatus] = useState("loading"); // loading | ok | error
  const [words, setWords] = useState([]);
  const [billing, setBilling] = useState(null);
  const [pinSettings, setPinSettings] = useState(null);
  const [reminded, setReminded] = useState({ status: "idle", sections: [], words: [] });
  const [undo, setUndo] = useState(null); // { label, ids }
  const [notice, setNotice] = useState(null);
  const undoTimer = useRef(null);

  const load = useCallback(() => {
    fetchSaved()
      .then((list) => { setWords(list); setStatus("ok"); })
      .catch(() => setStatus("error"));
  }, []);

  useEffect(() => {
    load();
    getJson("/api/billing/status").then(setBilling).catch(() => {});
    getJson("/api/word-source").then((d) => setPinSettings(normalizeWordSource(d.settings))).catch(() => {});
    return () => clearTimeout(undoTimer.current);
  }, [load]);

  const loadReminded = useCallback(() => {
    setReminded((r) => ({ ...r, status: "loading" }));
    fetchRemindedItems()
      .then((items) => {
        const now = new Date();
        setReminded({ status: "ok", sections: groupReminded(items, now), words: remindedWithin7Days(items, now) });
      })
      .catch(() => setReminded({ status: "error", sections: [], words: [] }));
  }, []);

  const retry = () => { setStatus("loading"); load(); };

  const pinnedIds = pinSettings?.pinned_ids ?? [];

  /** → "pinned" | "unpinned" | "limit" | "error" */
  const togglePinned = async (id) => {
    if (!pinSettings) return "error";
    const { settings: next, result } = togglePin(pinSettings, id);
    if (result === "limit") return "limit";
    const before = pinSettings;
    setPinSettings(next);
    try {
      const res = await fetch("/api/word-source", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error();
      return result;
    } catch {
      setPinSettings(before);
      return "error";
    }
  };

  /** Nhớ rồi / Còn khó / Nhắc thưa hơn → cập nhật lịch ôn tại chỗ. */
  const rate = async (word, rating) => {
    const res = await fetch("/api/learning/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entry_type: "translate_history", entry_id: word.id, rating }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const upd = await res.json();
    const patch = { state: upd.state, review_count: upd.review_count, due_at: upd.due_at };
    setWords((list) => list.map((w) => (w.id === word.id ? { ...w, ...patch } : w)));
    return { ...word, ...patch, scheduled_days: upd.scheduled_days };
  };

  const remove = async (word) => {
    const res = await fetch(`/api/translate-history?id=${encodeURIComponent(word.id)}`, { method: "DELETE" });
    if (!res.ok) { setNotice("Chưa xoá được, thử lại nhé."); return false; }
    const { ids } = await res.json().catch(() => ({}));
    setWords((list) => list.filter((w) => w.id !== word.id));
    clearTimeout(undoTimer.current);
    setUndo({ label: `Đã xoá “${word.source_text}”`, ids: ids?.length ? ids : [word.id] });
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
    return true;
  };

  const restore = async () => {
    const u = undo;
    if (!u) return;
    clearTimeout(undoTimer.current);
    setUndo(null);
    const res = await fetch("/api/translate-history/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: u.ids }),
    });
    if (!res.ok) setNotice(res.status === 402 ? "Sổ từ đã đủ 30 từ, không khôi phục được." : "Chưa hoàn tác được, thử lại nhé.");
    load();
  };

  return {
    status, words, billing, pinnedIds, pinReady: Boolean(pinSettings), reminded, undo, notice,
    retry, loadReminded, togglePinned, rate, remove, restore, clearNotice: () => setNotice(null),
  };
}
