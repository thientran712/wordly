// Tab "Đã nhắc" (/vocabulary?tab=reminded) — logic thuần, bản web của
// RemindedLogic.swift. Gom /api/suggestion-log theo ngày GIỜ VIỆT NAM (server
// chạy UTC, trình duyệt có thể ở múi khác — người dùng là người Việt),
// 7 ngày gần nhất, mỗi từ một hàng mỗi ngày kèm các kênh đã nhắc.
import { normalizeVocabWord } from "./vocabulary.js";

export const REMINDED_DAYS = 7;
export const REMINDED_PAGE_SIZE = 50;
export const REMINDED_MAX_PAGES = 4;

const VN_OFFSET_MS = 7 * 3600 * 1000; // Việt Nam không có giờ mùa hè
const DAY_MS = 24 * 3600 * 1000;
// Email nhắc học đã bỏ (13/10/2026) — không hiện kênh này nữa
const SOURCES = ["push", "widget"];
const SOURCE_LABEL = { push: "Thông báo", widget: "Widget" };
const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

const toMs = (v) => (v instanceof Date ? v.getTime() : Date.parse(v));

/** "YYYY-MM-DD" theo giờ Việt Nam; ngày hỏng → null. */
export function vnDayKey(value) {
  const ms = toMs(value);
  return Number.isFinite(ms) ? new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 10) : null;
}

const shiftDay = (key, days) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Ngày đầu tiên còn tính (hôm nay lùi 6 ngày). */
const cutoffKey = (now) => shiftDay(vnDayKey(now), -(REMINDED_DAYS - 1));

export function dayTitle(key, now) {
  const today = vnDayKey(now);
  if (key === today) return "Hôm nay";
  if (key === shiftDay(today, -1)) return "Hôm qua";
  const [, m, d] = key.split("-");
  return `${WEEKDAYS[new Date(`${key}T00:00:00Z`).getUTCDay()]}, ${d}/${m}`;
}

export const sourcesLabel = (sources) => sources.map((s) => SOURCE_LABEL[s] || s).join(" · ");

/** "HH:mm" giờ Việt Nam. */
export function formatTimeVn(iso) {
  const ms = toMs(iso);
  return Number.isFinite(ms) ? new Date(ms + VN_OFFSET_MS).toISOString().slice(11, 16) : "";
}

/**
 * [{ key, title, rows: [{ id, word, meaning, sources, timesShown, latest, entryId, bankWordId }] }]
 * Ngày mới nhất trước; trong ngày, từ được nhắc gần nhất trước.
 */
export function groupReminded(items, now = new Date()) {
  const from = cutoffKey(now);
  const byDay = new Map();
  for (const item of items || []) {
    if (item?.entry_type === "journal_entries" || !SOURCES.includes(item?.source)) continue;
    const key = vnDayKey(item.shown_at);
    if (!key || key < from) continue;
    if (!byDay.has(key)) byDay.set(key, new Map());
    const rows = byDay.get(key);
    const wordKey = normalizeVocabWord(item.word);
    const at = toMs(item.shown_at);
    const r = rows.get(wordKey);
    if (!r) {
      rows.set(wordKey, { first: item, at, sources: new Set([item.source]), count: 1 });
    } else {
      r.sources.add(item.source);
      r.count += 1;
      if (at > r.at) { r.at = at; r.first = item; }
    }
  }
  return [...byDay.keys()].sort().reverse().map((key) => ({
    key,
    title: dayTitle(key, now),
    rows: [...byDay.get(key).values()]
      .sort((a, b) => b.at - a.at)
      .map((r) => ({
        id: r.first.id,
        word: r.first.word,
        meaning: r.first.meaning || "",
        sources: SOURCES.filter((s) => r.sources.has(s)),
        timesShown: r.count,
        latest: r.first.shown_at,
        entryId: r.first.entry_id ?? null,
        bankWordId: r.first.bank_word_id ?? null,
      })),
  }));
}

/** Trang cuối vẫn còn trong 7 ngày và còn trang → tải tiếp (tối đa 4 trang). */
export function shouldLoadMoreReminded({ lastPage, hasMore, pagesLoaded, now = new Date() }) {
  if (!hasMore || pagesLoaded >= REMINDED_MAX_PAGES || !lastPage?.length) return false;
  const key = vnDayKey(lastPage[lastPage.length - 1].shown_at);
  return Boolean(key) && key >= cutoffKey(now);
}

/**
 * Từ đã nhắc (thông báo, widget) trong 7 ngày giờ VN — mỗi từ một lần, lần nhắc gần nhất trước.
 * Dùng cho chip "Đã nhắc 7 ngày" của Sổ từ (bảng ca phase2-cases.json > notebook.reminded).
 */
export function remindedWithin7Days(items, now = new Date()) {
  const seen = new Set();
  const out = [];
  for (const section of groupReminded(items, now)) {
    for (const row of section.rows) {
      const key = normalizeVocabWord(row.word);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(row.word);
    }
  }
  return out;
}
