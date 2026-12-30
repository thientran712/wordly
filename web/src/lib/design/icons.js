// Logic thuần cho bộ icon UI Cozy Journey (spec 2026-12-28 §3.6): gom
// design/icons/*.svg thành sprite, sinh danh sách tên, tìm tên icon dùng trong src.
// Chỉ script (gen-icons.mjs) và test dùng file này — component đọc
// icon-names.js đã sinh, nên dùng node:crypto ở đây không lọt vào bundle.
import { createHash } from "node:crypto";

// Icon nét: chỉ dùng currentColor để nhuộm theo ngữ cảnh (iOS: template).
export const LINE_ICONS = new Set([
  "k-swap", "k-copy", "k-close", "k-arrow", "k-plus", "k-share", "k-chevron", "k-back",
]);

export const iconKind = (name) => (LINE_ICONS.has(name) ? "line" : "color");

const OPEN = /^<svg[^>]*>/;
const CLOSE = /<\/svg>\s*$/;

/** Đổi mọi id nội bộ của một icon thành `<tên>__<id>` để sprite không trùng id. */
function scopeIds(name, body) {
  const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  let out = body;
  for (const id of ids) {
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out
      .replace(new RegExp(`\\bid="${esc}"`, "g"), `id="${name}__${id}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, "g"), `url(#${name}__${id})`)
      .replace(new RegExp(`href="#${esc}"`, "g"), `href="#${name}__${id}"`);
  }
  return out;
}

/** icons: [{ name, svg }] → nội dung sprite.svg (sắp theo tên, tất định). */
export function buildSprite(icons) {
  const sorted = [...icons].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const lines = ['<svg xmlns="http://www.w3.org/2000/svg">'];
  for (const { name, svg } of sorted) {
    const body = svg.trim().replace(OPEN, "").replace(CLOSE, "");
    lines.push(`<symbol id="${name}" viewBox="0 0 48 48">${scopeIds(name, body)}</symbol>`);
  }
  lines.push("</svg>");
  return lines.join("\n") + "\n";
}

/** 10 ký tự hex đầu của sha256 — dùng làm ?v= để cache immutable an toàn. */
export const spriteVersion = (sprite) => createHash("sha256").update(sprite).digest("hex").slice(0, 10);

export function renderIconNames(names, version) {
  const sorted = [...names].sort();
  return [
    "// SINH TỰ ĐỘNG từ design/icons/ bởi web/scripts/gen-icons.mjs. Đừng sửa tay.",
    "",
    `export const SPRITE_VERSION = "${version}";`,
    "",
    "export const ICON_NAMES = [",
    ...sorted.map((n) => `  "${n}",`),
    "];",
    "",
    `export const LINE_ICON_NAMES = [${sorted.filter((n) => LINE_ICONS.has(n)).map((n) => `"${n}"`).join(", ")}];`,
    "",
  ].join("\n");
}

/** Tên icon viết literal ở thuộc tính name của thẻ Icon (bỏ qua name={biểu thức}). */
export function findIconRefs(source) {
  const out = [];
  for (const [, attrs] of source.matchAll(/<Icon\b([^>]*?)\/?>/g)) {
    const m = attrs.match(/\bname=(?:"([^"]+)"|'([^']+)')/);
    if (m) out.push(m[1] ?? m[2]);
  }
  return out;
}
