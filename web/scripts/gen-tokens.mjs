// Sinh token UI Cozy Journey từ design/tokens.json (spec 2026-12-28 §3.1).
// Chạy: cd web && node scripts/gen-tokens.mjs
// Ra: web/src/app/tokens.css, mobile/ios/WordlyiOS/Shared/Theme/Tokens.generated.swift
// File sinh ra được commit; tests/unit/tokens.test.mjs kiểm chúng khớp nguồn.
import { readFileSync, writeFileSync } from "node:fs";
import { validateTokens, checkLineHeights, renderCss, renderSwift } from "../src/lib/design/tokens.js";

const root = new URL("../../", import.meta.url);
const tokens = JSON.parse(readFileSync(new URL("design/tokens.json", root), "utf8"));

const errs = [...validateTokens(tokens), ...checkLineHeights(tokens)];
if (errs.length) {
  console.error("tokens.json lỗi:\n- " + errs.join("\n- "));
  process.exit(1);
}

const out = [
  ["web/src/app/tokens.css", renderCss(tokens)],
  ["mobile/ios/WordlyiOS/Shared/Theme/Tokens.generated.swift", renderSwift(tokens)],
];
for (const [path, content] of out) {
  writeFileSync(new URL(path, root), content);
  console.log(`đã ghi ${path}`);
}
