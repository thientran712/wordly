"use client";

// Quiz từ vựng (tab Ôn tập) — giống QuizView iOS: chọn chế độ → làm bài →
// kết quả. Mỗi lựa chọn được chấm ngay (POST /api/quiz/check); câu cuối nộp
// cả bài (POST /api/quiz) để server chấm lại và hẹn ôn từ sai.
// Đáp án đúng KHÔNG có trong câu hỏi client nhận — chỉ biết sau khi đã chọn.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, X, Loader2, CircleCheck, Circle, AlertTriangle, Bookmark } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { trackEvent } from "@/lib/analytics";
import {
  createSession, currentQuestion, pickOption, recordCheck, recordCheckFailed,
  isChecking, shouldAutoAdvance, advance, nextLabel, retryWrong, wrongCount,
  quizStartOutcome, readQuizMode, writeQuizMode, QUIZ_MODES,
} from "@/lib/learning/quiz-session";

const MODE_COPY = {
  en_to_vi: { title: "Anh → Việt", subtitle: "Xem từ tiếng Anh, chọn nghĩa đúng" },
  vi_to_en: { title: "Việt → Anh", subtitle: "Xem nghĩa, chọn từ tiếng Anh đúng" },
};
const AUTO_ADVANCE_MS = 800;
const SUBMIT_ERROR = "Chưa nộp được bài — kiểm tra mạng rồi thử lại.";

// Chế độ lần trước nằm ở localStorage: đọc qua useSyncExternalStore để bản
// render trên server (mặc định) và trên trình duyệt không lệch nhau.
const noSubscribe = () => () => {};
const storedModeSnapshot = () => readQuizMode(window.localStorage);
const defaultModeSnapshot = () => QUIZ_MODES[0];

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export default function Quiz({ onSessionChange }) {
  const storedMode = useSyncExternalStore(noSubscribe, storedModeSnapshot, defaultModeSnapshot);
  const [chosenMode, setChosenMode] = useState(null);
  const mode = chosenMode ?? storedMode;

  const [phase, setPhase] = useState("setup"); // setup | playing | submitting | done
  const [session, setSession] = useState(() => createSession([]));
  const sessionRef = useRef(session);
  const [result, setResult] = useState(null);
  const [finished, setFinished] = useState([]); // câu của lượt vừa nộp
  const [requeued, setRequeued] = useState(0);
  const [error, setError] = useState(null);
  const [needsWords, setNeedsWords] = useState(false);
  const [loading, setLoading] = useState(false);
  const startedAt = useRef(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const commit = (next) => {
    sessionRef.current = next;
    setSession(next);
  };

  const chooseMode = (m) => {
    setChosenMode(m);
    writeQuizMode(window.localStorage, m);
  };

  const begin = (next) => {
    clearTimeout(timer.current);
    commit(next);
    setResult(null);
    setError(null);
    startedAt.current = Date.now();
    setPhase("playing");
    onSessionChange?.(true);
  };

  const start = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setNeedsWords(false);
    try {
      const res = await fetch(`/api/quiz?${new URLSearchParams({ mode, count: "10", source: "saved" })}`);
      const outcome = quizStartOutcome(res.status, await readJson(res));
      if (outcome.questions) {
        begin(createSession(outcome.questions));
        trackEvent("quiz_start", { mode, count: outcome.questions.length });
        return;
      }
      setError(outcome.error);
      setNeedsWords(outcome.needsWords);
      setPhase("setup");
      onSessionChange?.(false);
    } catch {
      setError("Có lỗi xảy ra, vui lòng thử lại.");
      setPhase("setup");
      onSessionChange?.(false);
    } finally {
      setLoading(false);
    }
  };

  const submit = async (done) => {
    setPhase("submitting");
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: done.answers,
          mode,
          duration_ms: startedAt.current ? Date.now() - startedAt.current : null,
        }),
      });
      const d = await readJson(res);
      if (!res.ok || !d.result) throw new Error("submit failed");
      setResult(d.result);
      setRequeued(d.requeued_words || 0);
      setFinished(done.questions);
      setPhase("done");
      onSessionChange?.(false);
      trackEvent("quiz_complete", { mode, percent: d.result.percent });
    } catch {
      setError(SUBMIT_ERROR);
      setPhase("playing");
    }
  };

  // fromId: lần tự sang câu chỉ chạy nếu người học chưa tự bấm "Tiếp"
  const next = (fromId) => {
    const s = sessionRef.current;
    if (fromId && currentQuestion(s)?.id !== fromId) return;
    clearTimeout(timer.current);
    const { session: moved, submit: shouldSubmit } = advance(s);
    commit(moved);
    if (shouldSubmit) {
      setError(null);
      submit(moved);
    }
  };

  const pick = (option) => {
    const q = currentQuestion(sessionRef.current);
    if (!q || sessionRef.current.picked !== null) return;
    commit(pickOption(sessionRef.current, option));
    fetch("/api/quiz/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word_id: q.word_id, mode, given: option }),
    })
      .then(async (res) => {
        const d = await readJson(res);
        if (!res.ok || typeof d.correct !== "boolean") throw new Error("check failed");
        commit(recordCheck(sessionRef.current, q.id, d));
        if (shouldAutoAdvance(sessionRef.current)) {
          clearTimeout(timer.current);
          timer.current = setTimeout(() => next(q.id), AUTO_ADVANCE_MS);
        }
      })
      .catch(() => {
        // Không chặn làm bài khi chấm-ngay lỗi mạng: vẫn nộp được cả bài
        commit(recordCheckFailed(sessionRef.current, q.id));
      });
  };

  const restart = () => {
    clearTimeout(timer.current);
    setPhase("setup");
    setResult(null);
    setError(null);
    onSessionChange?.(false);
  };

  if (phase === "done" && result) {
    return (
      <Results
        result={result}
        questions={finished}
        requeued={requeued}
        loading={loading}
        onRetryWrong={() => begin(retryWrong(finished, result))}
        onNewRound={start}
        onChangeMode={restart}
      />
    );
  }

  if (phase === "playing" || phase === "submitting") {
    return (
      <Playing
        session={session}
        mode={mode}
        submitting={phase === "submitting"}
        error={error}
        onPick={pick}
        onNext={() => next()}
        onExit={restart}
      />
    );
  }

  return (
    <Card elevated padding="1.5rem">
      <h2 className="text-xl font-bold mb-1" style={{ color: "var(--ink)" }}>
        Kiểm tra trí nhớ của bạn
      </h2>
      <p className="text-sm mb-5" style={{ color: "var(--ink-soft)" }}>
        Tối đa 10 câu từ những từ bạn đã lưu.
      </p>

      <div role="radiogroup" aria-label="Chế độ quiz" className="space-y-2 mb-5">
        {QUIZ_MODES.map((m) => {
          const on = mode === m;
          const Icon = on ? CircleCheck : Circle;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => chooseMode(m)}
              className="w-full flex items-center gap-3 text-left px-4 py-3 rounded-xl no-min-h transition-colors"
              style={{
                background: on ? "var(--green-subtle)" : "var(--surface)",
                border: `1.5px solid ${on ? "var(--electric)" : "var(--card-border)"}`,
              }}
            >
              <span className="flex-1">
                <span className="block text-sm font-bold" style={{ color: "var(--ink)" }}>
                  {MODE_COPY[m].title}
                </span>
                <span className="block text-xs" style={{ color: "var(--ink-soft)" }}>
                  {MODE_COPY[m].subtitle}
                </span>
              </span>
              <Icon size={20} style={{ color: on ? "var(--electric-text)" : "var(--ink-ghost)" }} />
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 text-sm" role="alert">
          <p className="flex items-start gap-2" style={{ color: needsWords ? "var(--ink)" : "var(--error-text)" }}>
            {needsWords ? <Bookmark size={16} className="shrink-0 mt-0.5" /> : <AlertTriangle size={16} className="shrink-0 mt-0.5" />}
            {error}
          </p>
          {needsWords && (
            <Link href="/" className="inline-block mt-2 ml-6 font-bold" style={{ color: "var(--electric-text)" }}>
              Đi dịch & lưu từ
            </Link>
          )}
        </div>
      )}

      <Button onClick={start} disabled={loading} fullWidth size="lg">
        {loading ? "Đang tạo đề..." : "Bắt đầu"}
      </Button>
    </Card>
  );
}

function optionStyle({ isCorrectAnswer, isWrongPick, isPicked }) {
  if (isCorrectAnswer) return { background: "var(--grass-soft)", borderColor: "var(--grass-border)" };
  if (isWrongPick) return { background: "var(--error-soft)", borderColor: "var(--error-border)" };
  if (isPicked) return { background: "var(--green-subtle)", borderColor: "var(--electric)" };
  return { background: "var(--surface)", borderColor: "var(--card-border)" };
}

function Playing({ session, mode, submitting, error, onPick, onNext, onExit }) {
  const q = currentQuestion(session);
  const total = session.questions.length;
  const shown = Math.min(session.index + 1, total);
  const checked = q ? session.checks[q.id] : null;
  const checking = isChecking(session);
  const canNext = session.finished || session.picked !== null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="sm" icon={X} iconOnly aria-label="Thoát quiz" onClick={onExit} />
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--surface)" }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${total ? (session.index / total) * 100 : 0}%`, background: "var(--electric)" }}
          />
        </div>
        <span className="text-xs tabular-nums font-bold" style={{ color: "var(--ink-soft)" }}>
          {shown}/{total}
        </span>
      </div>

      {q ? (
        <Card elevated padding="1.5rem">
          <div className="text-center mb-5">
            {q.level && <Badge tone="neutral" className="mb-3">{q.level}</Badge>}
            <p
              className="font-black my-4 break-words"
              style={{ color: "var(--ink)", fontSize: q.prompt.length > 40 ? "20px" : "clamp(24px,6vw,32px)" }}
            >
              {q.prompt}
            </p>
            <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
              {mode === "en_to_vi" ? "Chọn nghĩa đúng" : "Chọn từ đúng"}
            </p>
          </div>

          <div className="space-y-2">
            {q.options.map((opt, i) => {
              const isPicked = session.picked === opt;
              const isCorrectAnswer = Boolean(checked) && opt === checked.correct_answer;
              const isWrongPick = isPicked && checked?.correct === false;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPick(opt)}
                  disabled={session.picked !== null && !isPicked && !isCorrectAnswer}
                  aria-pressed={isPicked}
                  className="w-full flex items-center gap-3 text-left px-4 py-3 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                  style={{
                    ...optionStyle({ isCorrectAnswer, isWrongPick, isPicked }),
                    borderWidth: isPicked || isCorrectAnswer ? 2 : 1,
                    borderStyle: "solid",
                    color: "var(--ink)",
                    cursor: session.picked === null ? "pointer" : "default",
                  }}
                >
                  <span className="flex-1">{opt}</span>
                  {isCorrectAnswer && <Check size={18} style={{ color: "var(--grass-text)" }} />}
                  {isWrongPick && <X size={18} style={{ color: "var(--error-text)" }} />}
                  {isPicked && checking && <Loader2 size={16} className="animate-spin" style={{ color: "var(--ink-soft)" }} />}
                </button>
              );
            })}
          </div>
        </Card>
      ) : (
        <p className="flex items-center gap-2 text-sm font-semibold py-4" style={{ color: "var(--electric-text)" }}>
          <CircleCheck size={18} /> Đã trả lời hết {total} câu
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm" style={{ color: "var(--error-text)" }}>
          {error}
        </p>
      )}

      <Button onClick={onNext} disabled={!canNext || submitting} fullWidth size="lg" className="mt-4">
        {submitting ? "Đang chấm..." : nextLabel(session)}
      </Button>
    </div>
  );
}

function verdict(percent) {
  if (percent >= 80) return "Xuất sắc! 🎉";
  if (percent >= 50) return "Khá lắm, tiếp tục nhé! 💪";
  return "Ôn thêm chút nữa nhé! 📚";
}

function Results({ result, questions, requeued, loading, onRetryWrong, onNewRound, onChangeMode }) {
  const wrong = wrongCount(questions, result);
  const tone = result.percent >= 80 ? "var(--electric-text)" : result.percent >= 50 ? "var(--sunshine-text)" : "var(--error-text)";

  return (
    <Card elevated padding="1.5rem">
      <div className="text-center mb-5">
        <p className="text-5xl font-black tabular-nums" style={{ color: tone }}>
          {result.percent}%
        </p>
        <p className="text-sm font-semibold mt-1" style={{ color: "var(--ink-soft)" }}>
          {result.correct}/{result.total} đúng
        </p>
        <p className="text-lg font-bold mt-3" style={{ color: "var(--ink)" }}>
          {verdict(result.percent)}
        </p>
        {requeued > 0 && (
          <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>
            {requeued} từ trả lời sai sẽ được ưu tiên hỏi lại và nhắc qua thông báo từ ngày mai.
          </p>
        )}
      </div>

      <ul className="mb-5 rounded-xl overflow-hidden" style={{ border: "1px solid var(--card-border)" }}>
        {questions.map((q, i) => {
          const d = result.details?.[q.id];
          const ok = d?.correct === true;
          return (
            <li
              key={q.id}
              className="flex items-start gap-3 px-4 py-3"
              style={{ borderTop: i ? "1px solid var(--divider)" : "none" }}
            >
              {ok ? (
                <Check size={16} className="shrink-0 mt-0.5" style={{ color: "var(--electric-text)" }} />
              ) : (
                <X size={16} className="shrink-0 mt-0.5" style={{ color: "var(--error-text)" }} />
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>{q.prompt}</p>
                {!ok && d?.correct_answer && (
                  <p className="text-sm" style={{ color: "var(--grass-text)" }}>Đáp án: {d.correct_answer}</p>
                )}
                {!ok && d?.given && (
                  <p className="text-xs" style={{ color: "var(--ink-soft)" }}>Bạn chọn: {d.given}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-2">
        {wrong > 0 && (
          <Button onClick={onRetryWrong} fullWidth size="lg">
            Ôn lại {wrong} từ sai
          </Button>
        )}
        <Button variant={wrong > 0 ? "secondary" : "primary"} onClick={onNewRound} disabled={loading} fullWidth size="lg">
          {loading ? "Đang tạo đề..." : "Lượt mới"}
        </Button>
        <Button variant="ghost" onClick={onChangeMode} fullWidth>
          Đổi chế độ
        </Button>
      </div>
    </Card>
  );
}
