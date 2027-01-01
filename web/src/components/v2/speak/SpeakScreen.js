"use client";

// Luyện nói tự do (/speak) bản Cozy (spec §4.3, §6.4, lát G): 3 chế độ IELTS / Phỏng vấn /
// Deep Talk, vòng quay, hẹn giờ + gợi ý từ AI + framework, lịch sử quay. Công khai cho khách.
// Logic dùng chung bản cũ qua useSpinMode / useReelSpinner / useSpeakTimer.
import { useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import FilterChips from "@/components/ui/cozy/FilterChips";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import { useSpinMode } from "@/components/spinner/useSpinMode";
import { ROUTES } from "@/lib/routes";
import { SPEAK_MODES, speakChipOptions } from "@/lib/spinner/spin";
import ReelCozy from "./ReelCozy";
import TimerSheet from "./TimerSheet";

const MODE_INTRO = {
  topics: "Quay để nhận một câu hỏi IELTS Speaking (Part 1–3), rồi luyện nói trong thời gian giới hạn.",
  interview: "Quay để nhận câu hỏi phỏng vấn, áp dụng framework gợi ý để trả lời có cấu trúc.",
  deepTalk: "Quay để nhận một câu hỏi trò chuyện sâu, luyện nói tiếng Anh về những chủ đề đáng suy ngẫm.",
};
const MODE_ICON = { topics: "k-medal", interview: "p-interview", deepTalk: "k-chat" };

export default function SpeakScreen() {
  const [mode, setMode] = useState("topics");

  return (
    <div className="mx-auto w-full flex flex-col gap-4 px-4 py-5 md:py-8" style={{ maxWidth: 1100, color: "var(--cz-ink)" }}>
      <header className="flex items-center gap-3">
        <Link
          href={ROUTES.journey}
          aria-label="Về Hành trình"
          className="cz-press inline-flex items-center justify-center shrink-0"
          style={{ width: 44, height: 44, borderRadius: "var(--cz-radius-pill)", background: "var(--cz-card)", boxShadow: "var(--cz-shadow-chip)", color: "var(--cz-ink)" }}
        >
          <Icon name="k-back" size={22} />
        </Link>
        <div className="flex flex-col min-w-0">
          <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Hành trình</span>
          <h1 className="cz-text-title-1">Luyện nói tự do</h1>
        </div>
        <Icon name="k-mic" size={48} className="ml-auto" />
      </header>

      <div role="tablist" aria-label="Chế độ luyện nói" className="grid grid-cols-3 gap-1 p-1" style={{ background: "var(--cz-line)", borderRadius: "var(--cz-radius-pill)", maxWidth: 560 }}>
        {SPEAK_MODES.map((m) => {
          const on = m.key === mode;
          return (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`speak-${m.key}`}
              onClick={() => setMode(m.key)}
              className="cz-text-action px-1 whitespace-nowrap"
              style={{
                minHeight: 44,
                borderRadius: "var(--cz-radius-pill)",
                background: on ? "var(--cz-card)" : "transparent",
                boxShadow: on ? "var(--cz-shadow-chip)" : "none",
                color: on ? "var(--cz-ink)" : "var(--cz-ink-soft)",
              }}
            >
              {m.key === "topics" ? <>IELTS<span className="hidden sm:inline"> Speaking</span></> : m.label}
            </button>
          );
        })}
      </div>

      {/* Giữ cả 3 chế độ trong cây để đổi tab không mất câu vừa quay */}
      {SPEAK_MODES.map((m) => (
        <div key={m.key} role="tabpanel" id={`speak-${m.key}`} aria-label={m.label} hidden={m.key !== mode}>
          <SpinMode mode={m.key} />
        </div>
      ))}
    </div>
  );
}

function SpinMode({ mode }) {
  const s = useSpinMode(mode);
  const chips = speakChipOptions(mode);

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <Card className="flex-1 min-w-0 w-full flex flex-col gap-4" padding={20}>
        <div className="flex items-start gap-3">
          <Icon name={MODE_ICON[mode]} size={44} />
          <p className="cz-text-body flex-1" style={{ color: "var(--cz-ink-soft)" }}>{MODE_INTRO[mode]}</p>
        </div>

        <FilterChips
          label="Nhóm câu hỏi"
          options={chips}
          value={s.category ?? "all"}
          onChange={(v) => s.setCategory(v === "all" ? null : v)}
        />

        <ReelCozy items={s.items} renderItem={(q) => q.text} onLanded={s.handleLanded} onSpinStart={s.handleSpinStart} />

        <div className="flex w-full gap-3">
          <div className="flex-1 min-w-0 flex justify-center">
            <CozyButton tone="sky" icon="k-timer" disabled={!s.landed} onClick={() => s.setTimerOpen(true)}>
              Bắt đầu hẹn giờ
            </CozyButton>
          </div>
          <div className="hidden md:block flex-shrink-0" style={{ width: 56 }} />
        </div>

        <TimerSheet
          open={s.timerOpen}
          onClose={() => s.setTimerOpen(false)}
          defaultSeconds={s.timerSeconds}
          topicLabel={s.landed?.text}
          vocabWords={s.vocab.words}
          vocabLoading={s.vocab.loading}
          frameworks={s.frameworks}
          recommendedFrameworkId={s.recommendedFrameworkId}
        />
      </Card>

      <div className="w-full lg:w-80 flex-shrink-0">
        <SpinHistory items={s.history.items} loaded={s.history.loaded} onRemove={s.history.removeFromHistory} />
      </div>
    </div>
  );
}

function SpinHistory({ items, loaded, onRemove }) {
  return (
    <Card padding={16} className="flex flex-col gap-2" style={{ maxHeight: 560 }}>
      <div className="flex items-center gap-2 shrink-0">
        <Icon name="k-history" size={26} />
        <h2 className="cz-text-title-3 flex-1">Đã quay trúng</h2>
        {items.length > 0 && <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{items.length}</span>}
      </div>
      {!loaded ? (
        <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Đang tải…</p>
      ) : items.length === 0 ? (
        <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
          Chưa có câu nào — câu bạn quay trúng sẽ hiện ở đây và không lặp lại trong vòng quay cho tới khi bạn xoá.
        </p>
      ) : (
        <ul className="flex flex-col overflow-y-auto -mx-1 px-1">
          {items.map((item, i) => (
            <li key={item.id} className="flex items-center gap-2" style={{ padding: "6px 0", borderTop: i ? "2px solid var(--cz-line)" : undefined }}>
              <span className="cz-text-body-soft flex-1 min-w-0" style={{ color: "var(--cz-ink)" }}>{item.label}</span>
              <IconButton
                icon="k-trash"
                label="Xoá khỏi lịch sử — có thể quay trúng lại"
                title="Xoá khỏi lịch sử — sẽ có thể quay trúng lại"
                onClick={() => onRemove(item.id)}
                style={{ boxShadow: "none", background: "transparent" }}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
