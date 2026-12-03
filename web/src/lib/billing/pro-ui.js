// Hiển thị Pro trên web — logic thuần, client import được (không node:crypto).
export const POLL_MS = 3000;

/** 249000 → "249.000đ" */
export function formatVnd(n) {
  return `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}đ`;
}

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
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

const RESET_HINT = "Lượt miễn phí làm mới lúc 0:00.";

/** Tiêu đề paywall theo mã 402 của server (bảng tiêu đề PaywallView iOS). */
export function paywallCopy(code, limit) {
  switch (code) {
    case "limit_saved_words":
      return { title: `Bạn đã lưu đủ ${limit} từ`, hint: "Từ đã lưu vẫn giữ nguyên. Bạn có thể bỏ lưu bớt từ đã thuộc để lưu từ mới." };
    case "limit_advanced_translate":
      return { title: `Hết ${limit} lượt dịch câu hôm nay`, hint: RESET_HINT };
    case "limit_dictionary":
      return { title: `Hết ${limit} lượt tra từ mới hôm nay`, hint: RESET_HINT };
    case "limit_image":
      return { title: "Hết lượt dịch ảnh miễn phí hôm nay", hint: RESET_HINT };
    case "limit_voice":
      return { title: "Hết lượt dịch giọng nói miễn phí hôm nay", hint: RESET_HINT };
    case "limit_push_slots":
      return { title: "Thêm khung giờ nhắc ôn với Pro", hint: null };
    default:
      return { title: "Học không giới hạn với Wordly Pro", hint: null };
  }
}

/** Hiện bộ đếm / ổ khoá chỉ khi server đang chặn và người dùng chưa Pro (như iOS showsLimits). */
export const showsLimits = (status) => Boolean(status?.enforced && !status?.pro);

/** Còn bao nhiêu lượt của `key`; không giới hạn / chưa biết → null. */
export function remainingOf(status, key) {
  const l = status?.limits?.[key];
  if (!l || l.limit == null) return null;
  return Math.max(0, l.limit - (l.used || 0));
}
