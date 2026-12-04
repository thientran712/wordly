// Logic thuần trang Từ vựng (/vocabulary) — bản web của VocabularyHubView,
// TopicVocabularyView, VocabCatalog, BankWordLogic (iOS). Tách khỏi component
// để test bằng node --test.
import { EXAM_GOALS } from "./exam-goals.js";
import { TOPICS } from "../ai/topic-classifier.js";
import { showsLimits } from "../billing/pro-ui.js";

/** Mục con của trang Từ vựng — cùng thứ tự HubPicker iOS; ?tab= lạ → Đã lưu. */
export const VOCAB_TABS = [
  { key: "reminded", label: "Đã nhắc" },
  { key: "saved", label: "Đã lưu" },
  { key: "new", label: "Từ mới" },
];
export const VOCAB_DEFAULT_TAB = "saved";

/** Khoá so trùng từ — khớp WordMix.normalize iOS: "Apple." và " apple" là một. */
export function normalizeVocabWord(word) {
  if (typeof word !== "string") return "";
  return word.toLowerCase().trim().split(/\s+/).join(" ").replace(/[.,!?;:]+$/, "");
}

/** Từ đã lưu, mỗi từ một dòng (lưu nhiều lần chỉ hiện bản mới nhất — API trả mới nhất trước). */
export function dedupeSaved(history) {
  const seen = new Set();
  return (history || []).filter((r) => {
    if (r?.is_saved !== true) return false;
    const key = normalizeVocabWord(r.source_text);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const QUIZ_MAX = 10;
export const quizCount = (n) => Math.min(n, QUIZ_MAX);

/** Thanh "Đã lưu x/30 từ": null khi không hiện (không chặn / Pro / không giới hạn). Từ 80% → warn. */
export function savedQuota(status) {
  if (!showsLimits(status)) return null;
  const c = status?.limits?.saved_words;
  if (!c || c.limit == null || c.limit <= 0) return null;
  const used = c.used || 0;
  const progress = Math.min(1, used / c.limit);
  return { used, limit: c.limit, progress, warn: progress >= 0.8, label: `Đã lưu ${used}/${c.limit} từ` };
}

const SINGLE_WORD = /^\s*[a-zA-Z'-]+\s*$/;

/** Popup chi tiết tra từ điển AI chỉ cho từ đơn tiếng Anh (như SavedWordDetailSheet iOS). */
export const canLookUpEntry = (entry) => entry?.direction === "EN→VI" && SINGLE_WORD.test(entry?.source_text || "");

export const speakLangOf = (entry) => (entry?.direction === "EN→VI" ? "en-US" : "vi-VN");

/** Nghĩa Việt ngắn để lưu từ trong kho: def_vi của nghĩa đầu tiên; không có → null (không cho lưu). */
export function shortMeaningVi(detail) {
  const v = (detail?.meanings?.[0]?.defs?.[0]?.def_vi || "").trim();
  return v || null;
}

export const activeFilterCount = ({ exam, topic, level } = {}) => [exam, topic, level].filter(Boolean).length;
export const filterButtonLabel = (n) => (n > 0 ? `Lọc (${n})` : "Lọc");
export const filterApplyLabel = (total) =>
  total == null ? "Xem kết quả" : `Xem ${String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} từ`;

export function filterSummary({ exam, topic, level } = {}) {
  const parts = [
    EXAM_GOALS.find((g) => g.key === exam)?.label,
    TOPICS.find((t) => t.key === topic)?.label,
    level,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Tất cả từ";
}
