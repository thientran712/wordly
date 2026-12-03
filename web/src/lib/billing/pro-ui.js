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
