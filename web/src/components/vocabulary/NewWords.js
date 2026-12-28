"use client";

// Tab "Từ mới" — kho từ theo chủ đề (dời từ trang /vocabulary-chat cũ), bản web
// của TopicVocabularyView (iOS): một dòng tóm tắt bộ lọc + nút "Lọc" mở Modal
// (thay 3 dropdown chiếm chỗ), tìm kiếm, bấm từ → chi tiết + "Lưu từ này".
// Server lọc + phân trang (40 từ/lần), không kéo cả bảng ~7.5k từ.
import { useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/ListState";
import NewWordDetail from "@/components/vocabulary/NewWordDetail";
import { EXAM_GOALS } from "@/lib/learning/exam-goals";
import { TOPICS } from "@/lib/ai/topic-classifier";
import {
  activeFilterCount,
  filterApplyLabel,
  filterButtonLabel,
  filterSummary,
} from "@/lib/learning/vocabulary";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PAGE_SIZE = 40;
const NO_FILTERS = { exam: null, topic: null, level: null };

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

export default function NewWords() {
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <p className="flex-1 min-w-0 truncate text-sm font-semibold" style={{ color: "var(--ink)" }}>
          {filterSummary(filters)}
        </p>
        <Button
          variant="secondary"
          icon={SlidersHorizontal}
          onClick={() => setShowFilters(true)}
          style={n > 0 ? { background: "var(--green-subtle)", color: "var(--electric-text)", borderColor: "var(--green-subtle-border)" } : undefined}
        >
          {filterButtonLabel(n)}
        </Button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--ink-soft)" }} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm từ, ví dụ: travel"
          aria-label="Tìm từ"
          className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm focus:outline-none"
          style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--ink)" }}
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Xoá từ khoá"
            className="absolute right-3 top-1/2 -translate-y-1/2 no-min-h"
            style={{ color: "var(--ink-soft)" }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {status === "loading" && <LoadingState />}
      {status === "error" && (
        <ErrorState
          message="Không tải được từ vựng. Kiểm tra mạng rồi thử lại nhé."
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}
      {status === "ok" && words.length === 0 && (
        <EmptyState icon={Search} title="Không có từ phù hợp" message="Thử bỏ bớt bộ lọc hoặc đổi từ khoá." />
      )}
      {status === "ok" && words.length > 0 && (
        <>
          <ul className="flex flex-col gap-2.5">
            {words.map((w) => (
              <li key={w.id}>
                <Card
                  as="button"
                  type="button"
                  onClick={() => setSelected(w)}
                  padding="0.875rem"
                  className="w-full text-left no-min-h transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <span className="font-bold" style={{ color: "var(--ink)" }}>{w.word}</span>
                    {w.pos && <Badge>{w.pos}</Badge>}
                    <span className="flex-1" />
                    {w.level && <Badge tone="accent">{w.level}</Badge>}
                  </span>
                  {w.def_en && (
                    <span className="block text-[13px] mt-1 line-clamp-2" style={{ color: "var(--ink-soft)" }}>{w.def_en}</span>
                  )}
                  {w.topicLabel && (
                    <span className="block text-[11px] font-semibold mt-1" style={{ color: "var(--ink-ghost)" }}>{w.topicLabel}</span>
                  )}
                </Card>
              </li>
            ))}
          </ul>
          {total != null && words.length < total && (
            <Button variant="secondary" fullWidth disabled={loadingMore} onClick={loadMore}>
              {loadingMore ? "Đang tải…" : `Xem thêm ${Math.min(PAGE_SIZE, total - words.length)} từ`}
            </Button>
          )}
        </>
      )}

      {showFilters && (
        <Modal onClose={() => setShowFilters(false)} maxWidth="32rem">
          <div className="flex items-center gap-3 pr-10 mb-5">
            <h2 className="text-lg font-bold" style={{ color: "var(--ink)" }}>Lọc từ</h2>
            {n > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setFilters(NO_FILTERS)}>Bỏ lọc</Button>
            )}
          </div>
          <div className="flex flex-col gap-5 mb-6">
            <ChipGroup
              title="Kỳ thi"
              options={EXAM_GOALS.map((g) => ({ key: g.key, label: withCount(g, counts.exam) }))}
              value={filters.exam}
              onToggle={(v) => toggle("exam", v)}
            />
            <ChipGroup
              title="Chủ đề"
              options={TOPICS.map((t) => ({ key: t.key, label: withCount(t, counts.topic) }))}
              value={filters.topic}
              onToggle={(v) => toggle("topic", v)}
            />
            <ChipGroup
              title="Trình độ"
              options={LEVELS.map((lv) => ({ key: lv, label: lv }))}
              value={filters.level}
              onToggle={(v) => toggle("level", v)}
            />
          </div>
          <Button size="lg" fullWidth disabled={status === "loading"} onClick={() => setShowFilters(false)}>
            {filterApplyLabel(status === "ok" ? total : null)}
          </Button>
        </Modal>
      )}

      {selected && <NewWordDetail key={selected.id} word={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

const withCount = (o, counts) => `${o.icon} ${o.label}${counts ? ` (${counts[o.key] || 0})` : ""}`;

/** Nhóm chip chọn một; bấm lại chip đang chọn để bỏ. Chọn là áp ngay. */
function ChipGroup({ title, options, value, onToggle }) {
  return (
    <div>
      <p className="text-[13px] font-bold mb-2" style={{ color: "var(--ink-soft)" }}>{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.key === value;
          return (
            <Button
              key={o.key}
              variant="secondary"
              size="sm"
              aria-pressed={on}
              onClick={() => onToggle(o.key)}
              style={on ? { background: "var(--green-subtle)", color: "var(--electric-text)", borderColor: "var(--electric-border)" } : undefined}
            >
              {o.label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
