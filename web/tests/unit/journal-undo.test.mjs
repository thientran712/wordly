import test from "node:test";
import assert from "node:assert/strict";
import { removeEntry, restoreEntry } from "../../src/lib/learning/journal-undo.js";

const E = [{ id: "a" }, { id: "b" }, { id: "c" }];

test("removeEntry: bỏ mục khỏi danh sách, nhớ vị trí để hoàn tác", () => {
  const { entries, removed } = removeEntry(E, "b");
  assert.deepEqual(entries.map((e) => e.id), ["a", "c"]);
  assert.deepEqual(removed, { entry: { id: "b" }, index: 1 });
  assert.equal(E.length, 3);
});

test("removeEntry: id không có → giữ nguyên, removed null", () => {
  const { entries, removed } = removeEntry(E, "zzz");
  assert.equal(entries, E);
  assert.equal(removed, null);
});

test("restoreEntry: đặt lại đúng chỗ cũ, không nhân đôi", () => {
  const { entries, removed } = removeEntry(E, "b");
  assert.deepEqual(restoreEntry(entries, removed).map((e) => e.id), ["a", "b", "c"]);
  assert.deepEqual(restoreEntry(E, removed).map((e) => e.id), ["a", "b", "c"]);
  assert.equal(restoreEntry(entries, null), entries);
});

test("restoreEntry: danh sách đã ngắn đi (vừa thêm/xoá khác) → kẹp vị trí vào cuối", () => {
  const removed = { entry: { id: "z" }, index: 10 };
  assert.deepEqual(restoreEntry([{ id: "a" }], removed).map((e) => e.id), ["a", "z"]);
});
