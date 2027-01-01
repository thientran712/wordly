"use client";

// Sổ từ → Kho từ (spec §4.4 ⑨, lát G): kho ~7.5k từ theo kỳ thi / chủ đề / trình độ.
// Logic + API giữ nguyên qua useNewWords (dùng chung với NewWords v1); đây chỉ là lớp Cozy.
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import Card from "@/components/ui/cozy/Card";
import CefrTag from "@/components/ui/cozy/CefrTag";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import ListState from "@/components/ui/cozy/ListState";
import { LEVELS, NO_FILTERS, PAGE_SIZE, useNewWords } from "@/components/vocabulary/useNewWords";
import { EXAM_GOALS } from "@/lib/learning/exam-goals";
import { TOPICS } from "@/lib/ai/topic-classifier";
import { filterApplyLabel, filterButtonLabel, filterSummary } from "@/lib/learning/vocabulary";
import BankWordSheet from "./BankWordSheet";

const withCount = (o, counts) => `${o.label}${counts ? ` · ${counts[o.key] || 0}` : ""}`;

export default function WordBank() {
  const {
    filters, setFilters, query, setQuery, counts, loadingMore, showFilters, setShowFilters,
    selected, setSelected, loadMore, toggle, n, status, words, total, retry,
  } = useNewWords();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Đang xem</span>
          <p className="cz-text-title-3 truncate">{filterSummary(filters)}</p>
        </div>
        <CozyButton tone={n > 0 ? "sky" : "white"} icon="k-settings" onClick={() => setShowFilters(true)}>
          {filterButtonLabel(n)}
        </CozyButton>
      </div>

      <label className="flex items-center gap-2 px-3" style={{ background: "var(--cz-card)", borderRadius: "var(--cz-radius-pill)", boxShadow: "var(--cz-shadow-chip)", minHeight: 48 }}>
        <Icon name="k-search" size={22} style={{ color: "var(--cz-ink-soft)" }} />
        <span className="sr-only">Tìm từ</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm từ, ví dụ: travel"
          className="flex-1 min-w-0 bg-transparent outline-none cz-text-body"
          style={{ color: "var(--cz-ink)", minHeight: 44 }}
        />
        {query && (
          <IconButton icon="k-close" label="Xoá từ khoá" onClick={() => setQuery("")} style={{ boxShadow: "none", background: "transparent" }} />
        )}
      </label>

      {status === "loading" && <ListState state="loading" title="Đang mở kho từ…" />}
      {status === "error" && (
        <ListState state="error" title="Không tải được từ vựng" description="Kiểm tra mạng rồi thử lại nhé." actionLabel="Thử lại" onAction={retry} />
      )}
      {status === "ok" && words.length === 0 && (
        <ListState state="empty" title="Không có từ phù hợp" description="Thử bỏ bớt bộ lọc hoặc đổi từ khoá." />
      )}
      {status === "ok" && words.length > 0 && (
        <>
          <Card padding="0 14px">
            <ul className="flex flex-col">
              {words.map((w, i) => (
                <li key={w.id} style={i ? { borderTop: "2px solid var(--cz-line)" } : undefined}>
                  <button
                    type="button"
                    onClick={() => setSelected(w)}
                    className="w-full flex items-start gap-3 text-left"
                    style={{ minHeight: 56, padding: "10px 0", color: "var(--cz-ink)" }}
                  >
                    <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="flex items-center gap-2 flex-wrap">
                        <span className="cz-text-title-3">{w.word}</span>
                        {w.pos && <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{w.pos}</span>}
                      </span>
                      {w.def_en && <span className="cz-text-body-soft line-clamp-2" style={{ color: "var(--cz-ink-soft)" }}>{w.def_en}</span>}
                      {w.topicLabel && <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{w.topicLabel}</span>}
                    </span>
                    <span className="flex items-center gap-1 shrink-0 pt-1">
                      <CefrTag level={w.level} />
                      <Icon name="k-chevron" size={20} style={{ color: "var(--cz-ink-soft)" }} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          {total != null && words.length < total && (
            <CozyButton tone="white" block loading={loadingMore} onClick={loadMore}>
              {loadingMore ? "Đang tải…" : `Xem thêm ${Math.min(PAGE_SIZE, total - words.length)} từ`}
            </CozyButton>
          )}
        </>
      )}

      {showFilters && (
        <BottomSheet onClose={() => setShowFilters(false)} ariaLabel="Lọc từ">
          <div className="flex flex-col gap-5 pt-1">
            <div className="flex items-center gap-3 pr-12">
              <h2 className="cz-text-title-2">Lọc từ</h2>
              {n > 0 && <CozyButton tone="ghost" onClick={() => setFilters(NO_FILTERS)}>Bỏ lọc</CozyButton>}
            </div>
            <ToggleChips
              title="Kỳ thi"
              options={EXAM_GOALS.map((g) => ({ key: g.key, label: withCount(g, counts.exam) }))}
              value={filters.exam}
              onToggle={(v) => toggle("exam", v)}
            />
            <ToggleChips
              title="Chủ đề"
              options={TOPICS.map((t) => ({ key: t.key, label: withCount(t, counts.topic) }))}
              value={filters.topic}
              onToggle={(v) => toggle("topic", v)}
            />
            <ToggleChips
              title="Trình độ"
              options={LEVELS.map((lv) => ({ key: lv, label: lv }))}
              value={filters.level}
              onToggle={(v) => toggle("level", v)}
            />
            <CozyButton size="lg" block disabled={status === "loading"} onClick={() => setShowFilters(false)}>
              {filterApplyLabel(status === "ok" ? total : null)}
            </CozyButton>
          </div>
        </BottomSheet>
      )}

      {selected && <BankWordSheet key={selected.id} word={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

/** Nhóm chip chọn một (xuống dòng); bấm lại chip đang chọn để bỏ. Chọn là áp ngay. */
function ToggleChips({ title, options, value, onToggle }) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-2">
      <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{title}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.key === value;
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(o.key)}
              className="cz-press whitespace-nowrap"
              style={{
                minHeight: 44,
                padding: "6px 14px",
                border: "none",
                cursor: "pointer",
                borderRadius: "var(--cz-radius-pill)",
                background: on ? "var(--cz-leaf-600)" : "var(--cz-card)",
                color: on ? "var(--cz-card)" : "var(--cz-ink)",
                boxShadow: on ? "0 3px 0 var(--cz-leaf-700)" : "var(--cz-shadow-chip)",
                font: '800 18px/1.55 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif',
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

