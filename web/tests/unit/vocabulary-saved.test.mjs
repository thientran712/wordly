import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeVocabWord,
  dedupeSaved,
  quizCount,
  savedQuota,
  canLookUpEntry,
  speakLangOf,
  shortMeaningVi,
  activeFilterCount,
  filterButtonLabel,
  filterApplyLabel,
  filterSummary,
} from "../../src/lib/learning/vocabulary.js";

test("normalizeVocabWord: chữ thường, gộp khoảng trắng, bỏ dấu câu cuối", () => {
  assert.equal(normalizeVocabWord("  Hello   World!? "), "hello world");
  assert.equal(normalizeVocabWord("Apple."), "apple");
  assert.equal(normalizeVocabWord(null), "");
});

test("dedupeSaved: chỉ từ đã lưu, mỗi từ một dòng (giữ bản mới nhất = đầu danh sách)", () => {
  const rows = [
    { id: "1", source_text: "Apple", is_saved: true },
    { id: "2", source_text: "apple.", is_saved: true },
    { id: "3", source_text: "pear", is_saved: false },
    { id: "4", source_text: "Pear", is_saved: true },
  ];
  assert.deepEqual(dedupeSaved(rows).map((r) => r.id), ["1", "4"]);
  assert.deepEqual(dedupeSaved(null), []);
});

test("quizCount: quiz lấy tối đa 10 từ", () => {
  assert.equal(quizCount(3), 3);
  assert.equal(quizCount(25), 10);
});

test("savedQuota: chỉ hiện khi server đang chặn và chưa Pro", () => {
  const base = { limits: { saved_words: { used: 12, limit: 30 } } };
  assert.equal(savedQuota({ ...base, enforced: false, pro: false }), null);
  assert.equal(savedQuota({ ...base, enforced: true, pro: true }), null);
  assert.equal(savedQuota(null), null);
  assert.deepEqual(savedQuota({ ...base, enforced: true, pro: false }), {
    used: 12, limit: 30, progress: 0.4, warn: false, label: "Đã lưu 12/30 từ",
  });
});

test("savedQuota: từ 80% thì cảnh báo (cam + mời nâng cấp), không vượt 100%", () => {
  const q = (used) => savedQuota({ enforced: true, pro: false, limits: { saved_words: { used, limit: 30 } } });
  assert.equal(q(23).warn, false);
  assert.equal(q(24).warn, true);
  assert.equal(q(40).progress, 1);
  assert.equal(savedQuota({ enforced: true, pro: false, limits: { saved_words: { used: 3, limit: null } } }), null);
});

test("canLookUpEntry: chỉ từ đơn tiếng Anh, chiều EN→VI", () => {
  assert.equal(canLookUpEntry({ source_text: " run ", direction: "EN→VI" }), true);
  assert.equal(canLookUpEntry({ source_text: "well-known", direction: "EN→VI" }), true);
  assert.equal(canLookUpEntry({ source_text: "give up", direction: "EN→VI" }), false);
  assert.equal(canLookUpEntry({ source_text: "chạy", direction: "VI→EN" }), false);
});

test("speakLangOf: EN→VI đọc tiếng Anh, còn lại tiếng Việt", () => {
  assert.equal(speakLangOf({ direction: "EN→VI" }), "en-US");
  assert.equal(speakLangOf({ direction: "VI→EN" }), "vi-VN");
});

test("shortMeaningVi: def_vi của nghĩa đầu tiên, không có → null", () => {
  assert.equal(shortMeaningVi({ meanings: [{ defs: [{ def_vi: "  chạy " }] }] }), "chạy");
  assert.equal(shortMeaningVi({ meanings: [{ defs: [{ def_vi: "" }] }] }), null);
  assert.equal(shortMeaningVi(null), null);
});

test("bộ lọc Từ mới: đếm, nhãn nút, nhãn áp dụng, tóm tắt", () => {
  assert.equal(activeFilterCount({}), 0);
  assert.equal(activeFilterCount({ exam: "ielts", level: "B2" }), 2);
  assert.equal(filterButtonLabel(0), "Lọc");
  assert.equal(filterButtonLabel(2), "Lọc (2)");
  assert.equal(filterApplyLabel(1234), "Xem 1.234 từ");
  assert.equal(filterApplyLabel(null), "Xem kết quả");
  assert.equal(filterSummary({}), "Tất cả từ");
  assert.equal(filterSummary({ exam: "ielts", topic: "travel", level: "B2" }), "IELTS · Travel & Places · B2");
});

test("VOCAB_TABS: Đã nhắc / Đã lưu / Từ mới, mặc định Đã lưu", async () => {
  const { VOCAB_TABS, VOCAB_DEFAULT_TAB } = await import("../../src/lib/learning/vocabulary.js");
  assert.deepEqual(VOCAB_TABS?.map((t) => [t.key, t.label]), [["reminded", "Đã nhắc"], ["saved", "Đã lưu"], ["new", "Từ mới"]]);
  assert.equal(VOCAB_DEFAULT_TAB, "saved");
});
