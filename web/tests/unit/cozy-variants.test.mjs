// Hàm thuần chọn biến thể cho component Cozy dùng chung (plan Phase 1 Task 5).
// Component chỉ ráp JSX; mọi quyết định màu/kích thước/a11y nằm ở đây để test.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BUTTON_TONES,
  buttonVariant,
  iconButtonProps,
  cefrTone,
  memoryBars,
  progressWidth,
  ANIMATIONS,
  reducedMotionClass,
} from "../../src/lib/design/variants.js";
import { failingPairs } from "../../src/lib/design/contrast.js";

const tokens = JSON.parse(readFileSync(new URL("../../../design/tokens.json", import.meta.url), "utf8"));
const cozyCss = readFileSync(new URL("../../src/app/cozy.css", import.meta.url), "utf8");
const passes = (pair) => failingPairs({ ...tokens, pairs: [pair] }).length === 0;

// ── CozyButton ───────────────────────────────────────────────────────────────
test("buttonVariant primary: nền leaf-600, bóng leaf-700, chữ trắng ≥ 18px đậm (§9-D1)", () => {
  for (const size of ["md", "lg"]) {
    const v = buttonVariant({ tone: "primary", size });
    assert.equal(v.style.background, "var(--cz-leaf-600)");
    assert.equal(v.style.boxShadow, "0 5px 0 var(--cz-leaf-700)");
    assert.equal(v.style.color, "var(--cz-card)");
    assert.ok(v.style.fontSize >= 18, `cỡ ${v.style.fontSize}`);
    assert.ok(v.style.fontWeight >= 700);
  }
});

test("buttonVariant nút màu phụ: nền màu gốc, bóng -600, chữ ink", () => {
  for (const tone of ["sky", "mint", "lilac", "butter", "coral"]) {
    const v = buttonVariant({ tone });
    assert.equal(v.style.background, `var(--cz-${tone})`);
    assert.equal(v.style.boxShadow, `0 5px 0 var(--cz-${tone}-600)`);
    assert.equal(v.style.color, "var(--cz-ink)");
  }
});

test("mọi tone nút có cặp chữ/nền đạt tương phản", () => {
  for (const tone of BUTTON_TONES) {
    const { contrastPair } = buttonVariant({ tone });
    assert.ok(passes(contrastPair), `${tone}: ${JSON.stringify(contrastPair)}`);
  }
});

test("buttonVariant: vùng chạm ≥ 44px, lg cao hơn md, có lớp nhấn lún", () => {
  const md = buttonVariant({ size: "md" });
  const lg = buttonVariant({ size: "lg" });
  assert.ok(md.style.minHeight >= 44);
  assert.ok(lg.style.minHeight > md.style.minHeight);
  assert.match(md.className, /\bcz-press\b/);
});

test("buttonVariant: loading → aria-busy + disabled; disabled → không lún, mờ", () => {
  const l = buttonVariant({ loading: true });
  assert.equal(l["aria-busy"], true);
  assert.equal(l.disabled, true);
  const d = buttonVariant({ disabled: true });
  assert.equal(d.disabled, true);
  assert.equal(d["aria-busy"], undefined);
  assert.doesNotMatch(d.className, /\bcz-press\b/);
  assert.ok(d.style.opacity < 1);
  assert.equal(buttonVariant({}).disabled, false);
});

test("buttonVariant: tone/size lạ → ném lỗi (bắt lỗi gõ nhầm sớm)", () => {
  assert.throws(() => buttonVariant({ tone: "green" }), /green/);
  assert.throws(() => buttonVariant({ size: "xl" }), /xl/);
});

// ── IconButton ───────────────────────────────────────────────────────────────
test("iconButtonProps: thiếu label → ném lỗi (nút chỉ có icon bắt buộc aria-label)", () => {
  assert.throws(() => iconButtonProps({}), /label/);
  assert.throws(() => iconButtonProps({ label: "  " }), /label/);
  const p = iconButtonProps({ label: "Đóng" });
  assert.equal(p["aria-label"], "Đóng");
  assert.ok(p.style.width >= 44 && p.style.height >= 44);
  assert.ok(iconButtonProps({ label: "x", size: 34 }).style.width >= 44, "vùng chạm không dưới 44");
});

// ── CefrTag ──────────────────────────────────────────────────────────────────
test("cefrTone: A nâu nhạt, B1 sky, B2 lilac, C butter; giá trị lạ → trung tính", () => {
  assert.equal(cefrTone("A1").tone, "sand");
  assert.equal(cefrTone("a2").tone, "sand");
  assert.equal(cefrTone("B1").tone, "sky");
  assert.equal(cefrTone("B2").tone, "lilac");
  assert.equal(cefrTone("C1").tone, "butter");
  assert.equal(cefrTone(" c2 ").tone, "butter");
  for (const bad of ["intermediate", "", null, undefined, "D1", 3]) assert.equal(cefrTone(bad).tone, "neutral");
  assert.equal(cefrTone("B1").label, "B1");
  assert.equal(cefrTone("B1").name, "Trung cấp");
  assert.equal(cefrTone("intermediate").label, null);
});

test("cefrTone: chữ trên mọi tone đạt 4,5 (chữ 11px)", () => {
  for (const lv of ["A1", "B1", "B2", "C1", "xx"]) {
    const { contrastPair } = cefrTone(lv);
    assert.equal(contrastPair.text, "normal");
    assert.ok(passes(contrastPair), `${lv}: ${JSON.stringify(contrastPair)}`);
  }
});

// ── MemoryBar ────────────────────────────────────────────────────────────────
test("memoryBars: 0–5 vạch theo số lần ôn, kẹp biên", () => {
  assert.equal(memoryBars(0, "new"), 0);
  assert.equal(memoryBars(1, "review"), 1);
  assert.equal(memoryBars(3, "review"), 3);
  assert.equal(memoryBars(5, "review"), 5);
  assert.equal(memoryBars(42, "review"), 5);
  assert.equal(memoryBars(-3, "review"), 0);
  assert.equal(memoryBars(null, null), 0);
  assert.equal(memoryBars("abc", "review"), 0);
  assert.equal(memoryBars(2.7, "review"), 2);
});

test("memoryBars: relearning (vừa quên) giảm 2 vạch, không âm", () => {
  assert.equal(memoryBars(4, "relearning"), 2);
  assert.equal(memoryBars(5, "relearning"), 3);
  assert.equal(memoryBars(1, "relearning"), 0);
  assert.ok(memoryBars(4, "relearning") < memoryBars(4, "review"));
});

// ── ProgressBar ──────────────────────────────────────────────────────────────
test("progressWidth: phần trăm kẹp 0–100, max = 0 không chia cho 0", () => {
  assert.equal(progressWidth(3, 5), 60);
  assert.equal(progressWidth(0, 5), 0);
  assert.equal(progressWidth(7, 5), 100);
  assert.equal(progressWidth(-1, 5), 0);
  assert.equal(progressWidth(1, 0), 0);
  assert.equal(progressWidth(1, -2), 0);
  assert.equal(progressWidth(NaN, 5), 0);
  assert.equal(progressWidth(1, 3), 33.33);
});

// ── Chuyển động ──────────────────────────────────────────────────────────────
test("reducedMotionClass: trả class hoạt ảnh có sẵn, tên lạ → lỗi", () => {
  assert.deepEqual([...ANIMATIONS].sort(), ["bob", "pulse", "toast-in"]);
  assert.equal(reducedMotionClass("bob"), "cz-anim-bob");
  assert.throws(() => reducedMotionClass("spin"), /spin/);
});

test("cozy.css: mọi hoạt ảnh + nhấn lún tắt khi bật Giảm chuyển động", () => {
  const reduce = cozyCss.slice(cozyCss.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.ok(reduce.length > 40, "thiếu khối prefers-reduced-motion");
  for (const a of ANIMATIONS) {
    assert.match(cozyCss, new RegExp(`\\.cz-anim-${a}\\s*\\{[^}]*animation:`), `thiếu .cz-anim-${a}`);
    assert.match(reduce, new RegExp(`\\.cz-anim-${a}`), `${a} chưa tắt khi reduce`);
  }
  assert.match(reduce, /\.cz-press/);
});

// ── Bảng ca chung web/iOS (design/variant-cases.json) ───────────────────────
const cases = JSON.parse(readFileSync(new URL("../../../design/variant-cases.json", import.meta.url), "utf8"));

test("variant-cases.json: memoryBars, cefrTone, progressWidth khớp bảng ca chung với iOS", () => {
  for (const c of cases.memoryBars) assert.equal(memoryBars(c.count, c.state), c.bars, JSON.stringify(c));
  for (const c of cases.cefrTone) {
    const r = cefrTone(c.level);
    assert.deepEqual(
      { tone: r.tone, bg: r.bg, label: r.label, name: r.name },
      { tone: c.tone, bg: `var(--cz-${c.bg})`, label: c.label, name: c.name },
      JSON.stringify(c.level),
    );
  }
  for (const c of cases.progressWidth) assert.equal(progressWidth(c.value, c.max), c.pct, JSON.stringify(c));
});

test("variant-cases.json: màu + cỡ nút khớp buttonVariant", () => {
  assert.deepEqual(Object.keys(cases.buttonTones).sort(), [...BUTTON_TONES].sort());
  for (const [tone, t] of Object.entries(cases.buttonTones)) {
    const v = buttonVariant({ tone });
    assert.equal(v.style.background, t.bg ? `var(--cz-${t.bg})` : "transparent", tone);
    assert.equal(v.style.color, `var(--cz-${t.fg})`, tone);
    assert.equal(v.style.boxShadow, t.shadow ? `0 5px 0 var(--cz-${t.shadow})` : "none", tone);
  }
  for (const [size, s] of Object.entries(cases.buttonSizes)) {
    const v = buttonVariant({ size });
    assert.equal(v.style.minHeight, s.minHeight);
    assert.equal(v.style.fontSize, s.fontSize);
    assert.equal(v.iconSize, s.iconSize);
  }
});
