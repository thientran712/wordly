// Hiển thị Pro trên web — logic thuần, client import được (không node:crypto).
import { PRO_LIMITS } from "./plan.js";
export const POLL_MS = 3000;

// 249000 → "249.000đ" — helper chung ở lib/ui/format.js.
export { formatVnd } from "../ui/format.js";

/** % tiết kiệm của gói năm so với 12 × gói tháng, làm tròn xuống (như iOS). */
export function yearlySavingsPercent(monthPrice, yearPrice) {
  const full = monthPrice * 12;
  return full > yearPrice ? Math.floor((1 - yearPrice / full) * 100) : 0;
}

export const monthlyEquivalent = (yearPrice) => Math.round(yearPrice / 12);

/** Trạng thái trang thanh toán: paid | review | expired | pending. */
export function checkoutPhase(order, now = new Date()) {
  if (order.status === "paid") return "paid";
  if (order.status === "review") return "review";
  return new Date(order.expires_at).getTime() <= now.getTime() ? "expired" : "pending";
}

/** dd/MM/yyyy theo giờ Việt Nam. */
export function formatDateVn(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

const RESET_HINT = "Lượt miễn phí làm mới lúc 0:00.";

/**
 * Tiêu đề paywall theo mã 402 (bong bóng linh vật). Câu chữ chủ dự án duyệt 01/01/2027, chung với
 * PaywallReason iOS (design/phase2-cases.json › paywallCopy): ấm, không gây áp lực. Dòng phụ giữ nguyên.
 */
export function paywallCopy(code, limit) {
  switch (code) {
    case "limit_saved_words":
      return { title: `Sổ từ đầy ${limit} từ rồi! Lên Pro để lưu không giới hạn nha`, hint: "Từ đã lưu vẫn giữ nguyên. Bạn có thể bỏ lưu bớt từ đã thuộc để lưu từ mới." };
    case "limit_advanced_translate":
      return { title: `Hôm nay bạn dịch đủ ${limit} câu rồi! Lên Pro để dịch thoải mái nha`, hint: RESET_HINT };
    case "limit_dictionary":
      return { title: `Bạn tra đủ ${limit} từ mới hôm nay rồi, siêng quá! Lên Pro để tra thoải mái nha`, hint: RESET_HINT };
    case "limit_image":
      return { title: "Lượt dịch ảnh miễn phí hôm nay hết rồi. Lên Pro để chụp dịch thoải mái nha", hint: RESET_HINT };
    case "limit_voice":
      return { title: "Lượt dịch giọng nói miễn phí hôm nay hết rồi. Lên Pro để nói dịch thoải mái nha", hint: RESET_HINT };
    case "limit_push_slots":
      return { title: `Muốn được nhắc ôn nhiều lần hơn? Pro có tới ${PRO_LIMITS.push_slots} khung giờ nha`, hint: null };
    default:
      return { title: "Học thoải mái, không giới hạn với Wordly Pro", hint: null };
  }
}

/** Pro chạm trần chống lạm dụng (402 `abuse:true`): chỉ báo, không có gói. */
export const abuseCopy = "Hôm nay bạn đã dùng rất nhiều, mai quay lại nha";

/** Hiện bộ đếm / ổ khoá chỉ khi server đang chặn và người dùng chưa Pro (như iOS showsLimits). */
export const showsLimits = (status) => Boolean(status?.enforced && !status?.pro);

/** Còn bao nhiêu lượt của `key`; không giới hạn / chưa biết → null. */
export function remainingOf(status, key) {
  const l = status?.limits?.[key];
  if (!l || l.limit == null) return null;
  return Math.max(0, l.limit - (l.used || 0));
}
