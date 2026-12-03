import test from "node:test";
import assert from "node:assert/strict";
import {
  createSession, currentQuestion, pickOption, recordCheck, recordCheckFailed,
  isChecking, shouldAutoAdvance, isLastQuestion, advance, nextLabel,
  retryWrong, wrongCount, shuffle, quizStartOutcome,
  readQuizMode, writeQuizMode, QUIZ_MODE_KEY,
} from "../../src/lib/learning/quiz-session.js";

const Q = [
  { id: "q1", word_id: "w1", prompt: "apple", options: ["táo", "cam", "lê", "nho"] },
  { id: "q2", word_id: "w2", prompt: "pear", options: ["lê", "táo", "cam", "nho"] },
  { id: "q3", word_id: "w3", prompt: "grape", options: ["nho", "lê", "táo", "cam"] },
];

test("createSession: bắt đầu ở câu 1, chưa chọn; rỗng thì coi như xong", () => {
  const s = createSession(Q);
  assert.equal(currentQuestion(s).id, "q1");
  assert.equal(s.picked, null);
  assert.equal(s.finished, false);
  assert.equal(createSession([]).finished, true);
  assert.equal(currentQuestion(createSession([])), null);
});

test("pickOption: khoá câu sau lần chọn đầu, ghi đáp án để nộp", () => {
  let s = pickOption(createSession(Q), "táo");
  s = pickOption(s, "cam");
  assert.equal(s.picked, "táo");
  assert.deepEqual(s.answers, { q1: { word_id: "w1", given: "táo" } });
});

test("isChecking / shouldAutoAdvance theo kết quả chấm ngay", () => {
  let s = pickOption(createSession(Q), "táo");
  assert.equal(isChecking(s), true);
  assert.equal(shouldAutoAdvance(s), false);
  const right = recordCheck(s, "q1", { correct: true, correct_answer: "táo" });
  assert.equal(isChecking(right), false);
  assert.equal(shouldAutoAdvance(right), true);
  const wrong = recordCheck(s, "q1", { correct: false, correct_answer: "táo" });
  assert.equal(shouldAutoAdvance(wrong), false);
  assert.equal(wrong.checks.q1.correct_answer, "táo");
  const failed = recordCheckFailed(s, "q1");
  assert.equal(isChecking(failed), false);
  assert.equal(shouldAutoAdvance(failed), false);
});

test("advance: chưa chọn thì đứng yên; câu cuối → báo nộp bài", () => {
  let s = createSession(Q);
  assert.equal(advance(s).submit, false);
  assert.equal(advance(s).session.index, 0);
  s = advance(pickOption(s, "táo")).session;
  assert.equal(s.index, 1);
  assert.equal(s.picked, null);
  s = advance(pickOption(s, "lê")).session;
  assert.equal(isLastQuestion(s), true);
  const r = advance(pickOption(s, "nho"));
  assert.equal(r.submit, true);
  assert.equal(r.session.finished, true);
  assert.equal(Object.keys(r.session.answers).length, 3);
  // Đã xong mà nộp lỗi → bấm lại vẫn báo nộp
  assert.equal(advance(r.session).submit, true);
});

test("nextLabel: Tiếp / Nộp bài / Thử nộp lại", () => {
  let s = createSession(Q);
  assert.equal(nextLabel(s), "Tiếp");
  s = advance(pickOption(advance(pickOption(s, "a")).session, "b")).session;
  assert.equal(nextLabel(s), "Nộp bài");
  s = advance(pickOption(s, "c")).session;
  assert.equal(nextLabel(s), "Thử nộp lại");
});

test("wrongCount + retryWrong: chỉ câu sai, đáp án trộn lại, bắt đầu lại từ đầu", () => {
  const result = { details: { q1: { correct: true }, q2: { correct: false }, q3: { correct: false } } };
  assert.equal(wrongCount(Q, result), 2);
  assert.equal(wrongCount(Q, null), 0);
  const reverse = (arr) => [...arr].reverse();
  const s = retryWrong(Q, result, reverse);
  assert.deepEqual(s.questions.map((q) => q.id), ["q2", "q3"]);
  assert.deepEqual(s.questions[0].options, ["nho", "cam", "táo", "lê"]);
  assert.equal(s.index, 0);
  assert.equal(s.finished, false);
  // Không làm hỏng câu gốc
  assert.deepEqual(Q[1].options, ["lê", "táo", "cam", "nho"]);
});

test("retryWrong: câu thiếu trong details coi là sai", () => {
  const s = retryWrong(Q, { details: { q1: { correct: true } } }, (a) => a);
  assert.deepEqual(s.questions.map((q) => q.id), ["q2", "q3"]);
});

test("shuffle: giữ đủ phần tử, không sửa mảng gốc, theo hàm random", () => {
  const src = [1, 2, 3, 4];
  const out = shuffle(src, () => 0);
  assert.deepEqual([...out].sort(), [1, 2, 3, 4]);
  assert.deepEqual(src, [1, 2, 3, 4]);
  assert.deepEqual(out, [2, 3, 4, 1]);
});

test("quizStartOutcome: có câu → chơi; 409/rỗng → câu server + cần lưu từ; lỗi khác → câu chung", () => {
  assert.deepEqual(quizStartOutcome(200, { questions: Q }), { questions: Q });
  assert.deepEqual(
    quizStartOutcome(409, { error: "Lưu thêm 2 từ nữa để mở quiz nhé.", questions: [] }),
    { error: "Lưu thêm 2 từ nữa để mở quiz nhé.", needsWords: true },
  );
  assert.deepEqual(quizStartOutcome(200, { questions: [] }), {
    error: "Chưa đủ từ vựng để tạo quiz. Hãy lưu thêm từ khi dịch.", needsWords: true,
  });
  assert.deepEqual(quizStartOutcome(500, { error: "x" }), {
    error: "Có lỗi xảy ra, vui lòng thử lại.", needsWords: false,
  });
  // 402: paywall toàn cục lo, trang không hiện lỗi trùng
  assert.deepEqual(quizStartOutcome(402, { code: "limit" }), { error: null, needsWords: false });
});

test("readQuizMode / writeQuizMode: nhớ chế độ, giá trị lạ hoặc storage lỗi → mặc định", () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(readQuizMode(storage), "en_to_vi");
  writeQuizMode(storage, "vi_to_en");
  assert.equal(store.get(QUIZ_MODE_KEY), "vi_to_en");
  assert.equal(readQuizMode(storage), "vi_to_en");
  store.set(QUIZ_MODE_KEY, "xyz");
  assert.equal(readQuizMode(storage), "en_to_vi");
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(readQuizMode(broken), "en_to_vi");
  assert.doesNotThrow(() => writeQuizMode(broken, "vi_to_en"));
  assert.equal(readQuizMode(undefined), "en_to_vi");
});
