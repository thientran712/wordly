import test from "node:test";
import assert from "node:assert/strict";
import {
  setIncludeSaved, setIncludeBank, bankLocked, togglePin, validPinCount, wordSourceSummary,
  pinnableWords, filterPinnable,
} from "../../src/lib/word-source/ui.js";
import { DEFAULT_WORD_SOURCE } from "../../src/lib/word-source/pool.js";

// Bản web của WordSourceSettings (Shared/Widget/WordSource.swift) — cùng luật.
const S = (o = {}) => ({ ...DEFAULT_WORD_SOURCE, pinned_ids: [], ...o });

test("tắt Từ đã lưu → kho bật và bị khoá", () => {
  const s = setIncludeSaved(S({ include_bank: false }), false);
  assert.equal(s.include_saved, false);
  assert.equal(s.include_bank, true);
  assert.equal(bankLocked(s), true);
  assert.equal(setIncludeBank(s, false).include_bank, true, "đang khoá thì không tắt được kho");
});

test("bật lại Từ đã lưu giữ nguyên kho; tắt kho khi chưa khoá được", () => {
  const s = setIncludeSaved(S({ include_saved: false }), true);
  assert.equal(s.include_saved, true);
  assert.equal(bankLocked(s), false);
  assert.equal(setIncludeBank(s, false).include_bank, false);
});

test("setter không sửa object cũ", () => {
  const s = S();
  setIncludeSaved(s, false);
  assert.equal(s.include_saved, true);
});

test("togglePin: ghim / bỏ ghim / tối đa 30", () => {
  let r = togglePin(S(), "a");
  assert.equal(r.result, "pinned");
  assert.deepEqual(r.settings.pinned_ids, ["a"]);
  r = togglePin(r.settings, "a");
  assert.equal(r.result, "unpinned");
  assert.deepEqual(r.settings.pinned_ids, []);
  const full = S({ pinned_ids: Array.from({ length: 30 }, (_, i) => `id${i}`) });
  r = togglePin(full, "x");
  assert.equal(r.result, "limit");
  assert.equal(r.settings.pinned_ids.length, 30);
  assert.equal(togglePin(full, "id3").result, "unpinned", "đủ 30 vẫn bỏ ghim được");
});

test("validPinCount: chỉ đếm ghim còn trong danh sách đã lưu", () => {
  assert.equal(validPinCount(S({ pinned_ids: ["a", "b", "gone"] }), new Set(["a", "b", "c"])), 2);
});

test("wordSourceSummary: như iOS, không hiện số từ", () => {
  const saved = new Set(["a"]);
  assert.equal(wordSourceSummary(S(), saved), "Đã lưu + từ mới");
  assert.equal(wordSourceSummary(S({ include_bank: false }), saved), "Từ đã lưu");
  assert.equal(wordSourceSummary(S({ include_saved: false }), saved), "Từ mới trong kho");
  assert.equal(wordSourceSummary(S({ pinned_ids: ["a"] }), saved), "Đã lưu + từ mới · có từ ghim");
  assert.equal(wordSourceSummary(S({ pinned_ids: ["a"], pinned_only: true }), saved), "Chỉ từ ghim");
  assert.equal(wordSourceSummary(S({ pinned_ids: ["gone"], pinned_only: true }), saved), "Đã lưu + từ mới",
    "chỉ ghim nhưng không còn ghim hợp lệ → nguồn ở trên");
});

test("pinnableWords: chỉ EN→VI (push/widget chỉ dùng chiều này), bỏ trùng chữ, giữ bản mới nhất", () => {
  const history = [
    { id: "1", source_text: "Apple", translated_text: "táo", direction: "EN→VI" },
    { id: "2", source_text: "xin chào", translated_text: "hello", direction: "VI→EN" },
    { id: "3", source_text: "apple ", translated_text: "quả táo", direction: "EN→VI" },
    { id: "4", source_text: "run", translated_text: "chạy", direction: "EN→VI" },
  ];
  assert.deepEqual(pinnableWords(history), [
    { id: "1", word: "Apple", meaning: "táo" },
    { id: "4", word: "run", meaning: "chạy" },
  ]);
  assert.deepEqual(pinnableWords(null), []);
});

test("filterPinnable: tìm theo từ hoặc nghĩa, từ ghim lên đầu", () => {
  const words = [
    { id: "1", word: "apple", meaning: "táo" },
    { id: "2", word: "run", meaning: "chạy" },
    { id: "3", word: "pineapple", meaning: "dứa" },
  ];
  assert.deepEqual(filterPinnable(words, "", ["3"]).map((w) => w.id), ["3", "1", "2"]);
  assert.deepEqual(filterPinnable(words, " APPLE ", []).map((w) => w.id), ["1", "3"]);
  assert.deepEqual(filterPinnable(words, "chạy", []).map((w) => w.id), ["2"]);
});
