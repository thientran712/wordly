import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newPasswordError, passwordLengthError, MIN_PASSWORD } from "../../src/lib/auth/password-reset.js";
import { pinLabel } from "../../src/lib/word-source/ui.js";

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8");

test("newPasswordError: như iOS — tối thiểu 8 ký tự (khớp GOTRUE_PASSWORD_MIN_LENGTH), nhập lại phải khớp", () => {
  assert.equal(MIN_PASSWORD, 8);
  assert.equal(newPasswordError("abcdefgh", "abcdefgh"), "");
  assert.equal(newPasswordError("abcdefg", "abcdefg"), "Mật khẩu tối thiểu 8 ký tự");
  assert.equal(newPasswordError("abcdefgh", "abcdefgx"), "Mật khẩu nhập lại không khớp");
});

test("passwordLengthError: đăng ký kiểm ≥ 8 phía client trước khi gọi GoTrue", () => {
  assert.equal(passwordLengthError("abcdefgh"), "");
  assert.equal(passwordLengthError("abc"), "Mật khẩu tối thiểu 8 ký tự");
  assert.equal(passwordLengthError(undefined), "Mật khẩu tối thiểu 8 ký tự");
});

test("form đăng ký + trang đặt lại mật khẩu dùng chung luật độ dài; đăng nhập KHÔNG chặn (tài khoản cũ 6-7 ký tự)", () => {
  const form = src("components/auth/useAuthForm.js"); // logic tách khỏi AuthForm (lát F)
  assert.match(form, /passwordLengthError\(password\)/);
  assert.doesNotMatch(form, /minLength=\{6\}/);
  const reset = src("components/auth/useResetPassword.js");
  assert.match(reset, /newPasswordError\(password, confirm\)/);
  assert.doesNotMatch(reset, /length < 6/);
  const change = src("components/profile/useChangePassword.js"); // logic tách khỏi ChangePasswordModal (lát G)
  assert.match(change, /newPasswordError\(password, confirm\)/);
  assert.doesNotMatch(change, /length < 6|6 ký tự/);
});

test("quên mật khẩu: nhập mã 6 số (email chỉ có mã), không chờ bấm link", () => {
  const s = src("components/auth/useForgotPassword.js") + src("components/auth/ForgotPasswordV1.js");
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
