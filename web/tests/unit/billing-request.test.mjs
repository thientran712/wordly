import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../src/lib/billing/request.js", import.meta.url), "utf8");

test("billingForRequest đổi header x-wordly-client thành build qua effectiveBuild", () => {
  assert.match(src, /import\s*\{[^}]*effectiveBuild[^}]*\}\s*from\s*"\.\/plan\.js"/);
  assert.match(src, /effectiveBuild\(\s*request\.headers\.get\("x-wordly-build"\)\s*,\s*request\.headers\.get\("x-wordly-client"\)\s*\)/);
});
