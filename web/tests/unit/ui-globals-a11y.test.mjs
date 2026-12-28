import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");

test("globals.css có vòng focus rõ cho bàn phím (:focus-visible)", () => {
  const m = css.match(/:focus-visible\s*\{([^}]*)\}/);
  assert.ok(m, "thiếu rule :focus-visible");
  assert.match(m[1], /outline:\s*\d+px solid/);
  assert.match(m[1], /outline-offset/);
});

test("globals.css tôn trọng prefers-reduced-motion: tắt animation/transition", () => {
  const i = css.indexOf("@media (prefers-reduced-motion: reduce)");
  assert.ok(i !== -1, "thiếu @media (prefers-reduced-motion: reduce)");
  const block = css.slice(i, i + 600);
  assert.match(block, /animation-duration:\s*0\.01ms\s*!important/);
  assert.match(block, /transition-duration:\s*0\.01ms\s*!important/);
  assert.match(block, /scroll-behavior:\s*auto\s*!important/);
});
