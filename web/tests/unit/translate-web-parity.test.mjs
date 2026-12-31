import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { canSaveText, translateErrorMessage, SAVE_MAX_WORDS, SAVE_MAX_CHARS } from "../../src/lib/translate/save-rules.js";

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8");

test("canSaveText: như iOS — tối đa 6 từ và 60 ký tự", () => {
  assert.equal(SAVE_MAX_WORDS, 6);
  assert.equal(SAVE_MAX_CHARS, 60);
  assert.equal(canSaveText("deadline"), true);
  assert.equal(canSaveText("take it with a grain"), true);
  assert.equal(canSaveText("one two three four five six seven"), false);
  assert.equal(canSaveText("x".repeat(61)), false);
  assert.equal(canSaveText("   "), false);
});

test("translateErrorMessage: câu rõ thay vì ô trống; 402 để paywall lo", () => {
  assert.equal(translateErrorMessage(429), "Bạn dịch hơi nhanh, đợi vài giây rồi thử lại nhé.");
  assert.equal(translateErrorMessage(0), "Mất kết nối — thử lại nhé.");
  assert.equal(translateErrorMessage(500), "Chưa dịch được, thử lại sau nhé.");
  assert.equal(translateErrorMessage(402), "");
  assert.equal(translateErrorMessage(401), "Đăng nhập để dịch câu dài, ảnh và giọng nói.");
});

test("trang Dịch: bỏ thẻ streak và mọi chữ 'email' (đã bỏ nhắc qua email 13/10)", () => {
  assert.doesNotMatch(src("app/page.js"), /HomeRightRail/);
  for (const f of ["GuestBanner", "TranslateOnboarding", "TranslateHistory", "SuggestionHistoryTab"]) {
    const visible = src(`components/home/${f}.js`).split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
    assert.doesNotMatch(visible, /[Ee]mail nhắc|qua email|email và widget|email hoặc widget/, f);
  }
});

test("InlineTranslate: dùng canSaveText, câu lỗi, và ổ khoá ảnh/giọng nói theo hạn mức", () => {
  // Logic ở useTranslate.js, giao diện ở InlineTranslate.js (plan Phase 2 lát B): kiểm cả hai
  const s = src("components/home/InlineTranslate.js") + src("components/home/useTranslate.js");
  assert.match(s, /canSaveText\(/);
  assert.match(s, /translateErrorMessage\(/);
  assert.match(s, /remainingOf\(/);
  assert.match(s, /openPaywall\(/);
  assert.match(s, /Câu dài chỉ lưu trong lịch sử/);
});

test("hộp giới thiệu lần đầu không nhắc Alex / Hỏi AI (Alex đang ẩn như iOS)", () => {
  const s = src("components/home/TranslateOnboarding.js");
  assert.doesNotMatch(s, /Hỏi AI|Alex/);
});
