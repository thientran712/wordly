import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCode, isValidCode, secondsUntilResend, resendLabel, RESEND_COOLDOWN_S,
  authErrorKind, authErrorMessage, signupOutcome,
} from "../../src/lib/auth/signup-code.js";

test("normalizeCode: chỉ giữ chữ số, tối đa 6 (dán cả câu vẫn lấy đúng mã)", () => {
  assert.equal(normalizeCode("123 456"), "123456");
  assert.equal(normalizeCode("Mã của bạn: 987654."), "987654");
  assert.equal(normalizeCode("12345678"), "123456");
  assert.equal(normalizeCode(""), "");
  assert.equal(normalizeCode(null), "");
});

test("isValidCode: đúng 6 chữ số", () => {
  assert.equal(isValidCode("123456"), true);
  assert.equal(isValidCode("12345"), false);
  assert.equal(isValidCode("12345a"), false);
  assert.equal(isValidCode("1234567"), false);
});

test("secondsUntilResend: chờ 60 s, làm tròn lên, chưa gửi thì 0", () => {
  assert.equal(RESEND_COOLDOWN_S, 60);
  const t = 1_000_000;
  assert.equal(secondsUntilResend(null, t), 0);
  assert.equal(secondsUntilResend(t, t), 60);
  assert.equal(secondsUntilResend(t, t + 500), 60);
  assert.equal(secondsUntilResend(t, t + 59_001), 1);
  assert.equal(secondsUntilResend(t, t + 60_000), 0);
  assert.equal(secondsUntilResend(t, t + 999_999), 0);
});

test("resendLabel: chữ như iOS", () => {
  assert.equal(resendLabel(42), "Gửi lại mã sau 42s");
  assert.equal(resendLabel(0), "Gửi lại mã");
});

test("authErrorKind: theo mã GoTrue", () => {
  assert.equal(authErrorKind({ code: "email_not_confirmed" }), "emailNotConfirmed");
  assert.equal(authErrorKind({ code: "over_email_send_rate_limit" }), "rateLimited");
  assert.equal(authErrorKind({ code: "over_request_rate_limit" }), "rateLimited");
  assert.equal(authErrorKind({ code: "otp_expired" }), "codeInvalid");
  assert.equal(authErrorKind({ code: "user_already_exists" }), "userExists");
  assert.equal(authErrorKind({ code: "email_exists" }), "userExists");
  assert.equal(authErrorKind({ code: "invalid_credentials" }), "invalidCredentials");
  assert.equal(authErrorKind({ code: "weak_password" }), "weakPassword");
});

test("authErrorKind: server cũ không có mã → đoán theo message", () => {
  assert.equal(authErrorKind({ message: "Email not confirmed" }), "emailNotConfirmed");
  assert.equal(authErrorKind({ message: "For security purposes, you can only request this after 42 seconds." }), "rateLimited");
  assert.equal(authErrorKind({ message: "Token has expired or is invalid" }), "codeInvalid");
  assert.equal(authErrorKind({ message: "User already registered" }), "userExists");
  assert.equal(authErrorKind({ message: "Invalid login credentials" }), "invalidCredentials");
  assert.equal(authErrorKind({ message: "Failed to fetch" }), "network");
  assert.equal(authErrorKind({ name: "AuthRetryableFetchError", message: "" }), "network");
  assert.equal(authErrorKind({ message: "something odd" }), "other");
  assert.equal(authErrorKind(null), "other");
});

test("authErrorMessage: câu tiếng Việt như iOS AuthFlow.message", () => {
  assert.equal(authErrorMessage("codeInvalid"), "Mã không đúng. Dùng mã trong email mới nhất — gửi lại mã thì mã cũ không dùng được nữa.");
  assert.equal(authErrorMessage("rateLimited"), "Bạn gửi mã hơi nhanh, chờ khoảng 1 phút rồi thử lại.");
  assert.equal(authErrorMessage("invalidCredentials"), "Email hoặc mật khẩu không đúng");
  assert.equal(authErrorMessage("userExists"), "Email này đã có tài khoản. Đăng nhập hoặc dùng \"Quên mật khẩu\".");
  assert.equal(authErrorMessage("other"), "Có lỗi xảy ra, thử lại sau ít phút.");
  assert.equal(authErrorMessage("không có"), "Có lỗi xảy ra, thử lại sau ít phút.");
});

test("signupOutcome: có session → vào luôn (server tắt xác nhận)", () => {
  assert.equal(signupOutcome({ data: { user: { identities: [{}] }, session: {} } }), "signed_in");
});

test("signupOutcome: chưa có session → nhập mã", () => {
  assert.equal(signupOutcome({ data: { user: { identities: [{}] }, session: null } }), "code_sent");
});

test("signupOutcome: email đã có tài khoản (user giả không identity, hoặc lỗi user_exists)", () => {
  assert.equal(signupOutcome({ data: { user: { identities: [] }, session: null } }), "already_registered");
  assert.equal(signupOutcome({ error: { code: "user_already_exists" } }), "already_registered");
});

test("signupOutcome: đăng ký lại trong 1 phút → mã vừa gửi vẫn dùng được", () => {
  assert.equal(signupOutcome({ error: { code: "over_email_send_rate_limit" } }), "code_recently_sent");
});

test("signupOutcome: lỗi khác → error", () => {
  assert.equal(signupOutcome({ error: { code: "weak_password" } }), "error");
});
