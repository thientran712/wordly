// Sổ từ → "Từ của tôi" (UI Cozy Phase 2 lát C, spec §4.4 ⑨) — logic thuần.
// Bảng ca dùng chung với iOS: design/phase2-cases.json > notebook (NotebookLogic.swift).
// Ngày tính theo giờ Việt Nam; lịch ôn dùng due_at/state/review_count của translate_history
// (thang EMAIL_INTERVALS, không đổi).
import { vnDayKey } from "../ui/vn-day.js";

export const VOCAB_CHIPS = [
  { key: "all", label: "Tất cả" },
  { key: "due", label: "Đến hạn" },
  { key: "recent", label: "Mới lưu" },
  { key: "reminded", label: "Đã nhắc 7 ngày" },
  { key: "pinned", label: "Đã ghim" },
];

export const NOTEBOOK_TABS = [
  { key: "mine", label: "Từ của tôi" },
  { key: "bank", label: "Kho từ" },
  { key: "phrases", label: "Câu hay" },
];

// ?tab= cũ của /vocabulary (Đã lưu / Đã nhắc / Từ mới) và /review?tab=journal → đoạn mới.
const LEGACY_TABS = {
  saved: { tab: "mine", chip: "all" },
  reminded: { tab: "mine", chip: "reminded" },
  new: { tab: "bank", chip: "all" },
  journal: { tab: "phrases", chip: "all" },
};

/** (?tab, ?chip) → { tab, chip }; chip chỉ có nghĩa ở "Từ của tôi". */
export function notebookView(tab, chip) {
  if (LEGACY_TABS[tab]) return { ...LEGACY_TABS[tab] };
  const t = NOTEBOOK_TABS.some((x) => x.key === tab) ? tab : "mine";
  const c = t === "mine" && VOCAB_CHIPS.some((x) => x.key === chip) ? chip : "all";
  return { tab: t, chip: c };
}

export const RECENT_DAYS = 7;
export const MASTERED_REVIEWS = 4;
export const QUICK_QUIZ_MIN = 4;

const DAY_MS = 86_400_000;
const dayNumber = (key) => Date.parse(`${key}T00:00:00Z`) / DAY_MS;
const validDay = (v) => (v == null ? "" : vnDayKey(v));

/** Tìm không dấu: "Cầu" ~ "cau", "đ" ~ "d". */
export function foldText(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/** Đến hạn: chưa có lịch (từ mới lưu) hoặc due_at rơi vào hôm nay / trước đó (giờ VN). */
export function isDueWord(word, now = new Date()) {
  if (word?.due_at == null) return true;
  const day = validDay(word.due_at);
  return Boolean(day) && day <= vnDayKey(now);
}

export const isMastered = (word) =>
  (word?.review_count ?? 0) >= MASTERED_REVIEWS && word?.state !== "relearning";

function isRecent(word, now) {
  const day = validDay(word?.saved_at);
  if (!day) return false;
  return dayNumber(vnDayKey(now)) - dayNumber(day) < RECENT_DAYS;
}

/**
 * Lọc "Từ của tôi" theo chip + ô tìm. Chip "reminded" (Đã nhắc 7 ngày) là danh sách riêng theo
 * ngày (gồm cả từ kho) → ở đây coi như "Tất cả"; chip lạ cũng vậy.
 */
export function vocabFilter(words, chip, now = new Date(), { query = "", pinnedIds = [] } = {}) {
  let list = Array.isArray(words) ? words : [];
  if (chip === "due") list = list.filter((w) => isDueWord(w, now));
  else if (chip === "recent") list = list.filter((w) => isRecent(w, now));
  else if (chip === "pinned") {
    const pinned = new Set(pinnedIds || []);
    list = list.filter((w) => pinned.has(w.id));
  }
  const q = foldText(query);
  if (!q) return list;
  return list.filter((w) => foldText(w.source_text).includes(q) || foldText(w.translated_text).includes(q));
}

export const dueCount = (words, now = new Date()) =>
  (Array.isArray(words) ? words : []).filter((w) => isDueWord(w, now)).length;

const dueSortKey = (w) => {
  if (w?.due_at == null) return -Infinity;
  const ms = Date.parse(w.due_at);
  return Number.isFinite(ms) ? ms : -Infinity;
};

/** Nhóm "Sắp được nhắn để ôn" / "Đã nhớ chắc"; trong nhóm: lịch ôn gần nhất trước; bỏ nhóm trống. */
export function vocabGroups(words) {
  const list = Array.isArray(words) ? words : [];
  const byDue = (arr) =>
    arr.map((w, i) => ({ w, i })).sort((a, b) => dueSortKey(a.w) - dueSortKey(b.w) || a.i - b.i).map((x) => x.w);
  return [
    { key: "upcoming", title: "Sắp được nhắn để ôn", words: byDue(list.filter((w) => !isMastered(w))) },
    { key: "mastered", title: "Đã nhớ chắc", words: byDue(list.filter(isMastered)) },
  ].filter((g) => g.words.length > 0);
}

/** Nhãn lần ôn tới: { label: "hôm nay", tone: "due" } | { label: "sau n ngày", tone: "later" }; ngày hỏng → null. */
export function nextReviewLabel(dueAt, now = new Date()) {
  if (dueAt == null) return { label: "hôm nay", tone: "due" };
  const day = validDay(dueAt);
  if (!day) return null;
  const n = dayNumber(day) - dayNumber(vnDayKey(now));
  return n <= 0 ? { label: "hôm nay", tone: "due" } : { label: `sau ${n} ngày`, tone: "later" };
}

export const quickQuizEnabled = (count) => Number.isFinite(count) && count >= QUICK_QUIZ_MIN;
