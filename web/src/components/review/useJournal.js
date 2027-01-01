"use client";

// Logic sổ câu hay (tách khỏi Journal ở lát G để bản Cozy dùng chung): thêm nhanh,
// nhóm theo ngày, xoá có "Hoàn tác" (server xoá mềm, khôi phục qua POST /api/journal/restore).
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { removeEntry, restoreEntry } from "@/lib/learning/journal-undo";

const UNDO_MS = 6000;

export function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return "vừa xong";
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} ngày trước`;
  return new Date(dateStr).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function groupByDate(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const key = new Date(entry.created_at).toLocaleDateString("vi-VN", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return [...groups.entries()];
}

function fetchEntries() {
  return fetch("/api/journal").then(async (res) => {
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "load failed");
    return d.entries || [];
  });
}

export function useJournal() {
  const [entries, setEntries] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [content, setContent] = useState("");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState(null); // lỗi thêm / xoá / hoàn tác
  const [undo, setUndo] = useState(null); // { removed, deleting: Promise<boolean> }
  const undoTimer = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    fetchEntries()
      .then((list) => { setEntries(list); setStatus("ready"); })
      .catch(() => setStatus("error"));
    return () => clearTimeout(undoTimer.current);
  }, []);

  const reload = () => {
    setStatus("loading");
    fetchEntries()
      .then((list) => { setEntries(list); setStatus("ready"); })
      .catch(() => setStatus("error"));
  };

  const add = async (e) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || adding) return;
    setAdding(true);
    setNotice(null);
    try {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.entry) throw new Error("add failed");
      setEntries((prev) => [d.entry, ...prev]);
      setContent("");
      inputRef.current?.focus();
      trackEvent("journal_entry_create");
    } catch {
      setNotice("Chưa lưu được ghi chú — thử lại nhé.");
    } finally {
      setAdding(false);
    }
  };

  const remove = (id) => {
    const { entries: rest, removed } = removeEntry(entries, id);
    if (!removed) return;
    setEntries(rest);
    setNotice(null);
    const deleting = fetch(`/api/journal?id=${encodeURIComponent(id)}`, { method: "DELETE" })
      .then((res) => res.ok)
      .catch(() => false);
    clearTimeout(undoTimer.current);
    setUndo({ removed, deleting });
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
    deleting.then((ok) => {
      if (ok) return;
      // Server chưa xoá → đưa mục về chỗ cũ, thôi hiện "Hoàn tác"
      setEntries((prev) => restoreEntry(prev, removed));
      setUndo((u) => (u?.removed === removed ? null : u));
      setNotice("Chưa xoá được — thử lại nhé.");
    });
  };

  const handleUndo = async () => {
    if (!undo) return;
    const { removed, deleting } = undo;
    clearTimeout(undoTimer.current);
    setUndo(null);
    setEntries((prev) => restoreEntry(prev, removed));
    // Đợi lệnh xoá xong rồi mới khôi phục, kẻo khôi phục chạy trước xoá
    if (!(await deleting)) return;
    const ok = await fetch("/api/journal/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [removed.entry.id] }),
    })
      .then((res) => res.ok)
      .catch(() => false);
    if (!ok) {
      setEntries((prev) => removeEntry(prev, removed.entry.id).entries);
      setNotice("Chưa hoàn tác được — thử lại nhé.");
    }
  };

  return { entries, status, content, setContent, adding, notice, undo, inputRef, reload, add, remove, handleUndo };
}
