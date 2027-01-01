"use client";

// /speak giao diện cũ (v1) — JSX giữ nguyên; logic ở useSpinMode (lát G, dùng chung với bản Cozy).
import { useState } from "react";
import { History, Trash2 } from "lucide-react";
import BackButton from "@/components/ui/BackButton";
import ReelSpinner from "@/components/spinner/ReelSpinner";
import TimerModal from "@/components/spinner/TimerModal";
import FilterBar, { TOPIC_CATEGORIES, INTERVIEW_CATEGORIES, DEEP_TALK_CATEGORIES } from "@/components/spinner/FilterBar";
import { SPEAK_MODES as MODES, IELTS_FRAMEWORKS, INTERVIEW_FRAMEWORKS as FRAMEWORKS } from "@/lib/spinner/spin";
import { useSpinMode } from "./useSpinMode";

function pillStyle(active) {
  return {
    background: active ? "var(--electric)" : "var(--surface-elevated)",
    color: active ? "var(--on-electric)" : "var(--ink-soft)",
    boxShadow: active ? "0 4px 12px rgba(var(--electric-rgb),0.3)" : "none",
    border: active ? "none" : "1.5px solid var(--line)",
  };
}

function HistoryPanel({ items, loaded, onRemove, emptyHint }) {
  return (
    <div
      className="rounded-2xl p-4 sm:p-5 flex flex-col"
      style={{ background: "var(--surface-elevated)", border: "1.5px solid var(--line)", maxHeight: 560 }}
    >
      <div className="flex items-center gap-2 mb-3 flex-shrink-0">
        <History size={16} style={{ color: "var(--electric-text)" }} />
        <span className="font-bold text-sm" style={{ color: "var(--ink)" }}>Đã quay trúng</span>
        {items.length > 0 && (
          <span className="text-xs font-bold ml-auto" style={{ color: "var(--ink-soft)" }}>{items.length}</span>
        )}
      </div>

      {!loaded ? (
        <p className="text-xs" style={{ color: "var(--ink-soft)" }}>Đang tải...</p>
      ) : items.length === 0 ? (
        <p className="text-xs leading-relaxed" style={{ color: "var(--ink-soft)" }}>
          {emptyHint || "Chưa có mục nào — những gì bạn quay trúng sẽ hiện ở đây, và sẽ không lặp lại trong vòng quay cho đến khi bạn xoá."}
        </p>
      ) : (
        <div className="flex flex-col gap-1.5 overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="group flex items-center gap-2 px-3 py-2 rounded-xl"
              style={{ background: "var(--surface)" }}
            >
              <span className="text-xs flex-1 leading-snug" style={{ color: "var(--ink)" }}>{item.label}</span>
              <button
                onClick={() => onRemove(item.id)}
                title="Xoá khỏi lịch sử — sẽ có thể quay trúng lại"
                className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center transition-all active:scale-90 opacity-60 hover:opacity-100"
                style={{ color: "var(--error-text)" }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SpeakV1() {
  const [mode, setMode] = useState("topics");

  return (
    <>
      <div className="bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="blob blob-4"></div>
      </div>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-16">
        {/* Back button gets its own row below lg: (stacking, not absolute
            positioning — a fixed-width offset can't reliably balance a
            variable-width back button + title on narrow real devices,
            confirmed broken on-device). From lg: up, back to one row with the
            w-72 spacer balancing against the real history-panel column width. */}
        <div className="lg:hidden flex items-center justify-between mb-3">
          <BackButton label="Quay lại" />
        </div>
        {/* Same flex-1 + lever-width split as the reel/filter/button rows inside
            each mode's card, so the title+tabs center over the question column
            itself instead of the whole card (which would skew them relative to
            the lever column on the right). */}
        <div className="flex w-full gap-3 mb-3 lg:hidden">
          <div className="flex-1 min-w-0 flex flex-col items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight" style={{ color: "var(--ink)" }}>
              🎙️ Luyện nói
            </h1>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMode(m.key)}
                  className="px-4 py-2 rounded-full text-sm font-bold hover:-translate-y-0.5 transition-all whitespace-nowrap"
                  style={pillStyle(mode === m.key)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <div className="hidden lg:flex items-start gap-5 mb-6">
          <BackButton label="Quay lại" />
          <div className="flex-1 min-w-0 flex gap-3">
            <div className="flex-1 min-w-0 flex flex-col items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--ink)" }}>
                🎙️ Luyện nói
              </h1>
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {MODES.map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setMode(m.key)}
                    className="px-4 py-2 rounded-full text-sm font-bold hover:-translate-y-0.5 transition-all whitespace-nowrap"
                    style={pillStyle(mode === m.key)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-shrink-0" style={{ width: 56 }} />
          </div>
          <div className="w-72 flex-shrink-0" />
        </div>

        {/* Keep all modes mounted so spun state/position isn't lost when switching tabs */}
        <div style={{ display: mode === "topics" ? "block" : "none" }}>
          <TopicsMode />
        </div>
        <div style={{ display: mode === "interview" ? "block" : "none" }}>
          <InterviewMode />
        </div>
        <div style={{ display: mode === "deepTalk" ? "block" : "none" }}>
          <DeepTalkMode />
        </div>
      </main>
    </>
  );
}

function TopicsMode() {
  const { category, setCategory, landed, timerOpen, setTimerOpen, history, vocab, items, handleLanded, handleSpinStart, timerSeconds } = useSpinMode("topics");

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <div
        className="flex-1 min-w-0 w-full rounded-2xl p-5 sm:p-6"
        style={{ background: "var(--surface-elevated)", border: "1.5px solid var(--line)" }}
      >
        {/* Subtitle + filter centered over just the reel-window's flex-1 share
            (matching ReelSpinner's own internal split), not the whole card,
            so they line up with the questions instead of the lever column. */}
        <div className="flex w-full gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm mb-5 text-center" style={{ color: "var(--ink-soft)" }}>
              Quay để nhận một câu hỏi IELTS Speaking (Part 1–3), rồi luyện nói trong thời gian giới hạn.
            </p>

            <FilterBar
              showLanguage={false}
              showDifficulty={false}
              category={category}
              onCategoryChange={setCategory}
              categoryOptions={TOPIC_CATEGORIES}
              categoryAllLabel="🎲 Ngẫu nhiên (Part 1–3)"
            />
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <ReelSpinner items={items} renderItem={(t) => t.text} onLanded={handleLanded} onSpinStart={handleSpinStart} />

        {/* Same flex-1 + lever-width split as ReelSpinner's own button row, so
            this centers under the reel-window instead of the whole card. */}
        <div className="flex w-full gap-3 mt-3">
          <div className="flex-1 min-w-0 flex justify-center">
            <button
              onClick={() => setTimerOpen(true)}
              disabled={!landed}
              className="px-6 py-2.5 rounded-full text-sm font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ border: "1.5px solid var(--electric-border)", color: "var(--electric-text)", background: "transparent" }}
            >
              Bắt đầu hẹn giờ →
            </button>
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <TimerModal
          open={timerOpen}
          onClose={() => setTimerOpen(false)}
          defaultSeconds={timerSeconds}
          topicLabel={landed?.text}
          vocabWords={vocab.words}
          vocabLoading={vocab.loading}
          frameworks={IELTS_FRAMEWORKS}
          recommendedFrameworkId={IELTS_FRAMEWORKS.find((f) => f.category === landed?.category)?.id}
        />
      </div>

      <div className="w-full lg:w-72 flex-shrink-0">
        <HistoryPanel items={history.items} loaded={history.loaded} onRemove={history.removeFromHistory} />
      </div>
    </div>
  );
}

function DeepTalkMode() {
  const { category, setCategory, landed, timerOpen, setTimerOpen, history, vocab, items, handleLanded, handleSpinStart } = useSpinMode("deepTalk");

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <div
        className="flex-1 min-w-0 w-full rounded-2xl p-5 sm:p-6"
        style={{ background: "var(--surface-elevated)", border: "1.5px solid var(--line)" }}
      >
        {/* Subtitle + filter centered over just the reel-window's flex-1 share,
            matching ReelSpinner's own internal split — see TopicsMode's
            identical wrapper for the full rationale. */}
        <div className="flex w-full gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm mb-5 text-center" style={{ color: "var(--ink-soft)" }}>
              Quay để nhận một câu hỏi trò chuyện sâu, giúp bạn luyện nói tiếng Anh về những chủ đề thật sự đáng suy ngẫm.
            </p>

            <FilterBar
              showLanguage={false}
              showDifficulty={false}
              category={category}
              onCategoryChange={setCategory}
              categoryOptions={DEEP_TALK_CATEGORIES}
              categoryAllLabel="🎲 Mọi chủ đề"
            />
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <ReelSpinner items={items} renderItem={(q) => q.text} onLanded={handleLanded} onSpinStart={handleSpinStart} />

        {/* Same flex-1 + lever-width split as ReelSpinner's own button row, so
            this centers under the reel-window instead of the whole card. */}
        <div className="flex w-full gap-3 mt-3">
          <div className="flex-1 min-w-0 flex justify-center">
            <button
              onClick={() => setTimerOpen(true)}
              disabled={!landed}
              className="px-6 py-2.5 rounded-full text-sm font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ border: "1.5px solid var(--electric-border)", color: "var(--electric-text)", background: "transparent" }}
            >
              Bắt đầu hẹn giờ →
            </button>
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <TimerModal
          open={timerOpen}
          onClose={() => setTimerOpen(false)}
          defaultSeconds={90}
          topicLabel={landed?.text}
          vocabWords={vocab.words}
          vocabLoading={vocab.loading}
        />
      </div>

      <div className="w-full lg:w-72 flex-shrink-0">
        <HistoryPanel items={history.items} loaded={history.loaded} onRemove={history.removeFromHistory} />
      </div>
    </div>
  );
}

function InterviewMode() {
  const { category, setCategory, landed, timerOpen, setTimerOpen, history, vocab, items, handleLanded, handleSpinStart } = useSpinMode("interview");

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <div
        className="flex-1 min-w-0 w-full rounded-2xl p-5 sm:p-6"
        style={{ background: "var(--surface-elevated)", border: "1.5px solid var(--line)" }}
      >
        {/* Subtitle + filter centered over just the reel-window's flex-1 share,
            matching ReelSpinner's own internal split — see TopicsMode's
            identical wrapper for the full rationale. */}
        <div className="flex w-full gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm mb-5 text-center" style={{ color: "var(--ink-soft)" }}>
              Quay để nhận câu hỏi phỏng vấn, áp dụng framework gợi ý để trả lời có cấu trúc.
            </p>

            <FilterBar
              showLanguage={false}
              showDifficulty={false}
              category={category}
              onCategoryChange={(v) => setCategory(v || "behavioral")}
              categoryOptions={INTERVIEW_CATEGORIES}
              categoryAllLabel={undefined}
            />
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <ReelSpinner items={items} renderItem={(q) => q.text} onLanded={handleLanded} onSpinStart={handleSpinStart} />

        {/* Same flex-1 + lever-width split as ReelSpinner's own button row, so
            this centers under the reel-window instead of the whole card. */}
        <div className="flex w-full gap-3 mt-3 mb-6">
          <div className="flex-1 min-w-0 flex justify-center">
            <button
              onClick={() => setTimerOpen(true)}
              disabled={!landed}
              className="px-6 py-2.5 rounded-full text-sm font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ border: "1.5px solid var(--electric-border)", color: "var(--electric-text)", background: "transparent" }}
            >
              Bắt đầu hẹn giờ →
            </button>
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <TimerModal
          open={timerOpen}
          onClose={() => setTimerOpen(false)}
          defaultSeconds={90}
          topicLabel={landed?.text}
          vocabWords={vocab.words}
          vocabLoading={vocab.loading}
          frameworks={FRAMEWORKS}
          recommendedFrameworkId={landed?.framework}
        />
      </div>

      <div className="w-full lg:w-72 flex-shrink-0">
        <HistoryPanel items={history.items} loaded={history.loaded} onRemove={history.removeFromHistory} />
      </div>
    </div>
  );
}

