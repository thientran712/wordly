// Token UI Cozy Journey (spec 2026-12-28 §3, plan Phase 1 Task 1).
// design/tokens.json là nguồn duy nhất; tokens.css (web) và
// Tokens.generated.swift (iOS) sinh từ nó, nên test kiểm file đã commit khớp
// từng byte với chạy lại hàm sinh — không ai sửa tay một bên được.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  validateTokens,
  checkLineHeights,
  renderCss,
  renderSwift,
} from "../../src/lib/design/tokens.js";

const root = new URL("../../../", import.meta.url);
const tokens = JSON.parse(readFileSync(new URL("design/tokens.json", root), "utf8"));
const cssFile = readFileSync(new URL("web/src/app/tokens.css", root), "utf8");
const swiftFile = readFileSync(
  new URL("mobile/ios/WordlyiOS/Shared/Theme/Tokens.generated.swift", root),
  "utf8",
);

const REQUIRED = {
  color: [
    "bg", "card", "ink", "ink-soft", "ink-ghost", "line", "line-2", "stroke",
    "leaf", "leaf-600", "leaf-700", "leaf-100", "honey",
    "coral", "coral-600", "coral-100", "mint", "mint-600", "mint-100",
    "sky", "sky-600", "sky-100", "butter", "butter-600", "butter-100",
    "lilac", "lilac-600", "lilac-100", "rose",
  ],
  type: ["display", "title-1", "title-2", "title-3", "body", "body-soft", "label"],
  radius: ["sm", "md", "lg", "xl", "pill"],
  space: ["1", "2", "3", "4", "5", "6", "screen"],
  shadow: ["chip", "card", "button"],
};

test("tokens.json hợp lệ và đủ token theo spec §3.2–3.4", () => {
  assert.deepEqual(validateTokens(tokens), []);
  for (const [group, names] of Object.entries(REQUIRED)) {
    for (const n of names) assert.ok(n in tokens[group], `thiếu ${group}.${n}`);
  }
  // màu chốt ở spec (D1) — đổi phải có quyết định mới
  assert.equal(tokens.color["leaf-600"], "#4E9E32");
  assert.equal(tokens.color.leaf, "#7BC950");
  assert.equal(tokens.color.ink, "#4A3A35");
});

test("validateTokens bắt lỗi: hex sai, thiếu nhóm, chữ trỏ font lạ", () => {
  const bad = structuredClone(tokens);
  bad.color.ink = "#4A3A3"; // 5 số
  delete bad.radius;
  bad.type.body.font = "comic";
  const errs = validateTokens(bad);
  assert.ok(errs.some((e) => e.includes("color.ink")), errs.join("\n"));
  assert.ok(errs.some((e) => e.includes("radius")), errs.join("\n"));
  assert.ok(errs.some((e) => e.includes("type.body")), errs.join("\n"));
});

test("chiều cao dòng: Baloo ≥ 1,55, Nunito ≥ 1,4 (spike a — thấp hơn bị cắt dấu chồng)", () => {
  assert.deepEqual(checkLineHeights(tokens), []);
});

test("checkLineHeights từ chối dòng 38/38 (ca đã làm 'Kiểm' thành 'Kiếm')", () => {
  const bad = structuredClone(tokens);
  bad.type.display = { ...bad.type.display, size: 38, lineHeight: 38 };
  bad.type.body = { ...bad.type.body, size: 15, lineHeight: 20 };
  const errs = checkLineHeights(bad);
  assert.equal(errs.length, 2, errs.join("\n"));
  assert.match(errs[0], /display/);
  assert.match(errs[1], /body/);
});

test("tokens.css đã commit khớp từng byte với renderCss(tokens.json)", () => {
  assert.equal(cssFile, renderCss(tokens), "chạy: cd web && node scripts/gen-tokens.mjs");
});

test("Tokens.generated.swift đã commit khớp từng byte với renderSwift(tokens.json)", () => {
  assert.equal(swiftFile, renderSwift(tokens), "chạy: cd web && node scripts/gen-tokens.mjs");
});

test("renderCss tất định: chạy hai lần ra như nhau, chỉ dùng \\n", () => {
  assert.equal(renderCss(tokens), renderCss(structuredClone(tokens)));
  assert.doesNotMatch(renderCss(tokens), /\r/);
  assert.doesNotMatch(renderSwift(tokens), /\r/);
});

test("CSS sinh ra không đè biến cũ: mọi biến đều có tiền tố cz (Q1)", () => {
  const declared = [...cssFile.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]);
  assert.ok(declared.length > 40, `quá ít biến: ${declared.length}`);
  for (const v of declared) {
    assert.match(v, /^--(?:(?:color|radius|font)-)?cz-/, `biến không có tiền tố cz: ${v}`);
  }
  // biến của bảng cũ (globals.css) không được khai lại
  for (const old of ["--ink", "--line", "--electric", "--cream", "--card-bg"]) {
    assert.ok(!declared.includes(old), `đè biến cũ ${old}`);
  }
});

test("CSS có class Tailwind bg-cz-leaf (biến --color-cz-leaf) và màu đúng", () => {
  assert.match(cssFile, /--color-cz-leaf:\s*var\(--cz-leaf\);/);
  assert.match(cssFile, /--cz-leaf-600:\s*#4E9E32;/);
});

// next/font đặt --cz-font-baloo ở thẻ bọc trang, không phải :root. Biến khai ở
// :root mà tham chiếu nó thì không giải được → class mất font. Class chữ phải
// dùng thẳng biến của next/font.
test("class .cz-text-* dùng thẳng biến font của next/font", () => {
  assert.match(cssFile, /\.cz-text-display \{\n    font-family: var\(--cz-font-baloo\), "Baloo 2"/);
  assert.match(cssFile, /\.cz-text-body \{\n    font-family: var\(--cz-font-nunito\), "Nunito"/);
});

test("Swift: Cozy.Color có đủ màu, tên camelCase", () => {
  assert.match(swiftFile, /enum Cozy \{/);
  assert.match(swiftFile, /static let leaf600 = SwiftUI\.Color\(/);
  assert.match(swiftFile, /static let inkSoft = SwiftUI\.Color\(/);
  for (const n of REQUIRED.color) {
    const camel = n.replace(/-(\w)/g, (_, c) => c.toUpperCase());
    assert.match(swiftFile, new RegExp(`static let ${camel} = `), `thiếu ${camel}`);
  }
});

test("Swift: Cozy.Color.all và ColorHex.all theo khoá tokens.json (test iOS duyệt hết màu)", () => {
  const swift = renderSwift(tokens);
  for (const [n, v] of Object.entries(tokens.color)) {
    assert.ok(swift.includes(`"${n}": "${v}",`), `ColorHex.all thiếu ${n}`);
    const id = n.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
    assert.ok(swift.includes(`"${n}": ${id},`), `Color.all thiếu ${n}`);
  }
  assert.match(swift, /static let all: \[String: SwiftUI\.Color\] = \[/);
  assert.match(swift, /static let all: \[String: String\] = \[/);
});
