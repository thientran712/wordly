// Logic thuần màn "Thông báo nhắc ôn" trên web — bản JS của
// ReminderScheduleLogic.swift + ReminderAccess (iOS). Giờ chỉ theo mốc :00/:30
// (spec 2026-10-13 mục 9), cùng câu chữ lỗi với server (slot-time.js).
import { HALF_HOUR_TIMES, checkSlotTime, isHalfHour, normalizeTime } from "./slot-time.js";
import { showsLimits } from "../billing/pro-ui.js";

export const MAX_SLOTS = 10;
export const DEFAULT_TIME = "20:00";

/** Chip ngày T2 → CN như lịch Việt Nam; value theo custom_days (0 = CN … 6 = T7). */
export const DAYS = [
  { value: 1, label: "T2" }, { value: 2, label: "T3" }, { value: 3, label: "T4" },
  { value: 4, label: "T5" }, { value: 5, label: "T6" }, { value: 6, label: "T7" },
  { value: 0, label: "CN" },
];

export const FREQUENCIES = [
  { key: "daily", label: "Mỗi ngày" },
  { key: "weekdays", label: "Thứ 2–6" },
  { key: "custom", label: "Tuỳ chọn" },
];

/** "20:00:00" → "20:00" (Postgres trả cả giây). */
export const shortTime = (t) => String(t ?? "").slice(0, 5);

function minutesOf(t) {
  const n = normalizeTime(shortTime(t));
  if (!n) return null;
  const [h, m] = n.split(":").map(Number);
  return h * 60 + m;
}

const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Mốc cho ô chọn giờ của một khung: mọi mốc chưa dùng ở khung khác; giờ lẻ cũ của chính khung đứng đầu. */
export function slotTimeOptions(current, others) {
  const used = new Set((others || []).map(shortTime));
  const list = HALF_HOUR_TIMES.filter((t) => !used.has(t));
  const c = current ? shortTime(current) : null;
  if (c && !isHalfHour(c)) list.unshift(c);
  return list;
}

/** Giờ cho khung mới: mốc trống đầu tiên sau khung muộn nhất (vòng qua nửa đêm); chưa có khung → fallback; hết mốc → null. */
export function suggestedNewTime(existing, fallback = DEFAULT_TIME) {
  const used = new Set((existing || []).map(shortTime));
  const mins = (existing || []).map(minutesOf).filter((m) => m !== null);
  if (mins.length === 0) return fallback;
  const base = Math.floor(Math.max(...mins) / 30) * 30;
  for (let k = 1; k <= 48; k++) {
    const c = hhmm((base + 30 * k) % 1440);
    if (!used.has(c)) return c;
  }
  return null;
}

const order = (d) => (d === 0 ? 7 : d);

/** Bật/tắt một ngày; luôn giữ ít nhất một ngày, sắp theo thứ tự hiển thị T2 → CN. */
export function toggleDay(day, current) {
  const set = new Set(current || []);
  if (set.has(day)) {
    if (set.size <= 1) return [...(current || [])];
    set.delete(day);
  } else {
    set.add(day);
  }
  return [...set].sort((a, b) => order(a) - order(b));
}

function daysLabel(p) {
  if (p.frequency === "daily") return "Mỗi ngày";
  if (p.frequency === "weekdays") return "Thứ 2–6";
  const on = new Set(p.custom_days || []);
  return DAYS.filter((d) => on.has(d.value)).map((d) => d.label).join(", ");
}

/** Tóm tắt dòng "Thông báo nhắc ôn" ở trang Cá nhân: "Đang tắt" | "Mỗi ngày · 20:00" | "Thứ 2–6 · 08:00, 20:00" | "… · 3 khung giờ". */
export function reminderSummary(prefs, slotTimes) {
  if (!prefs?.enabled) return "Đang tắt";
  const days = daysLabel(prefs);
  const times = (slotTimes || []).map(shortTime).sort();
  if (times.length === 0) return days;
  const t = times.length <= 2 ? times.join(", ") : `${times.length} khung giờ`;
  return `${days} · ${t}`;
}

/** Số khung được gửi: miễn phí theo server (thường 1) chỉ khi server đang chặn; còn lại tối đa 10. */
export function slotLimit(status) {
  const l = status?.limits?.push_slots?.limit;
  return showsLimits(status) && Number.isInteger(l) ? l : MAX_SLOTS;
}

/** Hết Pro còn nhiều khung: khung sớm nhất vẫn gửi, các khung sau bị khoá (giữ dữ liệu). */
export function isSlotLocked(slot, slots, limit) {
  const sorted = [...(slots || [])].sort((a, b) => shortTime(a.send_time).localeCompare(shortTime(b.send_time)));
  const i = sorted.findIndex((s) => s.id === slot.id);
  return Math.max(i, 0) >= limit;
}

export const canAddSlot = (count, limit) => count < Math.min(limit, MAX_SLOTS);
export const canDeleteSlot = (count) => count > 1;

/** Lỗi khi đặt giờ này (null = được). Chọn lại đúng giờ hiện tại của chính khung (kể cả giờ lẻ cũ) → được. */
export function slotConflict(time, others, current = null) {
  if (current && shortTime(current) === shortTime(time)) return null;
  const r = checkSlotTime(shortTime(time), (others || []).map(shortTime));
  return r.ok ? null : r.error;
}
