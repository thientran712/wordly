// CI lint toàn bộ web/ với baseline lỗi cũ (rà soát NFR 28/12: trước chỉ lint
// ~13 đường dẫn, home/practice/speak/spinner/auth/phần lớn API không được lint).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("ci.yml: bước Lint chạy eslint . (toàn bộ web/) với baseline", () => {
  const ci = readFileSync(new URL("../../../.github/workflows/ci.yml", import.meta.url), "utf8");
  const step = ci.slice(ci.indexOf("- name: Lint"), ci.indexOf("- name: Lint") + 200);
  assert.match(step, /npx eslint \. --pass-on-unpruned-suppressions/);
  assert.match(ci, /name: Test · Build · Lint/);
  assert.ok(existsSync(new URL("../../eslint-suppressions.json", import.meta.url)));
});
