// Tương phản bảng màu UI Cozy Journey (spec 2026-12-28 §3.2, §9-D1; plan Task 2).
// Mọi cặp chữ/nền khai báo trong tokens.json > pairs phải đạt WCAG AA theo
// loại chữ. ui-contrast.test.mjs (bảng cũ) giữ nguyên tới Phase 2 (Q2).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MIN_RATIO, pairRatio, failingPairs } from "../../src/lib/design/contrast.js";

const tokens = JSON.parse(readFileSync(new URL("../../../design/tokens.json", import.meta.url), "utf8"));
const C = tokens.color;

test("ngưỡng WCAG AA: chữ thường 4,5, chữ lớn (≥ 18px đậm hoặc ≥ 24px) 3", () => {
  assert.equal(MIN_RATIO.normal, 4.5);
  assert.equal(MIN_RATIO.large, 3);
});

test("mọi cặp khai báo trong tokens.json đạt ngưỡng", () => {
  assert.ok(tokens.pairs.length >= 10);
  assert.deepEqual(failingPairs(tokens), []);
});

test("§9-D1: chữ trắng trên leaf-600 đạt mức chữ lớn (nút chính)", () => {
  assert.ok(pairRatio(tokens, { fg: "card", bg: "leaf-600" }) >= MIN_RATIO.large);
});

test("§9-D1: chữ ink trên sky / mint / lilac / butter ≥ 4,5 (nút màu phụ)", () => {
  for (const bg of ["sky", "mint", "lilac", "butter"]) {
    const r = pairRatio(tokens, { fg: "ink", bg });
    assert.ok(r >= 4.5, `ink/${bg} = ${r.toFixed(2)}`);
  }
});

test("§9-D1: ink-soft trên card và bg ≥ 4 (chữ phụ)", () => {
  for (const bg of ["card", "bg"]) {
    const r = pairRatio(tokens, { fg: "ink-soft", bg });
    assert.ok(r >= 4, `ink-soft/${bg} = ${r.toFixed(2)}`);
  }
});

test("ca âm: chữ trắng trên leaf #7BC950 KHÔNG đạt (lý do nút chính dùng leaf-600)", () => {
  assert.equal(C.leaf, "#7BC950");
  const r = pairRatio(tokens, { fg: "card", bg: "leaf" });
  assert.ok(r < MIN_RATIO.large, `trắng/leaf = ${r.toFixed(2)}`);
  const bad = { ...tokens, pairs: [{ fg: "card", bg: "leaf", text: "large", use: "thử" }] };
  assert.equal(failingPairs(bad).length, 1);
  assert.match(failingPairs(bad)[0], /card.*leaf/);
});

test("cặp trỏ tới màu không có thì báo lỗi, không lặng lẽ bỏ qua", () => {
  const bad = { ...tokens, pairs: [{ fg: "ink", bg: "khong-co", text: "normal" }] };
  assert.equal(failingPairs(bad).length, 1);
});
