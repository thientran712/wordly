// Thuộc tính cho component Icon (spec 2026-12-28 §3.6). Tách khỏi component
// để test được: có title → icon mang nghĩa (role="img" + <title>), không có
// → trang trí, trình đọc màn hình bỏ qua (aria-hidden).
import { ICON_NAMES, SPRITE_VERSION } from "../../components/ui/icon-names.js";

const KNOWN = new Set(ICON_NAMES);

export function iconProps({ name, size = 24, title }) {
  if (!KNOWN.has(name)) throw new Error(`Icon không có: ${name}`);
  const svg = { width: size, height: size, focusable: "false" };
  if (title) svg.role = "img";
  else svg["aria-hidden"] = true;
  return { svg, title: title || null, href: `/icons/sprite.svg?v=${SPRITE_VERSION}#${name}` };
}
