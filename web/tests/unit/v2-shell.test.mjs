import test from "node:test";
import assert from "node:assert/strict";
import { shellChrome, tabAction } from "../../src/lib/ui/shell.js";

// Spec §4.0: 5 tab; khách thấy Dịch, tab khác hiện màn mời đăng nhập (không văng sang /login).

test("trang đăng nhập/đăng ký/quên mật khẩu, Alex: không có thanh tab", () => {
  for (const p of ["/login", "/signup", "/forgot-password", "/reset-password", "/practice", "/mobile-only"]) {
    assert.equal(shellChrome(p).nav, false, p);
  }
});

test("trang trong app: có thanh tab, tô đúng tab", () => {
  assert.deepEqual(shellChrome("/"), { nav: true, active: "translate" });
  assert.deepEqual(shellChrome("/vocabulary"), { nav: true, active: "review" });
  assert.deepEqual(shellChrome("/speak"), { nav: true, active: "journey" });
  assert.deepEqual(shellChrome("/pro/checkout/1"), { nav: true, active: "me" });
});

test("trang pháp lý: có thanh tab nhưng không tô tab nào", () => {
  assert.deepEqual(shellChrome("/privacy"), { nav: true, active: null });
  assert.deepEqual(shellChrome("/terms"), { nav: true, active: null });
});

test("tabAction: đã đăng nhập → đi tới; khách → chỉ Dịch đi tới, còn lại mời đăng nhập", () => {
  for (const k of ["translate", "journey", "review", "arena", "me"]) assert.equal(tabAction(k, true), "navigate");
  assert.equal(tabAction("translate", false), "navigate");
  for (const k of ["journey", "review", "arena", "me"]) assert.equal(tabAction(k, false), "invite");
});
