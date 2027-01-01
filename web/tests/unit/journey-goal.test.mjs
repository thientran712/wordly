import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  JOURNEY_GOALS, COMFORT_LEVELS, inferJourneyGoal, comfortFromSkill, goalChoice, skillToSave,
  goalGateNeeded, validateProfileUpdate,
} from "../../src/lib/profile/journey-goal.js";

// Spec §4.1 + §7.1. Bảng ca dùng chung với iOS (JourneyGoalTests.swift).
const cases = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));

test("4 mục tiêu + 3 mức trình độ khớp bảng chung", () => {
  assert.deepEqual(JOURNEY_GOALS, cases.journeyGoals);
  assert.deepEqual(COMFORT_LEVELS, cases.comfortLevels);
});

test("inferJourneyGoal theo bảng", () => {
  for (const c of cases.inferJourneyGoal) assert.equal(inferJourneyGoal(c.learningGoal), c.goal, JSON.stringify(c));
});

test("comfortFromSkill: mức gần nhất, lạ/null → null", () => {
  for (const c of cases.comfortFromSkill) assert.equal(comfortFromSkill(c.skill), c.comfort, JSON.stringify(c));
});

test("goalChoice: chọn sẵn + có đoán hay không", () => {
  for (const c of cases.goalChoice) {
    const r = goalChoice({ journey_goal: c.journeyGoal, learning_goal: c.learningGoal, skill_level: c.skill });
    assert.deepEqual(r, { picked: c.picked, guessed: c.guessed, comfort: c.comfort }, c.$comment);
  }
});

test("skillToSave: không ghi đè khi không đổi mức", () => {
  for (const c of cases.skillToSave) assert.equal(skillToSave(c.currentSkill, c.comfort), c.save, JSON.stringify(c));
});

test("goalGateNeeded: chỉ khi đã có hồ sơ mà journey_goal trống", () => {
  assert.equal(goalGateNeeded({ journey_goal: null }), true);
  assert.equal(goalGateNeeded({}), true);
  assert.equal(goalGateNeeded({ journey_goal: "work" }), false);
  assert.equal(goalGateNeeded(null), false, "chưa tải được hồ sơ → không chặn");
});

// PUT /api/profile — validate tách khỏi route để test được (CLAUDE.md §2).
test("validateProfileUpdate: giữ nguyên luật cũ", () => {
  assert.deepEqual(validateProfileUpdate({}), { error: "No fields to update" });
  assert.deepEqual(validateProfileUpdate({ foo: 1, id: "x" }), { error: "No fields to update" });
  assert.deepEqual(validateProfileUpdate({ skill_level: "Z1" }), { error: "Invalid skill level" });
  assert.deepEqual(validateProfileUpdate({ learning_goal: "x" }), { error: "Invalid goal" });
  assert.deepEqual(validateProfileUpdate({ name: "An", skill_level: "B1", learning_goal: "ielts", timezone: "Asia/Ho_Chi_Minh", is_pro: true }),
    { updates: { name: "An", skill_level: "B1", learning_goal: "ielts", timezone: "Asia/Ho_Chi_Minh" } });
});

test("validateProfileUpdate: journey_goal chỉ nhận 4 giá trị, kể cả null/rỗng bị từ chối", () => {
  for (const g of cases.journeyGoals) assert.deepEqual(validateProfileUpdate({ journey_goal: g }), { updates: { journey_goal: g } });
  for (const bad of ["", null, "WORK", "business", 1]) {
    assert.deepEqual(validateProfileUpdate({ journey_goal: bad }), { error: "Invalid journey goal" }, String(bad));
  }
});

test("validateProfileUpdate: app iOS cũ không gửi journey_goal → không đụng tới cột", () => {
  const r = validateProfileUpdate({ name: "An" });
  assert.equal("journey_goal" in r.updates, false);
});

test("goalGateNeeded theo bảng chung (lát F)", () => {
  for (const c of cases.goalGate) assert.equal(goalGateNeeded(c.profile), c.needed, c.$comment);
});
