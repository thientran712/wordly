// Bộ icon UI Cozy Journey (spec 2026-12-28 §3.6; plan Task 4).
// design/icons/*.svg là nguồn; gen-icons.mjs gom thành public/icons/sprite.svg
// + src/components/ui/icon-names.js. Test kiểm nguồn đúng quy cách, file sinh
// ra khớp từng byte, và mọi <Icon name="…"> trong src trỏ tới icon có thật.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LINE_ICONS,
  iconKind,
  buildSprite,
  renderIconNames,
  spriteVersion,
  findIconRefs,
  imagesetContents,
  swiftCaseName,
  renderSwiftIcons,
} from "../../src/lib/design/icons.js";

const web = fileURLToPath(new URL("../../", import.meta.url));
const dir = join(web, "../design/icons");
const files = readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();
const icons = files.map((f) => ({ name: f.slice(0, -4), svg: readFileSync(join(dir, f), "utf8") }));
const names = icons.map((i) => i.name);
const sprite = buildSprite(icons);
const committedSprite = readFileSync(join(web, "public/icons/sprite.svg"), "utf8");
const committedNames = readFileSync(join(web, "src/components/ui/icon-names.js"), "utf8");

const NEW_ICONS = [
  "k-settings", "k-bell", "k-widget", "k-search", "k-trash", "k-undo", "k-history", "k-pin",
  "k-image", "k-logout", "k-pro", "k-qr", "k-refresh", "k-spinner", "k-chevron", "k-back", "k-checkbox",
];

test("đủ 59 icon mockup + 17 icon mới, không có k-moon/k-sun (đã bỏ chế độ tối)", () => {
  assert.equal(icons.length, 76);
  for (const n of NEW_ICONS) assert.ok(names.includes(n), `thiếu ${n}`);
  for (const n of ["k-translate", "c-mochi", "f-vn", "p-cafe", "k-swap"]) assert.ok(names.includes(n));
  assert.ok(!names.includes("k-moon") && !names.includes("k-sun"));
});

test("tên file theo quy ước k-|p-|c-|f-", () => {
  for (const n of names) assert.match(n, /^[kpcf]-[a-z0-9]+(?:-[a-z0-9]+)*$/, n);
});

test("mỗi file là một <svg> lưới 48×48", () => {
  for (const { name, svg } of icons) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48">/, name);
    assert.match(svg, /<\/svg>\n$/, name);
  }
});

test("icon nét chỉ dùng currentColor (để nhuộm theo ngữ cảnh)", () => {
  for (const n of ["k-swap", "k-copy", "k-close", "k-arrow", "k-plus", "k-share", "k-chevron", "k-back"]) {
    assert.ok(LINE_ICONS.has(n), n);
  }
  for (const { name, svg } of icons.filter((i) => iconKind(i.name) === "line")) {
    assert.doesNotMatch(svg, /#[0-9a-f]{3,6}\b/i, `${name} có mã màu cứng`);
    for (const [, v] of svg.matchAll(/\b(?:fill|stroke)="([^"]*)"/g)) {
      assert.ok(v === "none" || v === "currentColor", `${name}: ${v}`);
    }
  }
  assert.equal(iconKind("k-star"), "color");
});

test("sprite: id trong <defs> duy nhất toàn sprite (cờ dùng chung clipPath#cc)", () => {
  const ids = [...sprite.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "trùng id");
  assert.ok(!ids.includes("cc"), "clipPath#cc chưa được đổi tên");
  // mọi tham chiếu url(#…) trỏ tới id có thật trong sprite
  for (const [, ref] of sprite.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), `url(#${ref}) treo`);
  // đủ một symbol cho mỗi icon
  for (const n of names) assert.ok(sprite.includes(`<symbol id="${n}" viewBox="0 0 48 48">`), n);
});

test("buildSprite đổi tên id <defs> theo icon, không đổi id của icon khác", () => {
  const two = buildSprite([
    { name: "f-a", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><clipPath id="cc"><circle r="1"/></clipPath></defs><g clip-path="url(#cc)"/></svg>\n' },
    { name: "f-b", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><clipPath id="cc"><circle r="1"/></clipPath></defs><g clip-path="url(#cc)"/></svg>\n' },
  ]);
  assert.match(two, /id="f-a__cc"/);
  assert.match(two, /url\(#f-b__cc\)/);
  assert.doesNotMatch(two, /id="cc"/);
});

test("sprite.svg đã commit khớp từng byte với chạy lại script", () => {
  assert.equal(committedSprite, sprite, "chạy: cd web && node scripts/gen-icons.mjs");
});

test("icon-names.js khớp thư mục và mang hash nội dung sprite", () => {
  assert.equal(committedNames, renderIconNames(names, spriteVersion(sprite)));
  assert.match(spriteVersion(sprite), /^[0-9a-f]{10}$/);
  assert.notEqual(spriteVersion(sprite), spriteVersion(sprite + " "));
});

test("findIconRefs bắt name=\"…\" của <Icon> (kể cả nhiều dòng), bỏ qua biểu thức", () => {
  const src = `<Icon name="k-star" /> <Icon\n  size={20}\n  name='k-lock'\n/> <Icon name={x} /> <Input name="email" />`;
  assert.deepEqual(findIconRefs(src), ["k-star", "k-lock"]);
});

test("mọi <Icon name=\"…\"> trong src trỏ tới icon có thật", () => {
  const all = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|jsx)$/.test(n)) all.push(...findIconRefs(readFileSync(p, "utf8")).map((r) => [p, r]));
    }
  };
  walk(join(web, "src"));
  for (const [file, ref] of all) assert.ok(names.includes(ref), `${file}: icon "${ref}" không có`);
});

test("next.config: sprite cache lâu immutable (URL có ?v=hash)", async () => {
  const { default: config } = await import("../../next.config.mjs");
  const headers = await config("phase-production-build").headers();
  const rule = headers.find((h) => h.source === "/icons/:path*");
  assert.ok(rule, "thiếu header cho /icons");
  const cc = rule.headers.find((h) => h.key === "Cache-Control");
  assert.equal(cc?.value, "public, max-age=31536000, immutable");
});

test("iconProps: có title → icon có nghĩa (role=img + <title>), không có → trang trí (aria-hidden)", async () => {
  const { iconProps } = await import("../../src/lib/design/icon-props.js");
  const deco = iconProps({ name: "k-star", size: 20 });
  assert.equal(deco.svg["aria-hidden"], true);
  assert.equal(deco.svg.role, undefined);
  assert.equal(deco.title, null);
  assert.equal(deco.svg.width, 20);
  assert.equal(deco.svg.height, 20);
  assert.match(deco.href, /^\/icons\/sprite\.svg\?v=[0-9a-f]{10}#k-star$/);

  const meaning = iconProps({ name: "k-lock", title: "Cần Pro" });
  assert.equal(meaning.svg.role, "img");
  assert.equal(meaning.svg["aria-hidden"], undefined);
  assert.equal(meaning.title, "Cần Pro");
  assert.equal(meaning.svg.width, 24); // mặc định

  assert.throws(() => iconProps({ name: "k-khong-co" }), /k-khong-co/);
});

// ---- iOS (plan Task 8): Icons.xcassets/<tên>.imageset/<tên>.pdf + WordlyIcon.generated.swift
const iosDir = join(web, "../mobile/ios/WordlyiOS/Resources/Icons.xcassets");
const iosSwift = join(web, "../mobile/ios/WordlyiOS/Shared/Theme/WordlyIcon.generated.swift");

test("imagesetContents: icon nét = template, icon màu = original, giữ vector", () => {
  const line = JSON.parse(imagesetContents("k-close"));
  assert.equal(line.properties["template-rendering-intent"], "template");
  assert.equal(line.properties["preserves-vector-representation"], true);
  assert.deepEqual(line.images, [{ filename: "k-close.pdf", idiom: "universal" }]);
  const color = JSON.parse(imagesetContents("f-vn"));
  assert.equal(color.properties["template-rendering-intent"], "original");
  assert.match(imagesetContents("k-close"), /\n$/);
});

test("swiftCaseName: k-search → kSearch, c-mochi → cMochi, f-vn → fVn", () => {
  assert.equal(swiftCaseName("k-search"), "kSearch");
  assert.equal(swiftCaseName("c-mochi"), "cMochi");
  assert.equal(swiftCaseName("f-vn"), "fVn");
  assert.equal(swiftCaseName("p-word-check"), "pWordCheck");
});

test("Icons.xcassets: mỗi icon một imageset có PDF + Contents.json đúng loại", () => {
  const sets = readdirSync(iosDir).filter((f) => f.endsWith(".imageset")).sort();
  assert.deepEqual(sets, names.map((n) => `${n}.imageset`));
  for (const n of names) {
    const contents = readFileSync(join(iosDir, `${n}.imageset/Contents.json`), "utf8");
    assert.equal(contents, imagesetContents(n), `${n}: chạy lại gen-icons.mjs`);
    const pdf = readFileSync(join(iosDir, `${n}.imageset/${n}.pdf`));
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-", `${n}.pdf hỏng`);
  }
});

test("WordlyIcon.generated.swift khớp từng byte, đủ case theo thư mục", () => {
  const swift = renderSwiftIcons(names);
  assert.equal(readFileSync(iosSwift, "utf8"), swift, "chạy: cd web && node scripts/gen-icons.mjs");
  assert.match(swift, /enum WordlyIcon: String, CaseIterable \{/);
  for (const n of names) assert.ok(swift.includes(`case ${swiftCaseName(n)} = "${n}"`), n);
  assert.match(swift, /var isTemplate: Bool/);
  assert.ok(swift.includes("case .kArrow, .kBack, .kChevron, .kClose, .kCopy, .kPlus, .kShare, .kSwap:"));
});
