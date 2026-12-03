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
