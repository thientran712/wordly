// Logic thuần màn "Nguồn từ" trên web — bản JS của WordSourceSettings
// (Shared/Widget/WordSource.swift). Luật dựng pool vẫn ở pool.js; file này chỉ
// lo sửa cài đặt + câu tóm tắt. Mọi hàm trả object mới (dùng thẳng làm state React).
import { MAX_PINNED } from "./pool.js";

export const bankLocked = (s) => !s.include_saved;

/** Tắt "Từ đã lưu" thì từ kho là nguồn duy nhất → bật và khoá. */
export function setIncludeSaved(s, on) {
  return { ...s, include_saved: on, include_bank: on ? s.include_bank : true };
}

export function setIncludeBank(s, on) {
  return { ...s, include_bank: bankLocked(s) ? true : on };
}

/** → { settings, result: "pinned" | "unpinned" | "limit" } */
export function togglePin(s, id) {
  const ids = s.pinned_ids || [];
  if (ids.includes(id)) return { settings: { ...s, pinned_ids: ids.filter((x) => x !== id) }, result: "unpinned" };
  if (ids.length >= MAX_PINNED) return { settings: s, result: "limit" };
  return { settings: { ...s, pinned_ids: [...ids, id] }, result: "pinned" };
}

/** Số ghim còn hợp lệ (còn trong danh sách đã lưu). */
export function validPinCount(s, savedIds) {
  return new Set((s.pinned_ids || []).filter((id) => savedIds.has(id))).size;
}

/** Tóm tắt dòng "Nguồn từ" ở trang Cá nhân — không hiện số lượng từ (như iOS). */
export function wordSourceSummary(s, savedIds) {
  const hasPins = validPinCount(s, savedIds) > 0;
  if (s.pinned_only && hasPins) return "Chỉ từ ghim";
  let base;
  if (s.include_saved && s.include_bank) base = "Đã lưu + từ mới";
  else if (s.include_saved) base = "Từ đã lưu";
  else base = "Từ mới trong kho";
  return hasPins && !s.pinned_only ? `${base} · có từ ghim` : base;
}

/**
 * Dòng GET /api/translate-history?saved=1 → từ ghim được: chỉ EN→VI (push và
 * widget chỉ lấy chiều này), bỏ trùng chữ, giữ dòng mới nhất (API đã sắp mới trước).
 */
export function pinnableWords(history) {
  const seen = new Set();
  const out = [];
  for (const r of history || []) {
    if (r.direction !== "EN→VI") continue;
    const key = String(r.source_text || "").trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ id: r.id, word: r.source_text, meaning: r.translated_text || "" });
  }
  return out;
}

/** Tìm theo từ hoặc nghĩa; từ đã ghim lên đầu. */
export function filterPinnable(words, query, pinnedIds) {
  const q = String(query || "").trim().toLowerCase();
  const list = q ? words.filter((w) => w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q)) : words;
  const pinned = new Set(pinnedIds || []);
  return [...list.filter((w) => pinned.has(w.id)), ...list.filter((w) => !pinned.has(w.id))];
}

/** Nhãn nút ghim trong popup chi tiết từ (như iOS "Ghim" / "Đã ghim"). */
export function pinLabel(s, id) {
  return (s?.pinned_ids || []).includes(id) ? "Đã ghim" : "Ghim";
}
