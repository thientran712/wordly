// Định dạng số / tiền thống nhất toàn web — kiểu Việt Nam (vi-VN): dấu chấm
// ngăn hàng nghìn. Không dùng toLocaleString() trần: kết quả đổi theo locale
// trình duyệt (máy để tiếng Anh sẽ hiện "10,000").

const NUMBER = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** 1234567 → "1.234.567" */
export function formatNumber(n) {
  const v = Number(n);
  return NUMBER.format(Number.isFinite(v) ? Math.round(v) : 0);
}

/** 249000 → "249.000đ" (không khoảng trắng để giá không xuống dòng). */
export function formatVnd(n) {
  return `${formatNumber(n)}đ`;
}
