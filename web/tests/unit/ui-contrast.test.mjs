import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contrastRatio, parseColor, composite, readThemeVars } from "../../src/lib/ui/contrast.js";

test("contrastRatio: đen/trắng = 21, cùng màu = 1, đối xứng", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#FFFFFF")), 21);
  assert.equal(contrastRatio("#777777", "#777777"), 1);
  assert.equal(contrastRatio("#FFFFFF", "#767676").toFixed(2), contrastRatio("#767676", "#FFFFFF").toFixed(2));
  // giá trị tham chiếu WCAG: #767676 trên trắng ≈ 4,54
  assert.ok(Math.abs(contrastRatio("#767676", "#FFFFFF") - 4.54) < 0.02);
});

test("parseColor + composite: rgba trộn lên nền", () => {
  assert.deepEqual(parseColor("#58CC02"), { r: 88, g: 204, b: 2, a: 1 });
  assert.deepEqual(parseColor("rgba(255,255,255,0.5)"), { r: 255, g: 255, b: 255, a: 0.5 });
  assert.deepEqual(composite("rgba(255,255,255,0.5)", "#000000"), { r: 128, g: 128, b: 128, a: 1 });
});

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
const dark = readThemeVars(css, ":root");
const light = { ...dark, ...readThemeVars(css, '[data-theme="light"]') };

const AA = 4.5;
// Màu dùng làm CHỮ thường — phải ≥ 4,5:1 trên mọi nền chính.
const TEXT = ["ink", "ink-soft", "ink-ghost", "electric-text", "grass-text", "error-text", "orange-text", "blue-text"];

for (const [name, vars, bgs] of [
  ["sáng", light, ["cream", "card-bg", "surface", "whisper", "input-bg"]],
  ["tối", dark, ["cream", "card-bg", "surface", "surface-elevated"]],
]) {
  test(`giao diện ${name}: chữ đạt WCAG AA trên các nền chính`, () => {
    const fails = [];
    for (const fg of TEXT) {
      assert.ok(vars[fg], `thiếu biến --${fg} (${name})`);
      for (const bg of bgs) {
        const base = composite(vars[bg], vars.cream);
        const r = contrastRatio(vars[fg], base);
        if (r < AA) fails.push(`--${fg} ${vars[fg]} trên --${bg}: ${r.toFixed(2)}`);
      }
    }
    assert.deepEqual(fails, []);
  });

  test(`giao diện ${name}: chữ trên nền nhạt cùng tông (badge, ô gợi ý) đạt AA`, () => {
    const card = vars["card-bg"];
    const pairs = [
      ["electric-text", "green-subtle"],
      ["grass-text", "grass-soft"],
      ["sunshine-text", "sunshine-soft"],
      ["error-text", "error-soft"],
    ];
    const fails = [];
    for (const [fg, bg] of pairs) {
      const r = contrastRatio(vars[fg], composite(vars[bg], card));
      if (r < AA) fails.push(`--${fg} trên --${bg}: ${r.toFixed(2)}`);
    }
    assert.deepEqual(fails, []);
  });
}

test("màu thương hiệu giữ nguyên cho nền/nút/viền", () => {
  assert.equal(dark.electric.toUpperCase(), "#58CC02");
  assert.equal(light.electric.toUpperCase(), "#58CC02");
});
