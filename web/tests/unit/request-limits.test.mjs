// Giới hạn đầu vào cho route trước đây thiếu (rà soát NFR 28/12): tiêu đề phiên
// luyện nói gửi cả mảng messages cho AI, log widget không giới hạn items.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  titleTranscript,
  TITLE_MAX_MESSAGES,
  TITLE_MAX_CHARS_PER_MESSAGE,
  validateWidgetItems,
  WIDGET_LOG_MAX_ITEMS,
} from "../../src/lib/security/request-limits.js";

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8");

test("titleTranscript: rỗng / không phải mảng → lỗi 400", () => {
  assert.equal(titleTranscript([]).error, "Missing messages");
  assert.equal(titleTranscript(null).error, "Missing messages");
  assert.equal(titleTranscript("x").error, "Missing messages");
});

test("titleTranscript: quá nhiều tin nhắn → lỗi (chỉ cần câu mở đầu)", () => {
  const many = Array.from({ length: 21 }, () => ({ role: "user", content: "hi" }));
  assert.ok(titleTranscript(many).error);
});

test("titleTranscript: chỉ lấy vài tin đầu, cắt độ dài từng tin", () => {
  const msgs = Array.from({ length: 10 }, (_, i) => ({ role: "user", content: `m${i}` + "x".repeat(5000) }));
  const { transcript, error } = titleTranscript(msgs);
  assert.equal(error, undefined);
  const lines = transcript.split("\n");
  assert.equal(lines.length, TITLE_MAX_MESSAGES);
  for (const l of lines) assert.ok(l.length <= TITLE_MAX_CHARS_PER_MESSAGE + "assistant: ".length);
});

test("titleTranscript: tin hợp lệ như web/iOS gửi giữ nguyên định dạng role: content", () => {
  const { transcript } = titleTranscript([
    { role: "assistant", content: "Hi there" },
    { role: "user", content: "Let's talk about travel" },
  ]);
  assert.equal(transcript, "assistant: Hi there\nuser: Let's talk about travel");
});

test("titleTranscript: role lạ / content không phải chuỗi không làm vỡ", () => {
  const { transcript } = titleTranscript([{ role: { x: 1 }, content: 42 }, null]);
  assert.equal(typeof transcript, "string");
  assert.ok(transcript.length > 0);
});

test("validateWidgetItems: rỗng → lỗi, quá giới hạn → lỗi, bình thường → null", () => {
  assert.ok(validateWidgetItems([]));
  assert.ok(validateWidgetItems(undefined));
  assert.ok(validateWidgetItems(Array.from({ length: WIDGET_LOG_MAX_ITEMS + 1 }, () => ({ id: "a" }))));
  assert.equal(validateWidgetItems([{ id: "a" }]), null);
  assert.equal(validateWidgetItems(Array.from({ length: WIDGET_LOG_MAX_ITEMS }, () => ({ id: "a" }))), null);
});

test("route tiêu đề + log widget có rate limit theo user và dùng giới hạn đầu vào", () => {
  const title = src("app/api/practice/sessions/[id]/title/route.js");
  assert.match(title, /checkRateLimitDb\(/);
  assert.match(title, /titleTranscript\(/);
  assert.doesNotMatch(title, /messages\.map\(/);
  const widget = src("app/api/widget/log-shown/route.js");
  assert.match(widget, /checkRateLimitDb\(/);
  assert.match(widget, /validateWidgetItems\(/);
});

test("/api/email/test đã xoá: không web/iOS nào gọi, gửi mail thật không rate limit", () => {
  assert.equal(existsSync(new URL("../../src/app/api/email/test/route.js", import.meta.url)), false);
});
