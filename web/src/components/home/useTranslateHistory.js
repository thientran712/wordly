"use client";

// Logic lịch sử dịch (tải trang, xoá mềm + hoàn tác, xoá hết mục chưa lưu) — dùng
// chung cho giao diện cũ (TranslateHistory) và UI Cozy (components/v2/translate).
import { useState, useEffect, useCallback, useRef } from "react";
import { vnDayKey, vnDayLabel } from "@/lib/ui/vn-day";
function groupByDate(history) {
  const map = new Map();
  for (const entry of history) {
    const day = vnDayKey(entry.saved_at || entry.date);
    if (!map.has(day)) map.set(day, []);
    map.get(day).push(entry);
  }
  return Array.from(map.entries()).map(([day, entries]) => ({
    day,
    dateLabel: vnDayLabel(day, new Date(), formatDate),
    entries,
  }));
}

function formatDate(iso) {
  const d = new Date(iso);
  // iso là "YYYY-MM-DD" (ngày VN) → đọc như nửa đêm UTC, định dạng theo UTC để không lệch ngày
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric", timeZone: "UTC" });
}

const PAGE_SIZE = 20;

export function useTranslateHistory({ refreshToken, isLoggedIn = false }) {
  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState("history"); // 'history' | 'suggestions'
  const [confirmClear, setConfirmClear] = useState(false);
  // Thanh "Hoàn tác" sau khi xoá — xoá là xoá mềm, ids lấy từ API
  const [undo, setUndo] = useState(null); // { label, ids, snapshot }
  const undoTimer = useRef(null);

  const fetchHistory = useCallback(async () => {
    if (!isLoggedIn) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/translate-history?limit=${PAGE_SIZE}&offset=0`);
      const data = await res.json();
      setGroups(groupByDate(data.history || []));
      setHasMore(data.hasMore ?? false);
      setOffset(PAGE_SIZE);
    } catch {
      setGroups([]);
      setHasMore(false);
    } finally {
      setIsLoading(false);
    }
  }, [isLoggedIn]);

  const loadMore = async () => {
    setIsLoadingMore(true);
    try {
      const res = await fetch(`/api/translate-history?limit=${PAGE_SIZE}&offset=${offset}`);
      const data = await res.json();
      setGroups(prev => {
        // Merge new entries into existing groups by date
        const merged = [...prev];
        for (const entry of (data.history || [])) {
          const day = vnDayKey(entry.saved_at);
          const existing = merged.find(g => g.day === day);
          if (existing) {
            existing.entries.push(entry);
          } else {
            merged.push({
              day,
              dateLabel: vnDayLabel(day, new Date(), formatDate),
              entries: [entry],
            });
          }
        }
        return merged;
      });
      setHasMore(data.hasMore ?? false);
      setOffset(prev => prev + PAGE_SIZE);
    } catch {
      // silently fail — existing entries stay visible
    } finally {
      setIsLoadingMore(false);
    }
  };

  useEffect(() => { fetchHistory(); }, [fetchHistory, refreshToken]);

  const showUndo = (label, ids, snapshot) => {
    clearTimeout(undoTimer.current);
    setUndo({ label, ids, snapshot });
    undoTimer.current = setTimeout(() => setUndo(null), 6000);
  };

  const removeWhere = (pred) =>
    setGroups(prev => prev.map(g => ({ ...g, entries: g.entries.filter(e => !pred(e)) }))
      .filter(g => g.entries.length > 0));

  const handleDelete = async (id) => {
    const snapshot = groups;
    removeWhere(e => e.id === id);
    const res = await fetch(`/api/translate-history?id=${id}`, { method: "DELETE" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.ids?.length) showUndo("Đã xoá 1 mục", data.ids, snapshot);
  };

  // "Xoá hết" chỉ xoá mục CHƯA lưu — từ đã lưu luôn được giữ (server cũng làm vậy)
  const handleClear = async () => {
    setConfirmClear(false);
    const snapshot = groups;
    removeWhere(e => !e.is_saved);
    const res = await fetch("/api/translate-history", { method: "DELETE" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.ids?.length) showUndo(`Đã xoá ${data.ids.length} mục`, data.ids, snapshot);
  };

  const handleUndo = async () => {
    if (!undo) return;
    clearTimeout(undoTimer.current);
    setGroups(undo.snapshot);
    const ids = undo.ids;
    setUndo(null);
    await fetch("/api/translate-history/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).catch(() => null);
  };

  const unsavedCount = groups.reduce((s, g) => s + g.entries.filter(e => !e.is_saved).length, 0);

  const totalCount = groups.reduce((s, g) => s + g.entries.length, 0);

  return {
    groups, isLoading, isLoadingMore, hasMore, loadMore, collapsed, setCollapsed, activeTab, setActiveTab,
    confirmClear, setConfirmClear, undo, handleDelete, handleClear, handleUndo, unsavedCount, totalCount,
  };
}
