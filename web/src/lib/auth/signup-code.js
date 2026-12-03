// Logic thuần của đăng ký bằng mã 6 số trên web — bản JS của iOS AuthFlow
// (mobile/ios/WordlyiOS/Features/Auth/AuthFlow.swift), cùng chữ, cùng cách
// phân loại lỗi GoTrue, để người dùng thấy một giọng ở cả hai nơi.

/** GoTrue chặn gửi email cùng địa chỉ dày hơn 60 giây (SMTP_MAX_FREQUENCY mặc định). */
export const RESEND_COOLDOWN_S = 60;
/** Khớp GOTRUE_MAILER_OTP_EXP=3600 trên VPS (và chữ "60 phút" trong mẫu email). */
export const CODE_VALIDITY_NOTE = "Mã có hiệu lực 60 phút. Chỉ mã trong email mới nhất dùng được.";
export const RESENT_NOTE = "Đã gửi mã mới — mã cũ không còn dùng được.";
export const CODE_FORMAT_ERROR = "Mã xác nhận gồm 6 chữ số trong email";

/** Ô mã: chỉ giữ chữ số, tối đa 6 (dán cả câu trong email vẫn lấy đúng mã). */
export function normalizeCode(input) {
  return String(input ?? "").replace(/\D/g, "").slice(0, 6);
}

export function isValidCode(code) {
  return /^\d{6}$/.test(code);
}

/** Số giây còn phải chờ trước khi được gửi lại mã (làm tròn lên). Thời gian tính bằng ms. */
export function secondsUntilResend(lastSentMs, nowMs) {
  if (lastSentMs == null) return 0;
  return Math.max(0, Math.ceil(RESEND_COOLDOWN_S - (nowMs - lastSentMs) / 1000));
}

export function resendLabel(wait) {
  return wait > 0 ? `Gửi lại mã sau ${wait}s` : "Gửi lại mã";
}

const KIND_BY_CODE = {
  email_not_confirmed: "emailNotConfirmed",
  over_email_send_rate_limit: "rateLimited",
  over_request_rate_limit: "rateLimited",
  otp_expired: "codeInvalid",
  user_already_exists: "userExists",
  email_exists: "userExists",
  invalid_credentials: "invalidCredentials",
  weak_password: "weakPassword",
};

/** Lỗi supabase-js (AuthError có `code`) → loại; server cũ không có mã thì đoán theo message. */
export function authErrorKind(error) {
  if (!error) return "other";
  const byCode = KIND_BY_CODE[error.code];
  if (byCode) return byCode;
  if (error.name === "AuthRetryableFetchError") return "network";
  const m = String(error.message ?? "").toLowerCase();
  if (m.includes("email not confirmed")) return "emailNotConfirmed";
  if (m.includes("rate limit") || m.includes("security purposes")) return "rateLimited";
  if (m.includes("token has expired") || (m.includes("otp") && m.includes("invalid"))) return "codeInvalid";
  if (m.includes("already registered")) return "userExists";
  if (m.includes("invalid login") || m.includes("invalid email or password")) return "invalidCredentials";
  if (m.includes("failed to fetch") || m.includes("network") || m.includes("internet") || m.includes("offline")) return "network";
  return "other";
}

const MESSAGES = {
  emailNotConfirmed: "Email chưa được xác nhận. Nhập mã 6 số trong email để hoàn tất.",
  rateLimited: "Bạn gửi mã hơi nhanh, chờ khoảng 1 phút rồi thử lại.",
  // GoTrue trả otp_expired cho cả mã sai lẫn mã cũ: không khuyên gửi lại trước.
  codeInvalid: "Mã không đúng. Dùng mã trong email mới nhất — gửi lại mã thì mã cũ không dùng được nữa.",
  userExists: "Email này đã có tài khoản. Đăng nhập hoặc dùng \"Quên mật khẩu\".",
  invalidCredentials: "Email hoặc mật khẩu không đúng",
  weakPassword: "Mật khẩu quá yếu, thử mật khẩu dài hơn.",
  network: "Lỗi kết nối mạng. Kiểm tra internet và thử lại.",
  other: "Có lỗi xảy ra, thử lại sau ít phút.",
};

export function authErrorMessage(kind) {
  return MESSAGES[kind] ?? MESSAGES.other;
}

/**
 * Kết quả supabase.auth.signUp → bước tiếp theo (như iOS AuthManager.signUp).
 * @returns {"signed_in" | "code_sent" | "already_registered" | "code_recently_sent" | "error"}
 */
export function signupOutcome({ data, error } = {}) {
  if (error) {
    const kind = authErrorKind(error);
    if (kind === "userExists") return "already_registered";
    // Đăng ký lại cùng email trong vòng 1 phút: mã vừa gửi vẫn dùng được
    if (kind === "rateLimited") return "code_recently_sent";
    return "error";
  }
  // Email đã có tài khoản đã xác nhận: GoTrue không báo lỗi (chống dò email)
  // mà trả user giả không có identity, và không gửi mã.
  if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) return "already_registered";
  if (data?.session) return "signed_in";
  return "code_sent";
}
