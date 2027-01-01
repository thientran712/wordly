import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JOURNEY_GOAL_LABELS, idCard, goalSummary } from "../../src/lib/profile/me.js";

// Spec §4.5 màn Tôi. Bảng ca dùng chung với iOS (MeLogicTests.swift).
const { me } = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));

test("nhãn 4 mục tiêu khớp bảng chung", () => {
  assert.deepEqual(JOURNEY_GOAL_LABELS, me.goalLabels);
});

test("idCard theo bảng", () => {
  for (const c of me.idCard) assert.deepEqual(idCard(c.profile, c.email), c.out, c.$comment);
});

test("goalSummary theo bảng", () => {
  for (const c of me.goalSummary) assert.equal(goalSummary(c.profile), c.out, JSON.stringify(c));
});
