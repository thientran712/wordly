"use client";

// Logic Kho từ (tách khỏi NewWords ở lát G để bản Cozy dùng chung): bộ lọc kỳ thi/chủ đề/
// trình độ, tìm (chờ 300ms), server lọc + phân trang 40 từ/lần qua /api/words/by-topic.
import { useEffect, useRef, useState } from "react";
import { activeFilterCount } from "@/lib/learning/vocabulary";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const PAGE_SIZE = 40;
export const NO_FILTERS = { exam: null, topic: null, level: null };


async function fetchWords({ exam, topic, level }, q, offset, withCounts) {
  const params = new URLSearchParams({ offset: String(offset) });
  if (exam) params.set("exam", exam);
  if (topic) params.set("topic", topic);
  if (level) params.set("level", level);
  if (q) params.set("q", q);
  if (withCounts) params.set("counts", "1");
  const res = await fetch(`/api/words/by-topic?${params}`);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function useNewWords() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const [list, setList] = useState({ status: "loading", words: [], total: null });
  const [counts, setCounts] = useState({ exam: null, topic: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const countsLoaded = useRef(false);

  // Đổi bộ lọc / từ khoá → tải lại trang đầu (gõ phím chờ 300ms)
  useEffect(() => {
    let cancelled = false;
    const q = query.trim();
    const timer = setTimeout(() => {
      setList((l) => ({ ...l, status: "loading" }));
      fetchWords(filters, q, 0, !countsLoaded.current)
        .then((data) => {
          if (cancelled) return;
          setList({ status: "ok", words: data.words || [], total: data.total ?? 0 });
          if (data.examCounts || data.topicCounts) {
            countsLoaded.current = true;
            setCounts({ exam: data.examCounts || null, topic: data.topicCounts || null });
          }
        })
        .catch(() => { if (!cancelled) setList({ status: "error", words: [], total: null }); });
    }, q ? 300 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [filters, query, reloadKey]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await fetchWords(filters, query.trim(), list.words.length, false);
      setList((l) => ({ ...l, words: [...l.words, ...(data.words || [])] }));
    } catch {
      // Giữ danh sách đang có; người dùng bấm lại được
    } finally {
      setLoadingMore(false);
    }
  };

  const toggle = (key, value) => setFilters((f) => ({ ...f, [key]: f[key] === value ? null : value }));
  const n = activeFilterCount(filters);
  const { status, words, total } = list;

  return { filters, setFilters, query, setQuery, counts, loadingMore, showFilters, setShowFilters, selected, setSelected, loadMore, toggle, n, status, words, total, retry: () => setReloadKey((k) => k + 1) };
}
