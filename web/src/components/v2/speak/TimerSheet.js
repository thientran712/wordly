"use client";

// Hộp hẹn giờ luyện nói — bản Cozy (lát G). Logic đồng hồ + Esc/bẫy focus ở useSpeakTimer
// (dùng chung với TimerModal v1). Điện thoại: sheet dưới; máy tính: hộp giữa 2 cột
// (đồng hồ cố định bên trái, gợi ý từ + framework cuộn bên phải).
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import { useSpeakTimer } from "@/components/spinner/useSpeakTimer";
import { formatClock, timerStatus, TIMER_MAX, TIMER_MIN } from "@/lib/spinner/spin";
import VocabHints from "./VocabHints";

const R = 112;
const CIRC = 2 * Math.PI * R;

export default function TimerSheet({ open, onClose, defaultSeconds = 60, topicLabel, vocabWords, vocabLoading, frameworks, recommendedFrameworkId }) {
  const { totalSecs, remaining, running, justFinished, openFramework, setOpenFramework, start, pause, reset, adjust, handleClose, dialogRef } =
    useSpeakTimer({ open, onClose, defaultSeconds, recommendedFrameworkId });

  if (!open) return null;

  const pct = totalSecs > 0 ? remaining / totalSecs : 0;
  const hasExtras = vocabLoading || vocabWords?.length > 0 || frameworks?.length > 0;
  const status = timerStatus({ running, finished: justFinished });

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end md:items-center justify-center md:p-6"
      style={{ background: "rgba(74,58,53,.35)" }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={topicLabel ? `Bấm giờ luyện nói: ${topicLabel}` : "Bấm giờ luyện nói"}
        tabIndex={-1}
        className="cz-anim-toast-in relative w-full flex flex-col md:flex-row outline-none overflow-y-auto md:overflow-hidden rounded-t-[var(--cz-radius-xl)] md:rounded-[var(--cz-radius-xl)]"
        style={{
          maxWidth: hasExtras ? 900 : 520,
          maxHeight: "92vh",
          background: "var(--cz-card)",
          color: "var(--cz-ink)",
          boxShadow: "0 -6px 0 var(--cz-line-2)",
        }}
      >
        <IconButton icon="k-close" label="Đóng" onClick={handleClose} className="absolute" style={{ top: 12, right: 12, boxShadow: "none", background: "var(--cz-bg)", zIndex: 2 }} />

        <div className="flex flex-col items-center gap-4 flex-shrink-0 px-5 pt-6 pb-6 md:px-8 md:overflow-y-auto" style={{ width: hasExtras ? undefined : "100%", maxWidth: hasExtras ? 420 : undefined }}>
          <span
            role="status"
            className="inline-flex items-center gap-1.5 cz-text-action"
            style={{
              padding: "4px 12px 4px 6px",
              borderRadius: "var(--cz-radius-pill)",
              background: justFinished ? "var(--cz-coral-100)" : running ? "var(--cz-leaf-100)" : "var(--cz-bg)",
              color: "var(--cz-ink)",
            }}
          >
            <Icon name={justFinished ? "k-flame" : running ? "k-mic" : "k-timer"} size={22} className={running ? "cz-anim-pulse" : undefined} />
            {status}
          </span>

          <p className="cz-text-title-3 text-center px-6" style={{ maxWidth: 380 }}>{topicLabel || "—"}</p>

          <div className="relative flex items-center justify-center w-[200px] h-[200px] sm:w-[240px] sm:h-[240px]">
            <svg viewBox="0 0 240 240" className="absolute inset-0 w-full h-full" style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
              <circle cx="120" cy="120" r={R} fill="none" stroke="var(--cz-line)" strokeWidth="14" />
              <circle
                cx="120" cy="120" r={R} fill="none"
                stroke={justFinished ? "var(--cz-coral)" : "var(--cz-leaf)"} strokeWidth="14" strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - pct)}
                style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s ease" }}
              />
            </svg>
            <div className="flex flex-col items-center">
              <span className="cz-text-display" style={{ fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{formatClock(remaining)}</span>
              <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>/ {formatClock(totalSecs)}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <CozyButton tone="white" onClick={() => adjust(-30)} disabled={running || totalSecs <= TIMER_MIN} aria-label="Bớt 30 giây">− 0:30</CozyButton>
            <CozyButton tone="white" onClick={() => adjust(30)} disabled={running || totalSecs >= TIMER_MAX} aria-label="Thêm 30 giây">+ 0:30</CozyButton>
          </div>

          <div className="flex items-center justify-center gap-3 w-full" style={{ maxWidth: 340 }}>
            <IconButton icon="k-refresh" label="Đặt lại đồng hồ" size={56} iconSize={26} onClick={reset} />
            <CozyButton size="lg" block icon={running ? undefined : "k-mic"} onClick={() => (running ? pause() : start())} disabled={!running && remaining <= 0}>
              {running ? "Tạm dừng" : remaining < totalSecs && remaining > 0 ? "Nói tiếp" : "Bắt đầu nói"}
            </CozyButton>
          </div>
        </div>

        {hasExtras && (
          <div className="flex-1 min-w-0 flex flex-col gap-3 px-5 pb-6 md:pt-16 md:px-6 md:overflow-y-auto" style={{ background: "var(--cz-bg)" }}>
            {(vocabLoading || vocabWords?.length > 0) && <VocabHints words={vocabWords} loading={vocabLoading} />}
            {frameworks?.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="cz-text-label pt-2" style={{ color: "var(--cz-ink-soft)" }}>Khung trả lời</span>
                {frameworks.map((fw) => (
                  <Framework
                    key={fw.id}
                    fw={fw}
                    open={openFramework === fw.id}
                    recommended={recommendedFrameworkId === fw.id}
                    onToggle={() => setOpenFramework(openFramework === fw.id ? null : fw.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Framework({ fw, open, recommended, onToggle }) {
  const id = `fw-${fw.id}`;
  return (
    <div style={{ background: "var(--cz-card)", borderRadius: "var(--cz-radius-md)", boxShadow: recommended ? "inset 0 0 0 2px var(--cz-leaf), 0 3px 0 var(--cz-line-2)" : "0 3px 0 var(--cz-line-2)" }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        className="w-full flex items-center gap-2 px-4 text-left"
        style={{ minHeight: 48, color: "var(--cz-ink)" }}
      >
        <span className="cz-text-title-3">{fw.label}</span>
        {recommended && (
          <span className="cz-text-label" style={{ padding: "1px 8px", borderRadius: "var(--cz-radius-pill)", background: "var(--cz-leaf-100)", color: "var(--cz-ink)" }}>Gợi ý</span>
        )}
        <Icon name="k-chevron" size={20} className="ml-auto" style={{ color: "var(--cz-ink-soft)", transform: open ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
      </button>
      {open && (
        <ol id={id} className="flex flex-col gap-1.5 px-4 pb-3">
          {fw.steps.map((s, i) => (
            <li key={i} className="cz-text-body-soft flex gap-2">
              <span className="shrink-0 inline-flex items-center justify-center" style={{ width: 20, height: 20, borderRadius: 10, background: "var(--cz-sky-100)", fontWeight: 900, fontSize: 11 }}>{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
