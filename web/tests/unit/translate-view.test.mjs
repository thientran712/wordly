import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DAILY_GOAL_TARGET, dailyGoalProgress, cefrFromLevel, toolState,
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
