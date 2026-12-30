// Gom design/icons/*.svg thành sprite web (spec 2026-12-28 §3.6).
// Chạy: cd web && node scripts/gen-icons.mjs
// Ra: web/public/icons/sprite.svg, web/src/components/ui/icon-names.js
// (Phần iOS — Icons.xcassets + WordlyIcon.generated.swift — thêm ở Task 8.)
// File sinh ra được commit; tests/unit/icons.test.mjs kiểm chúng khớp nguồn.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildSprite, renderIconNames, spriteVersion } from "../src/lib/design/icons.js";

const root = new URL("../../", import.meta.url);
const dir = new URL("design/icons/", root);
const icons = readdirSync(dir)
  .filter((f) => f.endsWith(".svg"))
  .sort()
  .map((f) => ({ name: f.slice(0, -4), svg: readFileSync(new URL(f, dir), "utf8") }));

const sprite = buildSprite(icons);
mkdirSync(new URL("web/public/icons/", root), { recursive: true });
writeFileSync(new URL("web/public/icons/sprite.svg", root), sprite);
writeFileSync(
  new URL("web/src/components/ui/icon-names.js", root),
  renderIconNames(icons.map((i) => i.name), spriteVersion(sprite)),
);
console.log(`đã ghi sprite (${icons.length} icon, v=${spriteVersion(sprite)}) + icon-names.js`);
