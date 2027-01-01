import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  VOCAB_CHIPS, NOTEBOOK_TABS, notebookView, vocabFilter, dueCount, vocabGroups, nextReviewLabel, quickQuizEnabled,
} from "../../src/lib/learning/notebook.js";
import { remindedWithin7Days } from "../../src/lib/learning/reminded.js";

// Plan Phase 2 lát C — Sổ từ. Bảng ca dùng chung với iOS (NotebookTests.swift).
const all = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));
const c = all.notebook;
const now = new Date(c.now);
const ids = (list) => list.map((w) => w.id);

test("chip lọc Sổ từ: đúng thứ tự và nhãn", () => {
  assert.deepEqual(VOCAB_CHIPS, c.chips);
});

test("vocabFilter: chip + tìm (không dấu, không hoa thường) giữ thứ tự vào", () => {
  for (const f of c.filter) {
    const got = vocabFilter(c.words, f.chip, now, { query: f.query, pinnedIds: c.pinnedIds });
    assert.deepEqual(ids(got), f.ids, JSON.stringify(f));
  }
  assert.deepEqual(vocabFilter(null, "all", now), []);
});

test("đếm từ đến hạn cho chip 'Đến hạn · n'", () => {
  assert.equal(dueCount(c.words, now), c.dueCount);
  assert.equal(dueCount(undefined, now), 0);
});

test("vocabGroups: Sắp được nhắn để ôn / Đã nhớ chắc, bỏ nhóm trống", () => {
  const got = vocabGroups(c.words, now).map((g) => ({ key: g.key, title: g.title, ids: ids(g.words) }));
  assert.deepEqual(got, c.groups);
  const only = c.words.filter((w) => c.groupsOnlyMastered.ids.includes(w.id));
  const got2 = vocabGroups(only, now).map((g) => ({ key: g.key, title: g.title, ids: ids(g.words) }));
  assert.deepEqual(got2, c.groupsOnlyMastered.groups);
  assert.deepEqual(vocabGroups([], now), []);
});

test("nextReviewLabel: 'hôm nay' khi đến hạn, 'sau n ngày' theo ngày VN", () => {
  for (const n of c.nextReview) {
    const got = nextReviewLabel(n.due_at, now);
    assert.deepEqual(got, n.label == null ? null : { label: n.label, tone: n.tone }, JSON.stringify(n));
  }
});

test("remindedWithin7Days: từ đã nhắc (push/widget) trong 7 ngày VN, bỏ trùng, mới nhất trước", () => {
  assert.deepEqual(remindedWithin7Days(c.reminded.items, now), c.reminded.words);
  assert.deepEqual(remindedWithin7Days(null, now), []);
});

test("nút Ôn nhanh bật khi có ≥ 4 từ", () => {
  for (const q of c.quickQuiz) assert.equal(quickQuizEnabled(q.count), q.enabled, String(q.count));
});

test("Sổ từ 3 đoạn + link cũ (?tab=saved|reminded|new|journal) mở đúng chỗ", () => {
  assert.deepEqual(NOTEBOOK_TABS, c.tabs);
  for (const v of c.view) assert.deepEqual(notebookView(v.tab, v.chip), v.view, JSON.stringify(v));
});
