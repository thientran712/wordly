// Font UI Cozy Journey (spec 2026-12-28 §3.3; plan Task 3, Q3).
// next/font bắt tham số phải là literal viết thẳng trong lời gọi, nên không
// import cấu hình từ tokens.json được. Test đọc mã nguồn lib/design/fonts.js
// và đối chiếu với tokens.json để hai bên không lệch.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFontCalls } from "../../src/lib/design/font-calls.js";

const web = fileURLToPath(new URL("../../", import.meta.url));
const tokens = JSON.parse(readFileSync(join(web, "../design/tokens.json"), "utf8"));
const src = readFileSync(join(web, "src/lib/design/fonts.js"), "utf8");
const calls = parseFontCalls(src);

test("parseFontCalls đọc được subsets/weight/variable/display từ lời gọi literal", () => {
  const got = parseFontCalls(`export const x = Foo_Bar({ subsets: ["latin", "vietnamese"], weight: ["600"], variable: "--v", display: "swap" });`);
  assert.deepEqual(got, {
    Foo_Bar: { subsets: ["latin", "vietnamese"], weight: ["600"], variable: "--v", display: "swap" },
  });
});

test("nạp đúng Baloo 2 và Nunito", () => {
  assert.deepEqual(Object.keys(calls).sort(), ["Baloo_2", "Nunito"]);
  assert.match(src, /from "next\/font\/google"/);
});

const BY_TOKEN = { baloo: "Baloo_2", nunito: "Nunito" };

for (const [key, fn] of Object.entries(BY_TOKEN)) {
  test(`${fn}: có subset vietnamese, weight khớp tokens.json và nằm trong 600–900`, () => {
    const c = calls[fn];
    assert.ok(c, `thiếu lời gọi ${fn}`);
    assert.ok(c.subsets.includes("vietnamese"), "thiếu subset vietnamese");
    assert.ok(c.subsets.includes("latin"), "thiếu subset latin");
    for (const w of c.weight) assert.ok(+w >= 600 && +w <= 900, `weight ${w} ngoài 600–900`);
    assert.deepEqual(c.weight.map(Number), tokens.font[key].weights);
  });

  test(`${fn}: tên biến CSS khớp tokens.json (${tokens.font[key].variable})`, () => {
    assert.equal(calls[fn].variable, tokens.font[key].variable);
  });
}

// Q3 (Phase 1) → plan Phase 2 Q1: font Cozy chỉ vào qua /dev/design và vỏ v2 (components/v2/shell/).
// Vỏ v2 nằm trong cây layout gốc → next/font sẽ chèn preload ở MỌI trang (kể cả v1) nếu để mặc định;
// preload: false để trang v1 không tải font không dùng (trình duyệt chỉ tải khi có chữ dùng font đó).
test("font Cozy chỉ được import ở app/dev/design và components/v2/shell (không vào layout gốc)", () => {
  const files = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|jsx|mjs)$/.test(n)) files.push(p);
    }
  };
  walk(join(web, "src"));
  const importers = files
    .filter((f) => /lib\/design\/fonts["']/.test(readFileSync(f, "utf8")))
    .map((f) => f.slice(join(web, "src").length + 1));
  assert.ok(importers.length >= 1, "chưa nơi nào nạp font");
  for (const f of importers) assert.match(f, /^(app\/dev\/design\/|components\/v2\/shell\/)/, `font Cozy bị nạp ở ${f}`);
  assert.doesNotMatch(readFileSync(join(web, "src/app/layout.js"), "utf8"), /Baloo|Nunito/);
});

test("font Cozy không preload (trang v1 không tải thêm)", () => {
  const n = (src.match(/preload:\s*false/g) || []).length;
  assert.equal(n, 2, "cả Baloo_2 và Nunito phải có preload: false");
});
