import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onboardingScreen, webGateStep } from "../../src/lib/ui/onboarding.js";

// Spec §4.1: thứ tự màn sau đăng nhập. Bảng chung với iOS (OnboardingTests.swift).
const cases = JSON.parse(readFileSync(new URL("../../../design/phase2-cases.json", import.meta.url), "utf8"));

test("onboardingScreen: thứ tự màn theo bảng chung", () => {
  for (const c of cases.onboarding.cases) assert.equal(onboardingScreen(c.state), c.screen, c.$comment);
});

test("webGateStep: cổng Điều khoản / mục tiêu trên web", () => {
  for (const c of cases.webGate.cases) assert.equal(webGateStep(c.response, c.path), c.step, c.$comment);
});
