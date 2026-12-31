import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

// Plan Phase 2 lát B: màn Dịch Cozy chỉ thay lớp trình bày — logic ở useTranslate / useTranslateHistory.
const root = new URL("../../src/", import.meta.url);
const src = (p) => readFileSync(new URL(p, root), "utf8");
const dir = new URL("components/v2/translate/", root);
const v2Files = () => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".js")) : []);
const code = (s) => s.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

test("/ chọn giao diện theo cờ UI_V2: v2 → TranslateScreen, còn lại → giao diện cũ", () => {
  const page = src("app/page.js");
  assert.doesNotMatch(page, /^"use client"/m, "trang / phải là server component để đọc cờ theo request");
  assert.match(page, /currentUiContext\(\)/);
  assert.match(page, /TranslateScreen/);
  assert.match(page, /HomeV1/);
  assert.match(src("components/home/HomeV1.js"), /InlineTranslate/);
});

test("màn Dịch v2 dùng hook chung, không chép logic gọi API dịch / lịch sử / từ điển", () => {
  const files = v2Files();
  assert.ok(files.includes("TranslateScreen.js"), "thiếu TranslateScreen.js");
  const all = files.map((f) => code(src(`components/v2/translate/${f}`))).join("\n");
  assert.match(all, /useTranslate\(/);
  assert.match(all, /useTranslateHistory\(/);
  assert.doesNotMatch(all, /\/api\/translate(?!-history\?saved)|\/api\/dictionary|\/api\/tts/, "gọi API dịch trực tiếp = chép logic");
  assert.match(all, /toolState\(/);
  assert.match(all, /dailyGoalProgress\(/);
  assert.match(all, /recentLookups\(/);
});

test("WordCard ẩn Hỏi Alex (§9-D4); thẻ câu có chia sẻ (Web Share, dự phòng sao chép)", () => {
  const all = v2Files().map((f) => code(src(`components/v2/translate/${f}`))).join("\n");
  assert.doesNotMatch(all, /Hỏi Alex/);
  assert.match(all, /navigator\.share/);
  assert.match(all, /navigator\.clipboard/);
  assert.match(all, /k-lock/);
});
