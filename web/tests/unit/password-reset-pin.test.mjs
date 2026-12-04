import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newPasswordError } from "../../src/lib/auth/password-reset.js";
import { pinLabel } from "../../src/lib/word-source/ui.js";

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8");

test("newPasswordError: như iOS — tối thiểu 6 ký tự, nhập lại phải khớp", () => {
  assert.equal(newPasswordError("abcdef", "abcdef"), "");
  assert.equal(newPasswordError("abc", "abc"), "Mật khẩu tối thiểu 6 ký tự");
  assert.equal(newPasswordError("abcdef", "abcdeg"), "Mật khẩu nhập lại không khớp");
});

test("quên mật khẩu: nhập mã 6 số (email chỉ có mã), không chờ bấm link", () => {
  const s = src("app/(auth)/forgot-password/page.js");
  assert.match(s, /verifyOtp\(\{[^}]*type:\s*"recovery"/);
  assert.match(s, /updateUser\(\{\s*password/);
  assert.match(s, /Gửi mã xác nhận/);
  assert.match(s, /Đổi mật khẩu/);
  assert.doesNotMatch(s, /Nhấn vào liên kết trong email/);
});

test("pinLabel: Ghim / Đã ghim", () => {
  assert.equal(pinLabel({ pinned_ids: ["a"] }, "a"), "Đã ghim");
  assert.equal(pinLabel({ pinned_ids: [] }, "a"), "Ghim");
  assert.equal(pinLabel(null, "a"), "Ghim");
});

test("popup từ đã lưu có nút ghim, lưu qua /api/word-source", () => {
  const s = src("components/vocabulary/SavedWordDetail.js");
  assert.match(s, /togglePin\(/);
  assert.match(s, /\/api\/word-source/);
  assert.match(s, /Tối đa 30 từ ghim/);
});
