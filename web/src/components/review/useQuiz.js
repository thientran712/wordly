"use client";

// State + gọi API của một lượt quiz (tách khỏi Quiz.js để giao diện cũ và Cozy dùng chung,
// plan Phase 2 lát C). Chọn đáp án → chấm ngay (POST /api/quiz/check); câu cuối nộp cả bài
// (POST /api/quiz) để server chấm lại và hẹn ôn từ sai. Logic thuần ở lib/learning/quiz-session.js.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import {
  createSession, currentQuestion, pickOption, recordCheck, recordCheckFailed,
  shouldAutoAdvance, advance, retryWrong,
  quizStartOutcome, readQuizMode, writeQuizMode, QUIZ_MODES,
} from "@/lib/learning/quiz-session";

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

export function useQuiz({ onSessionChange } = {}) {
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

  const retryWrongWords = () => begin(retryWrong(finished, result));

  return {
    mode, chooseMode, phase, session, result, finished, requeued, error, needsWords, loading,
    start, pick, next, restart, retryWrongWords,
  };
}
