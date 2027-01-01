"use client";

import Link from "next/link";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import ProgressBar from "@/components/ui/cozy/ProgressBar";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { useQuiz } from "@/components/review/useQuiz";
import { ROUTES } from "@/lib/routes";
import { currentQuestion, isChecking, nextLabel, wrongCount, QUIZ_MODES } from "@/lib/learning/quiz-session";

const MODE_COPY = {
  en_to_vi: { title: "Anh → Việt", subtitle: "Xem từ tiếng Anh, chọn nghĩa đúng" },
  vi_to_en: { title: "Việt → Anh", subtitle: "Xem nghĩa, chọn từ tiếng Anh đúng" },
};

// Quiz "Ôn nhanh 10 câu" vẽ bằng Cozy (spec §4.4 ⑦). State + API ở useQuiz (chung với giao diện cũ).
export default function QuizCozy({ onSessionChange }) {
  const {
    mode, chooseMode, phase, session, result, finished, requeued, error, needsWords, loading,
    start, pick, next, restart, retryWrongWords,
  } = useQuiz({ onSessionChange });

  if (phase === "done" && result) {
    return (
      <Results
        result={result}
        questions={finished}
        requeued={requeued}
        loading={loading}
        onRetryWrong={retryWrongWords}
        onNewRound={start}
        onChangeMode={restart}
      />
    );
  }
  if (phase === "playing" || phase === "submitting") {
    return (
      <Playing session={session} mode={mode} submitting={phase === "submitting"} error={error} onPick={pick} onNext={() => next()} onExit={restart} />
    );
  }

  return (
    <Card padding={20} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="cz-text-title-2">Kiểm tra trí nhớ của bạn</h2>
        <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Tối đa 10 câu từ những từ bạn đã lưu.</p>
      </div>
      <div role="radiogroup" aria-label="Chế độ quiz" className="flex flex-col gap-2">
        {QUIZ_MODES.map((m) => {
          const on = mode === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => chooseMode(m)}
              className="cz-press flex items-center gap-3 text-left"
              style={{
                minHeight: 64,
                padding: "10px 14px",
                borderRadius: "var(--cz-radius-md)",
                background: on ? "var(--cz-leaf-100)" : "var(--cz-bg)",
                boxShadow: on ? "inset 0 0 0 2px var(--cz-leaf-600)" : "inset 0 0 0 2px var(--cz-line)",
                color: "var(--cz-ink)",
              }}
            >
              <span className="flex-1 flex flex-col">
                <span className="cz-text-title-3">{MODE_COPY[m].title}</span>
                <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{MODE_COPY[m].subtitle}</span>
              </span>
              <Icon name={on ? "k-check" : "k-checkbox"} size={26} />
            </button>
          );
        })}
      </div>
      {error && (
        <div role="alert" className="flex flex-col gap-2">
          <p className="cz-text-body" style={{ color: needsWords ? "var(--cz-ink)" : "var(--cz-coral-600)" }}>{error}</p>
          {needsWords && (
            <Link href={ROUTES.translate} tabIndex={-1}>
              <CozyButton tone="white" icon="k-translate">Đi dịch & lưu từ</CozyButton>
            </Link>
          )}
        </div>
      )}
      <CozyButton size="lg" block icon="k-bolt" loading={loading} onClick={start}>
        {loading ? "Đang tạo đề…" : "Bắt đầu"}
      </CozyButton>
    </Card>
  );
}

function optionLook({ isCorrectAnswer, isWrongPick, isPicked }) {
  if (isCorrectAnswer) return { background: "var(--cz-mint-100)", ring: "var(--cz-mint-600)", icon: "k-check" };
  if (isWrongPick) return { background: "var(--cz-coral-100)", ring: "var(--cz-coral-600)", icon: "k-cross" };
  if (isPicked) return { background: "var(--cz-leaf-100)", ring: "var(--cz-leaf-600)", icon: null };
  return { background: "var(--cz-card)", ring: "var(--cz-line)", icon: null };
}

function Playing({ session, mode, submitting, error, onPick, onNext, onExit }) {
  const q = currentQuestion(session);
  const total = session.questions.length;
  const shown = Math.min(session.index + 1, total);
  const checked = q ? session.checks[q.id] : null;
  const checking = isChecking(session);
  const canNext = session.finished || session.picked !== null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <IconButton icon="k-close" label="Thoát quiz" onClick={onExit} />
        <div className="flex-1"><ProgressBar value={session.index} max={total} label={`Câu ${shown}/${total}`} /></div>
        <span className="cz-text-label tabular-nums" style={{ color: "var(--cz-ink-soft)" }}>{shown}/{total}</span>
      </div>

      {q ? (
        <Card padding={20} className="flex flex-col gap-4">
          <div className="flex flex-col items-center text-center gap-1 py-2">
            <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{mode === "en_to_vi" ? "Chọn nghĩa đúng" : "Chọn từ đúng"}</span>
            <p className={q.prompt.length > 40 ? "cz-text-title-2" : "cz-text-display"} style={{ overflowWrap: "anywhere" }}>{q.prompt}</p>
          </div>
          <div className="flex flex-col gap-2">
            {q.options.map((opt, i) => {
              const isPicked = session.picked === opt;
              const isCorrectAnswer = Boolean(checked) && opt === checked.correct_answer;
              const isWrongPick = isPicked && checked?.correct === false;
              const look = optionLook({ isCorrectAnswer, isWrongPick, isPicked });
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPick(opt)}
                  disabled={session.picked !== null && !isPicked && !isCorrectAnswer}
                  aria-pressed={isPicked}
                  className="cz-press flex items-center gap-3 text-left cz-text-body disabled:opacity-50"
                  style={{
                    minHeight: 56,
                    padding: "10px 14px",
                    borderRadius: "var(--cz-radius-md)",
                    background: look.background,
                    boxShadow: `inset 0 0 0 2px ${look.ring}`,
                    color: "var(--cz-ink)",
                    cursor: session.picked === null ? "pointer" : "default",
                  }}
                >
                  <span className="flex-1">{opt}</span>
                  {look.icon && <Icon name={look.icon} size={24} title={isCorrectAnswer ? "Đáp án đúng" : "Sai"} />}
                  {isPicked && checking && <Icon name="k-spinner" size={22} className="cz-anim-pulse" title="Đang chấm" />}
                </button>
              );
            })}
          </div>
          {checked?.correct === true && <Verdict ok>Chuẩn!</Verdict>}
          {checked?.correct === false && <Verdict>Đáp án: {checked.correct_answer}</Verdict>}
        </Card>
      ) : (
        <p className="cz-text-title-3 flex items-center gap-2"><Icon name="k-check" size={24} /> Đã trả lời hết {total} câu</p>
      )}

      {error && <p role="alert" className="cz-text-body" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}

      <CozyButton size="lg" block loading={submitting} disabled={!canNext || submitting} onClick={onNext}>
        {submitting ? "Đang chấm…" : nextLabel(session)}
      </CozyButton>
    </div>
  );
}

function Verdict({ ok = false, children }) {
  return (
    <div
      role="status"
      className="cz-text-title-3 flex items-center gap-2"
      style={{ padding: "8px 14px", borderRadius: "var(--cz-radius-md)", background: ok ? "var(--cz-mint-100)" : "var(--cz-coral-100)", color: "var(--cz-ink)" }}
    >
      <Icon name={ok ? "k-check" : "k-cross"} size={24} />
      {children}
    </div>
  );
}

function verdictLine(percent) {
  if (percent >= 80) return "Xuất sắc! Nhớ chắc lắm rồi.";
  if (percent >= 50) return "Khá lắm, tiếp tục nhé!";
  return "Ôn thêm chút nữa nhé, từ sai sẽ được hỏi lại.";
}

function Results({ result, questions, requeued, loading, onRetryWrong, onNewRound, onChangeMode }) {
  const wrong = wrongCount(questions, result);
  return (
    <div className="flex flex-col gap-4">
      <Card padding={20} className="flex flex-col items-center text-center gap-2">
        <p className="cz-text-display tabular-nums">{result.percent}%</p>
        <p className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{result.correct}/{result.total} đúng</p>
        <SpeechBubble character={result.percent >= 80 ? "c-mochi-cheer" : "c-mochi"}>{verdictLine(result.percent)}</SpeechBubble>
        {requeued > 0 && (
          <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
            {requeued} từ trả lời sai sẽ được ưu tiên hỏi lại và nhắc qua thông báo từ ngày mai.
          </p>
        )}
      </Card>
      <Card padding="0 14px">
        <ul className="flex flex-col">
          {questions.map((q, i) => {
            const d = result.details?.[q.id];
            const ok = d?.correct === true;
            return (
              <li key={q.id} className="flex items-start gap-3 py-3" style={i ? { borderTop: "2px solid var(--cz-line)" } : undefined}>
                <Icon name={ok ? "k-check" : "k-cross"} size={24} title={ok ? "Đúng" : "Sai"} />
                <div className="min-w-0 flex flex-col">
                  <span className="cz-text-title-3">{q.prompt}</span>
                  {!ok && d?.correct_answer && <span className="cz-text-body" style={{ color: "var(--cz-leaf-700)" }}>Đáp án: {d.correct_answer}</span>}
                  {!ok && d?.given && <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Bạn chọn: {d.given}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="flex flex-col gap-2">
        {wrong > 0 && <CozyButton size="lg" block icon="k-refresh" onClick={onRetryWrong}>Ôn lại {wrong} từ sai</CozyButton>}
        <CozyButton size="lg" block tone={wrong > 0 ? "white" : "primary"} loading={loading} onClick={onNewRound}>
          {loading ? "Đang tạo đề…" : "Lượt mới"}
        </CozyButton>
        <CozyButton tone="ghost" block onClick={onChangeMode}>Đổi chế độ</CozyButton>
      </div>
    </div>
  );
}
