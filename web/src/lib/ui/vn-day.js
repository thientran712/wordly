// Ngày theo giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7, không giờ mùa hè) cho nhãn
// "Hôm nay/Hôm qua". toISOString().slice(0, 10) là ngày UTC → sai từ 0h–7h sáng VN.
const VN_DAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
});

/** "YYYY-MM-DD" theo giờ VN; chuỗi ngày thuần giữ nguyên; không hợp lệ → "". */
export function vnDayKey(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return VN_DAY.format(d);
}

/** "Hôm nay" / "Hôm qua" / format(dayKey) — so với `now` theo giờ VN. */
export function vnDayLabel(dayKey, now = new Date(), format = (d) => d) {
  if (dayKey === vnDayKey(now)) return "Hôm nay";
  if (dayKey === vnDayKey(new Date(now.getTime() - 86_400_000))) return "Hôm qua";
  return format(dayKey);
}
