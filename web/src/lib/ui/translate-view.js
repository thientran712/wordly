// Logic thuần của màn Dịch Cozy (plan Phase 2 lát B). iOS: TranslateLogic (TranslateCozy).
import { showsLimits, remainingOf } from "../billing/pro-ui.js";
import { vnDayKey } from "./vn-day.js";

/** Thẻ mục tiêu ngày: "Lưu 3 từ mới hôm nay". */
export const DAILY_GOAL_TARGET = 3;

export function dailyGoalProgress(savedToday) {
  const n = Number.isFinite(savedToday) ? Math.max(0, Math.floor(savedToday)) : 0;
  const done = Math.min(n, DAILY_GOAL_TARGET);
  return { done, target: DAILY_GOAL_TARGET, complete: done >= DAILY_GOAL_TARGET };
}

const CEFR = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);

/** `words.level` → nhãn CEFR; giá trị lạ → null (không hiện nhãn). */
export function cefrFromLevel(level) {
  if (typeof level !== "string") return null;
  const v = level.trim().toUpperCase();
  return CEFR.has(v) ? v : null;
}

/** Ngưỡng hiện dòng "còn n lượt" (ProCounterLine). */
export const LOW_LEFT = 2;

/** Trạng thái một công cụ (Ảnh/Nói/Từ điển…): open | low (còn ≤ 2) | locked (hết lượt). */
export function toolState(status, key) {
  if (!showsLimits(status)) return { state: "open", left: null };
  const left = remainingOf(status, key);
  if (left == null) return { state: "open", left: null };
  if (left === 0) return { state: "locked", left: 0 };
  return { state: left <= LOW_LEFT ? "low" : "open", left };
}

/** Số mục lịch sử đã Lưu trong hôm nay (giờ VN) — dùng cho thẻ mục tiêu ngày. */
export function savedTodayCount(entries, now = new Date()) {
  const today = vnDayKey(now);
  return (entries || []).filter((e) => e?.is_saved && e.saved_at && vnDayKey(e.saved_at) === today).length;
}

/** Chip "Vừa tra": mới nhất trước, bỏ trùng theo (chiều dịch, chữ thường đã trim). */
export function recentLookups(entries, limit = 5) {
  const seen = new Set();
  const out = [];
  for (const e of entries || []) {
    const text = (e?.source_text || "").trim();
    if (!text) continue;
    const key = `${e.direction}|${text.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ text, direction: e.direction, translated: e.translated_text || "" });
    if (out.length === limit) break;
  }
  return out;
}
