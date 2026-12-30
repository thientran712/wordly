// Gom design/icons/*.svg thành sprite web + asset iOS (spec 2026-12-28 §3.6).
// Chạy: cd web && node scripts/gen-icons.mjs   (cần rsvg-convert: brew install librsvg)
// Ra: web/public/icons/sprite.svg, web/src/components/ui/icon-names.js,
//     mobile/ios/WordlyiOS/Resources/Icons.xcassets/<tên>.imageset/{<tên>.pdf,Contents.json},
//     mobile/ios/WordlyiOS/Shared/Theme/WordlyIcon.generated.swift
// File sinh ra được commit; tests/unit/icons.test.mjs kiểm chúng khớp nguồn.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  buildSprite,
  renderIconNames,
  spriteVersion,
  imagesetContents,
  renderSwiftIcons,
} from "../src/lib/design/icons.js";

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

// iOS: dựng lại cả catalog để icon xoá khỏi design/icons cũng mất khỏi app
const cat = new URL("mobile/ios/WordlyiOS/Resources/Icons.xcassets/", root);
rmSync(cat, { recursive: true, force: true });
mkdirSync(cat, { recursive: true });
writeFileSync(new URL("Contents.json", cat), JSON.stringify({ info: { author: "xcode", version: 1 } }, null, 2) + "\n");
for (const { name } of icons) {
  const set = new URL(`${name}.imageset/`, cat);
  mkdirSync(set);
  writeFileSync(new URL("Contents.json", set), imagesetContents(name));
  // SOURCE_DATE_EPOCH: cairo không ghi ngày giờ → PDF tất định, chạy lại không đổi file
  execFileSync(
    "rsvg-convert",
    ["-f", "pdf", "--dpi-x", "72", "--dpi-y", "72", "-o", fileURLToPath(new URL(`${name}.pdf`, set)),
      fileURLToPath(new URL(`${name}.svg`, dir))],
    { env: { ...process.env, SOURCE_DATE_EPOCH: "0" } },
  );
}
writeFileSync(
  new URL("mobile/ios/WordlyiOS/Shared/Theme/WordlyIcon.generated.swift", root),
  renderSwiftIcons(icons.map((i) => i.name)),
);
console.log(`đã ghi Icons.xcassets (${icons.length} PDF) + WordlyIcon.generated.swift`);
