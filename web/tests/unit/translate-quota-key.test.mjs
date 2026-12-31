import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createQuotaKeySession } from "../../src/lib/translate/quota-key.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("quota key giữ nguyên trong một lần soạn, đổi sau reset", () => {
  const s = createQuotaKeySession();
  const a = s.current();
  assert.match(a, UUID);
  assert.equal(s.current(), a);
  s.reset();
  const b = s.current();
  assert.match(b, UUID);
  assert.notEqual(b, a);
});

test("màn Dịch gửi quota_key và đổi key khi xoá / đổi chiều", () => {
  // Logic màn Dịch nằm ở useTranslate.js (dùng chung giao diện cũ + UI Cozy, plan Phase 2 lát B)
  const src = readFileSync(new URL("../../src/components/home/useTranslate.js", import.meta.url), "utf8");
  assert.match(src, /quota_key:\s*quotaKeyRef\.current\.current\(\)/);
  const clearFn = src.slice(src.indexOf("const clear = () =>"), src.indexOf("const clear = () =>") + 400);
  assert.match(clearFn, /quotaKeyRef\.current\.reset\(\)/);
  const swapIdx = src.indexOf("if (translated) { setInput(translated)");
  assert.match(src.slice(swapIdx - 300, swapIdx + 200), /quotaKeyRef\.current\.reset\(\)/);
});
