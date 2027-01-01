import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DAILY_GOAL_TARGET, dailyGoalProgress, cefrFromLevel, toolState, savedTodayCount, recentLookups,
} from "../../src/lib/ui/translate-view.js";

// Plan Phase 2 lát B. Bảng ca dùng chung với iOS (TranslateCozyTests.swift).
const cases = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));

test("mục tiêu ngày: lưu 3 từ mới, thanh tiến độ không vượt mục tiêu", () => {
  assert.equal(DAILY_GOAL_TARGET, cases.dailyGoalTarget);
  for (const c of cases.dailyGoalProgress) {
    const got = dailyGoalProgress(c.savedToday);
    assert.deepEqual(got, { done: c.done, target: cases.dailyGoalTarget, complete: c.complete }, `savedToday=${c.savedToday}`);
  }
});

test("CEFR chỉ nhận A1–C2, còn lại không hiện nhãn", () => {
  for (const c of cases.cefrFromLevel) assert.equal(cefrFromLevel(c.level), c.cefr, `level=${JSON.stringify(c.level)}`);
});

test("công cụ: mở / sắp hết (≤ 2) / khoá — chỉ khi server đang chặn và chưa Pro", () => {
  for (const c of cases.toolState) {
    const status = { enforced: c.enforced, pro: c.pro, limits: { image: { used: c.used, limit: c.limit } } };
    assert.deepEqual(toolState(status, "image"), { state: c.state, left: c.left }, JSON.stringify(c));
  }
  assert.deepEqual(toolState(null, "image"), { state: "open", left: null });
});

test("đếm từ đã lưu hôm nay theo giờ VN (thẻ mục tiêu ngày)", () => {
  const c = cases.savedTodayCount;
  assert.equal(savedTodayCount(c.entries, new Date(c.now)), c.count);
  assert.equal(savedTodayCount(null, new Date(c.now)), 0);
});

test("chip Vừa tra: bỏ trùng (không phân biệt hoa/thường, khoảng trắng) theo chiều dịch, tối đa 5", () => {
  const c = cases.recentLookups;
  assert.deepEqual(recentLookups(c.entries, c.limit), c.result);
  assert.deepEqual(recentLookups(undefined), []);
});
