import test from "node:test";
import assert from "node:assert/strict";
import { profileSubtitle, proCardState, deletionMode, canChangePassword } from "../../src/lib/profile/hub.js";

test("profileSubtitle: Trình độ · mục tiêu · cách đăng nhập", () => {
  assert.equal(profileSubtitle({ skill_level: "B1", learning_goal: "ielts" }, "google"), "Trình độ B1 · IELTS · Google");
  assert.equal(profileSubtitle({ skill_level: "A2", learning_goal: "daily" }, "email"), "Trình độ A2 · Giao tiếp hàng ngày · Email");
  assert.equal(profileSubtitle({ skill_level: "C1", learning_goal: "business" }, "apple"), "Trình độ C1 · Kinh doanh · Apple");
  assert.equal(profileSubtitle(null, null), "Trình độ B1 · Giao tiếp hàng ngày · Email", "thiếu hồ sơ → mặc định như iOS");
});

test("proCardState: miễn phí / Pro / Pro mua trên web có Gia hạn", () => {
  assert.deepEqual(proCardState(null), { kind: "free" });
  assert.deepEqual(proCardState({ pro: false }), { kind: "free" });
  assert.deepEqual(proCardState({ pro: true, expires_at: "2027-01-05T10:00:00Z", source: "app_store" }),
    { kind: "pro", until: "05/01/2027", renew: false });
  assert.deepEqual(proCardState({ pro: true, expires_at: "2027-01-05T20:00:00Z", source: "web" }),
    { kind: "pro", until: "06/01/2027", renew: true }, "ngày theo giờ Việt Nam");
  assert.deepEqual(proCardState({ pro: true, expires_at: null, source: "gift" }), { kind: "pro", until: "", renew: false });
});

test("deletionMode: tài khoản Apple phải xoá trong app iPhone (cần Apple xác nhận lại)", () => {
  assert.equal(deletionMode("apple"), "app");
  assert.equal(deletionMode("email"), "web");
  assert.equal(deletionMode("google"), "web");
  assert.equal(deletionMode(null), "web");
});

test("canChangePassword: chỉ tài khoản email", () => {
  assert.equal(canChangePassword("email"), true);
  assert.equal(canChangePassword("google"), false);
  assert.equal(canChangePassword("apple"), false);
});

test("proCardState: Pro web sắp hết (≤ 3 ngày) → có dòng nhắc gia hạn", () => {
  const now = new Date("2027-01-26T03:00:00Z");
  assert.deepEqual(proCardState({ pro: true, expires_at: "2027-01-28T03:21:37Z", source: "web" }, now),
    { kind: "pro", until: "28/01/2027", renew: true, soon: "Hết hạn sau 2 ngày (28/01) — gói web không tự gia hạn" });
  assert.equal(proCardState({ pro: true, expires_at: "2027-01-28T03:21:37Z", source: "app_store" }, now).soon, undefined);
});
