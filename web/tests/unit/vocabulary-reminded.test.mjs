import test from "node:test";
import assert from "node:assert/strict";
import {
  REMINDED_DAYS,
  vnDayKey,
  dayTitle,
  sourcesLabel,
  groupReminded,
  shouldLoadMoreReminded,
  formatTimeVn,
} from "../../src/lib/learning/reminded.js";

// 3/12/2026 là thứ Năm. 10:00 giờ VN = 03:00 UTC.
const NOW = new Date("2026-12-03T03:00:00Z");

const item = (over) => ({
  id: over.id,
  source: "push",
  entry_type: "translate_history",
  entry_id: `e-${over.id}`,
  shown_at: "2026-12-03T02:00:00Z",
  word: "apple",
  meaning: "quả táo",
  ...over,
});

test("vnDayKey: ngày theo giờ Việt Nam (UTC+7), không theo UTC", () => {
  // 18:30 UTC ngày 2 = 01:30 sáng ngày 3 ở VN
  assert.equal(vnDayKey("2026-12-02T18:30:00Z"), "2026-12-03");
  assert.equal(vnDayKey("2026-12-02T16:59:00Z"), "2026-12-02");
  assert.equal(vnDayKey(NOW), "2026-12-03");
});

test("dayTitle: Hôm nay / Hôm qua / Thứ, dd/MM", () => {
  assert.equal(dayTitle("2026-12-03", NOW), "Hôm nay");
  assert.equal(dayTitle("2026-12-02", NOW), "Hôm qua");
  assert.equal(dayTitle("2026-11-30", NOW), "Thứ Hai, 30/11");
  assert.equal(dayTitle("2026-11-29", NOW), "Chủ nhật, 29/11");
  assert.equal(dayTitle("2026-11-28", NOW), "Thứ Bảy, 28/11");
});

test("sourcesLabel: tên kênh ghép bằng ' · '", () => {
  assert.equal(sourcesLabel(["push", "widget"]), "Thông báo · Widget");
  assert.equal(sourcesLabel(["widget"]), "Widget");
});

test("groupReminded: một hàng mỗi từ mỗi ngày, gộp kênh theo thứ tự Thông báo → Widget", () => {
  const sections = groupReminded([
    item({ id: "1", source: "widget", shown_at: "2026-12-03T02:30:00Z", word: "Apple" }),
    item({ id: "2", source: "push", shown_at: "2026-12-03T01:00:00Z", word: "apple " }),
    item({ id: "3", source: "push", shown_at: "2026-12-03T00:30:00Z", word: "pear", meaning: "quả lê" }),
  ], NOW);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].title, "Hôm nay");
  assert.equal(sections[0].rows.length, 2);
  const [apple, pear] = sections[0].rows;
  assert.equal(apple.word, "Apple"); // lần nhắc mới nhất
  assert.deepEqual(apple.sources, ["push", "widget"]);
  assert.equal(apple.timesShown, 2);
  assert.equal(apple.latest, "2026-12-03T02:30:00Z");
  assert.equal(pear.meaning, "quả lê");
});

test("groupReminded: ngày mới nhất trước, cùng từ ở hai ngày là hai hàng", () => {
  const sections = groupReminded([
    item({ id: "1", shown_at: "2026-12-03T02:00:00Z" }),
    item({ id: "2", shown_at: "2026-12-01T02:00:00Z" }),
    item({ id: "3", shown_at: "2026-12-02T20:00:00Z" }), // 03:00 ngày 3 ở VN → Hôm nay
  ], NOW);
  assert.deepEqual(sections.map((s) => s.title), ["Hôm nay", "Thứ Ba, 01/12"]);
  assert.equal(sections[0].rows.length, 1);
  assert.equal(sections[0].rows[0].timesShown, 2);
});

test("groupReminded: chỉ 7 ngày gần nhất (tính cả hôm nay)", () => {
  assert.equal(REMINDED_DAYS, 7);
  const sections = groupReminded([
    item({ id: "1", shown_at: "2026-11-26T17:00:00Z" }), // 00:00 ngày 27/11 VN → ngày thứ 7, giữ
    item({ id: "2", shown_at: "2026-11-26T16:59:00Z" }), // 23:59 ngày 26/11 VN → bỏ
  ], NOW);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].rows[0].id, "1");
});

test("groupReminded: bỏ câu nhật ký, kênh email cũ và ngày giờ hỏng", () => {
  const sections = groupReminded([
    item({ id: "1", entry_type: "journal_entries", word: "Hôm nay tôi học" }),
    item({ id: "2", source: "email" }),
    item({ id: "3", shown_at: "không phải ngày" }),
  ], NOW);
  assert.deepEqual(sections, []);
});

test("groupReminded: từ kho (bank) giữ bank_word_id, nghĩa trống thành chuỗi rỗng", () => {
  const [s] = groupReminded([
    item({ id: "1", entry_type: "bank", entry_id: undefined, bank_word_id: "b9", meaning: null }),
  ], NOW);
  assert.equal(s.rows[0].bankWordId, "b9");
  assert.equal(s.rows[0].entryId, null);
  assert.equal(s.rows[0].meaning, "");
});

test("shouldLoadMoreReminded: tải tiếp khi trang cuối còn trong 7 ngày, tối đa 4 trang", () => {
  const recent = [item({ id: "1", shown_at: "2026-11-28T02:00:00Z" })];
  const old = [item({ id: "1", shown_at: "2026-11-20T02:00:00Z" })];
  assert.equal(shouldLoadMoreReminded({ lastPage: recent, hasMore: true, pagesLoaded: 1, now: NOW }), true);
  assert.equal(shouldLoadMoreReminded({ lastPage: recent, hasMore: false, pagesLoaded: 1, now: NOW }), false);
  assert.equal(shouldLoadMoreReminded({ lastPage: recent, hasMore: true, pagesLoaded: 4, now: NOW }), false);
  assert.equal(shouldLoadMoreReminded({ lastPage: old, hasMore: true, pagesLoaded: 1, now: NOW }), false);
  assert.equal(shouldLoadMoreReminded({ lastPage: [], hasMore: true, pagesLoaded: 1, now: NOW }), false);
});

test("formatTimeVn: giờ:phút theo giờ Việt Nam", () => {
  assert.equal(formatTimeVn("2026-12-03T02:05:00Z"), "09:05");
});
