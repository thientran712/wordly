import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { proCardState } from "../../src/lib/billing/pro-card.js";

// Spec §5.4 trạng thái thẻ Pro. Bảng ca dùng chung với iOS (ProCardStateTests.swift).
const { proCard } = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));

test("proCardState theo bảng chung", () => {
  const now = new Date(proCard.now);
  for (const c of proCard.cases) assert.deepEqual(proCardState(c.status, now), c.out, c.$comment);
});
