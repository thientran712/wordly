"use client";

// State + API của trang Nguồn từ (/api/word-source + từ đã lưu để ghim); gửi server sau 1 giây
// không sửa. Tách khỏi page.js để bản cũ (v1) và bản Cozy (v2) dùng chung.
import { useEffect, useRef, useState } from "react";
import { MAX_PINNED, normalizeWordSource } from "@/lib/word-source/pool";
import { togglePin, validPinCount, pinnableWords, filterPinnable } from "@/lib/word-source/ui";

const UPLOAD_MS = 1000;
const getJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

function loadAll() {
  return Promise.all([getJson("/api/word-source"), getJson("/api/translate-history?saved=1&limit=200")])
    .then(([w, h]) => ({ settings: normalizeWordSource(w.settings), words: pinnableWords(h.history) }));
}

export function useWordSource() {
  const [phase, setPhase] = useState("loading"); // loading | error | ready
  const [settings, setSettings] = useState(null);
  const [words, setWords] = useState([]);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const savedSettings = useRef(null);
  const timer = useRef(null);
  const toastTimer = useRef(null);

  const apply = ({ settings: s, words: w }) => {
    savedSettings.current = s;
    setSettings(s);
    setWords(w);
    setPhase("ready");
  };

  useEffect(() => {
    loadAll().then(apply).catch(() => setPhase("error"));
    return () => { clearTimeout(timer.current); clearTimeout(toastTimer.current); };
  }, []);

  const retry = () => { setPhase("loading"); loadAll().then(apply).catch(() => setPhase("error")); };

  const upload = async (sent) => {
    try {
      const res = await fetch("/api/word-source", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sent),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error);
      savedSettings.current = normalizeWordSource(d.settings);
      setError("");
      setSaved(true);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e.message || "Không lưu được, thử lại nhé.");
      setSettings(savedSettings.current);
    }
  };

  const update = (next) => {
    setSettings(next);
    setNotice("");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => upload(next), UPLOAD_MS);
  };

  const pin = (id) => {
    const r = togglePin(settings, id);
    if (r.result === "limit") { setNotice(`Tối đa ${MAX_PINNED} từ ghim`); return; }
    update(r.settings);
  };

  const savedIds = new Set(words.map((w) => w.id));
  const pinCount = settings ? validPinCount(settings, savedIds) : 0;
  const shown = settings ? filterPinnable(words, query, settings.pinned_ids) : [];

  return { phase, settings, words, query, setQuery, saved, notice, error, retry, update, pin, pinCount, shown };
}
