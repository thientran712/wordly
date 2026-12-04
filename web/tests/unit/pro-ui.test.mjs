import test from "node:test";
import assert from "node:assert/strict";
import { formatVnd, yearlySavingsPercent, monthlyEquivalent, checkoutPhase, POLL_MS, formatDateVn } from "../../src/lib/billing/pro-ui.js";

test("formatVnd: dấu chấm hàng nghìn + đ, không xuống dòng", () => {
  assert.equal(formatVnd(249000), "249.000đ");
  assert.equal(formatVnd(29000), "29.000đ");
  assert.equal(formatVnd(1250000), "1.250.000đ");
});

test("tiết kiệm gói năm: làm tròn xuống như iOS; quy ra tháng làm tròn", () => {
  assert.equal(yearlySavingsPercent(29000, 249000), 28);
  assert.equal(yearlySavingsPercent(29000, 400000), 0, "đắt hơn thì không khoe tiết kiệm");
  assert.equal(monthlyEquivalent(249000), 20750);
});

test("checkoutPhase: paid / review / hết hạn 30 phút / đang chờ", () => {
  const now = new Date("2026-12-03T10:20:00Z");
  const o = { status: "pending", expires_at: "2026-12-03T10:30:00Z" };
  assert.equal(checkoutPhase(o, now), "pending");
  assert.equal(checkoutPhase({ ...o, expires_at: "2026-12-03T10:10:00Z" }, now), "expired");
  assert.equal(checkoutPhase({ ...o, status: "paid", expires_at: "2026-12-03T10:10:00Z" }, now), "paid");
  assert.equal(checkoutPhase({ ...o, status: "review" }, now), "review");
  assert.equal(POLL_MS, 3000);
});

test("formatDateVn: dd/MM/yyyy giờ Việt Nam", () => {
  assert.equal(formatDateVn("2027-12-03T18:00:00Z"), "04/12/2027");
  assert.equal(formatDateVn(null), "");
});

import { paywallCopy, showsLimits, remainingOf } from "../../src/lib/billing/pro-ui.js";

test("paywallCopy: tiêu đề theo mã giới hạn, như PaywallView iOS", () => {
  assert.deepEqual(paywallCopy("limit_saved_words", 30), {
    title: "Bạn đã lưu đủ 30 từ",
    hint: "Từ đã lưu vẫn giữ nguyên. Bạn có thể bỏ lưu bớt từ đã thuộc để lưu từ mới.",
  });
  assert.equal(paywallCopy("limit_advanced_translate", 5).title, "Hết 5 lượt dịch câu hôm nay");
  assert.equal(paywallCopy("limit_dictionary", 5).title, "Hết 5 lượt tra từ mới hôm nay");
  assert.equal(paywallCopy("limit_image", 1).title, "Hết lượt dịch ảnh miễn phí hôm nay");
  assert.equal(paywallCopy("limit_voice", 1).title, "Hết lượt dịch giọng nói miễn phí hôm nay");
  assert.equal(paywallCopy("limit_push_slots", 1).title, "Thêm khung giờ nhắc ôn với Pro");
  assert.equal(paywallCopy("la", null).title, "Học không giới hạn với Wordly Pro");
  assert.equal(paywallCopy("limit_dictionary", 5).hint, "Lượt miễn phí làm mới lúc 0:00.");
});

test("showsLimits: chỉ khi đang chặn và chưa Pro", () => {
  assert.equal(showsLimits({ enforced: true, pro: false }), true);
  assert.equal(showsLimits({ enforced: false, pro: false }), false);
  assert.equal(showsLimits({ enforced: true, pro: true }), false);
  assert.equal(showsLimits(null), false);
});

test("remainingOf: còn bao nhiêu lượt; không giới hạn → null", () => {
  const s = { limits: { image: { used: 1, limit: 1 }, advanced_translate: { used: 3, limit: 5 }, voice: { used: 0, limit: null } } };
  assert.equal(remainingOf(s, "image"), 0);
  assert.equal(remainingOf(s, "advanced_translate"), 2);
  assert.equal(remainingOf(s, "voice"), null);
  assert.equal(remainingOf(null, "image"), null);
});
