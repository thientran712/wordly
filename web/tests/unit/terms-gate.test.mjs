import test from "node:test";
import assert from "node:assert/strict";
import { termsAction, skipsTermsGate, TERMS_POINTS } from "../../src/lib/legal/terms-gate.js";

test("termsAction: chưa ghi đồng ý lần nào → tự ghi (đăng nhập là đồng ý)", () => {
  assert.equal(termsAction({ profile: { terms_version: null }, terms_current_version: 1 }), "silent_accept");
  assert.equal(termsAction({ profile: {}, terms_current_version: 1 }), "silent_accept");
  assert.equal(termsAction({ profile: null, terms_current_version: 2 }), "silent_accept");
});

test("termsAction: đồng ý bản cũ → hỏi lại", () => {
  assert.equal(termsAction({ profile: { terms_version: 1 }, terms_current_version: 2 }), "prompt");
});

test("termsAction: đã đồng ý bản hiện tại (hoặc mới hơn) → không làm gì", () => {
  assert.equal(termsAction({ profile: { terms_version: 1 }, terms_current_version: 1 }), "none");
  assert.equal(termsAction({ profile: { terms_version: 3 }, terms_current_version: 2 }), "none");
});

test("termsAction: server không báo phiên bản / không có phản hồi → không chặn", () => {
  assert.equal(termsAction({ profile: { terms_version: null } }), "none");
  assert.equal(termsAction(null), "none");
  assert.equal(termsAction(undefined), "none");
});

test("skipsTermsGate: trang đăng nhập, pháp lý, link email không bị chặn", () => {
  for (const p of ["/login", "/signup", "/forgot-password", "/reset-password", "/terms", "/privacy",
    "/support", "/mobile-only", "/auth/callback", "/auth/confirm", "/email-templates/confirmation.html"]) {
    assert.equal(skipsTermsGate(p), true, p);
  }
});

test("skipsTermsGate: trang học vẫn kiểm", () => {
  for (const p of ["/", "/vocabulary", "/review", "/profile", "/pro", "/termsx", "/authx"]) {
    assert.equal(skipsTermsGate(p), false, p);
  }
  assert.equal(skipsTermsGate(null), false);
});

test("TERMS_POINTS: 4 ý như màn iOS", () => {
  assert.deepEqual(TERMS_POINTS.map((p) => p.title), [
    "Email và tên", "Từ đã lưu, sổ tay, lịch sử dịch", "Mã thiết bị", "Không bán dữ liệu",
  ]);
  for (const p of TERMS_POINTS) assert.ok(p.detail.length > 0);
});
