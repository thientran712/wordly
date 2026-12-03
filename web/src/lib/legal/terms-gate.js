// Cửa đồng ý Điều khoản trên web — cùng quyết định với iOS TermsConsent.decision
// (spec 2026-10-15-terms-consent-design.md): đăng nhập là đồng ý, chưa ghi lần
// nào thì tự ghi; chỉ hỏi lại khi Điều khoản lên phiên bản mới.

/**
 * Phản hồi GET /api/profile → việc cần làm.
 * @returns {"none" | "silent_accept" | "prompt"}
 */
export function termsAction(response) {
  const current = response?.terms_current_version;
  // Server không báo phiên bản (hoặc lỗi) → không khoá người dùng
  if (!Number.isInteger(current)) return "none";
  const accepted = response?.profile?.terms_version;
  if (accepted == null) return "silent_accept";
  return accepted >= current ? "none" : "prompt";
}

const SKIP_EXACT = new Set([
  "/login", "/signup", "/forgot-password", "/reset-password",
  "/terms", "/privacy", "/support", "/mobile-only",
]);
const SKIP_PREFIX = ["/auth/", "/email-templates/"];

/** Trang đăng nhập, trang pháp lý (phải đọc được điều khoản), link email → không chặn. */
export function skipsTermsGate(pathname) {
  if (typeof pathname !== "string") return false;
  return SKIP_EXACT.has(pathname) || SKIP_PREFIX.some((p) => pathname.startsWith(p));
}

/** 4 ý tóm tắt trên màn "Wordly cập nhật Điều khoản" — chữ y như iOS TermsConsentView. */
export const TERMS_POINTS = [
  { title: "Email và tên", detail: "để tạo và giữ tài khoản của bạn" },
  { title: "Từ đã lưu, sổ tay, lịch sử dịch", detail: "chỉ bạn xem được, dùng để ôn tập" },
  { title: "Mã thiết bị", detail: "chỉ khi bạn bật thông báo nhắc ôn" },
  { title: "Không bán dữ liệu", detail: "không chia sẻ email, tên hay từ của bạn cho quảng cáo" },
];
