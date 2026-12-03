// Trình tự một lượt quiz trên web (logic thuần, test được) — bản JS của
// QuizSession.swift: chọn đáp án thì khoá câu, chấm ngay qua /api/quiz/check,
// đúng thì tự sang câu, câu cuối thì nộp cả bài (POST /api/quiz) để server
// chấm lại và đẩy từ sai vào hàng đợi ôn. Mọi hàm trả state mới, không sửa
// state cũ — dùng thẳng với useState.

export const QUIZ_MODES = ["en_to_vi", "vi_to_en"];
export const QUIZ_MODE_KEY = "wordly.quiz.mode";

const NOT_ENOUGH = "Chưa đủ từ vựng để tạo quiz. Hãy lưu thêm từ khi dịch.";
const GENERIC = "Có lỗi xảy ra, vui lòng thử lại.";

export function createSession(questions) {
  const list = Array.isArray(questions) ? questions : [];
  return { questions: list, index: 0, picked: null, answers: {}, checks: {}, failed: {}, finished: list.length === 0 };
}

export function currentQuestion(s) {
  return !s.finished && s.questions[s.index] ? s.questions[s.index] : null;
}

export function isLastQuestion(s) {
  return s.index === s.questions.length - 1;
}

export function pickOption(s, option) {
  const q = currentQuestion(s);
  if (!q || s.picked !== null) return s;
  return { ...s, picked: option, answers: { ...s.answers, [q.id]: { word_id: q.word_id, given: option } } };
}

export function recordCheck(s, questionId, { correct, correct_answer }) {
  return { ...s, checks: { ...s.checks, [questionId]: { correct: Boolean(correct), correct_answer: correct_answer ?? null } } };
}

/** Chấm-ngay lỗi mạng: thôi chờ, vẫn làm tiếp và nộp cả bài được. */
export function recordCheckFailed(s, questionId) {
  return { ...s, failed: { ...s.failed, [questionId]: true } };
}

/** Đã chọn, đang chờ server chấm câu hiện tại. */
export function isChecking(s) {
  const q = currentQuestion(s);
  return Boolean(q && s.picked !== null && !s.checks[q.id] && !s.failed[q.id]);
}

/** Đúng thì tự sang câu (bớt một lần bấm); sai thì dừng cho xem đáp án. */
export function shouldAutoAdvance(s) {
  const q = currentQuestion(s);
  return Boolean(q && s.picked !== null && s.checks[q.id]?.correct === true);
}

/**
 * Sang câu tiếp. `submit: true` khi vừa xong câu cuối — hoặc lượt đã xong mà
 * lần nộp trước lỗi (bấm lại = nộp lại).
 */
export function advance(s) {
  if (s.finished) return { session: s, submit: s.questions.length > 0 };
  if (s.picked === null) return { session: s, submit: false };
  if (isLastQuestion(s)) return { session: { ...s, finished: true }, submit: true };
  return { session: { ...s, index: s.index + 1, picked: null }, submit: false };
}

export function nextLabel(s) {
  if (s.finished) return "Thử nộp lại";
  return isLastQuestion(s) ? "Nộp bài" : "Tiếp";
}

/** Fisher–Yates, trả mảng mới. `rand` để test cố định. */
export function shuffle(arr, rand = Math.random) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function isWrong(result, q) {
  return result?.details?.[q.id]?.correct !== true;
}

export function wrongCount(questions, result) {
  if (!result) return 0;
  return questions.filter((q) => isWrong(result, q)).length;
}

/** "Ôn lại các từ sai": lượt mới chỉ gồm câu chưa đúng, đáp án trộn lại. */
export function retryWrong(questions, result, shuffleFn = shuffle) {
  return createSession(
    questions.filter((q) => isWrong(result, q)).map((q) => ({ ...q, options: shuffleFn(q.options) })),
  );
}

/**
 * Kết quả GET /api/quiz → { questions } hoặc { error, needsWords }.
 * 409/rỗng: hiện nguyên câu server + link sang Dịch. 402: paywall toàn cục
 * đã mở, trang không hiện lỗi trùng.
 */
export function quizStartOutcome(status, body) {
  const questions = Array.isArray(body?.questions) ? body.questions : [];
  if (status >= 200 && status < 300 && questions.length > 0) return { questions };
  if (status === 402) return { error: null, needsWords: false };
  if (status === 409 || (status >= 200 && status < 300)) {
    return { error: body?.error || NOT_ENOUGH, needsWords: true };
  }
  return { error: GENERIC, needsWords: false };
}

/** Chế độ lần trước (localStorage có thể bị chặn → mặc định). */
export function readQuizMode(storage) {
  try {
    const v = storage?.getItem(QUIZ_MODE_KEY);
    return QUIZ_MODES.includes(v) ? v : QUIZ_MODES[0];
  } catch {
    return QUIZ_MODES[0];
  }
}

export function writeQuizMode(storage, mode) {
  try {
    storage?.setItem(QUIZ_MODE_KEY, mode);
  } catch {
    // Chế độ bộ nhớ riêng tư / bị chặn: chỉ là không nhớ được, không sao
  }
}
