// Logic thuần cho token UI Cozy Journey (spec 2026-12-28 §3): kiểm tokens.json
// và sinh tokens.css (web) + Tokens.generated.swift (iOS). Không đọc file ở
// đây để test gọi trực tiếp; scripts/gen-tokens.mjs lo phần đọc/ghi.
//
// Mọi đầu ra phải TẤT ĐỊNH (giữ thứ tự khoá trong JSON, chỉ dùng "\n", không
// ghi thời gian) vì test so file đã commit với chạy lại từng byte.

const GROUPS = ["color", "font", "type", "radius", "shadow", "space", "pairs"];
const HEX = /^#[0-9A-F]{6}$/;

// Chiều cao dòng tối thiểu theo font (spike a, 29/12): Baloo 2 có hộp chữ cao
// ~1,6 lần cỡ chữ; dòng thấp hơn mà bị cắt thì mất dấu chồng tiếng Việt.
export const MIN_LINE_HEIGHT = { baloo: 1.55, nunito: 1.4 };

export const HEADER_NOTE = "SINH TỰ ĐỘNG từ design/tokens.json bởi web/scripts/gen-tokens.mjs. Đừng sửa tay.";

/** Trả về danh sách lỗi (rỗng = hợp lệ). */
export function validateTokens(t) {
  const errs = [];
  for (const g of GROUPS) if (!t || typeof t[g] !== "object" || t[g] === null) errs.push(`thiếu nhóm "${g}"`);
  if (!t) return errs;
  const has = (g) => typeof t[g] === "object" && t[g] !== null;

  for (const [name, hex] of Object.entries(t.color ?? {})) {
    if (!HEX.test(hex)) errs.push(`color.${name}: "${hex}" không phải hex 6 số viết hoa`);
  }
  for (const [name, f] of Object.entries(t.font ?? {})) {
    if (!f.family || !/^--cz-font-/.test(f.variable ?? "")) errs.push(`font.${name}: thiếu family hoặc biến --cz-font-*`);
    if (!Array.isArray(f.weights) || !f.weights.length) errs.push(`font.${name}: thiếu weights`);
  }
  for (const [name, s] of Object.entries(t.type ?? {})) {
    if (!has("font") || !(s.font in t.font)) errs.push(`type.${name}: font "${s.font}" không có trong nhóm font`);
    else if (!t.font[s.font].weights.includes(s.weight)) errs.push(`type.${name}: weight ${s.weight} chưa nạp cho ${s.font}`);
    if (!(s.size > 0) || !(s.lineHeight > 0)) errs.push(`type.${name}: size/lineHeight phải > 0`);
  }
  for (const g of ["radius", "space"].filter(has)) {
    for (const [name, v] of Object.entries(t[g])) if (!(typeof v === "number" && v >= 0)) errs.push(`${g}.${name}: phải là số ≥ 0`);
  }
  for (const [name, s] of Object.entries(t.shadow ?? {})) {
    if (!has("color") || !(s.color in t.color)) errs.push(`shadow.${name}: màu "${s.color}" không có`);
  }
  (t.pairs ?? []).forEach((p, i) => {
    if (!has("color") || !(p.fg in t.color) || !(p.bg in t.color)) errs.push(`pairs[${i}]: màu ${p.fg}/${p.bg} không có`);
    if (!["normal", "large"].includes(p.text)) errs.push(`pairs[${i}]: text phải là normal|large`);
  });
  return errs;
}

/** Lỗi chiều cao dòng (rỗng = đạt). */
export function checkLineHeights(t) {
  const errs = [];
  for (const [name, s] of Object.entries(t.type)) {
    const min = MIN_LINE_HEIGHT[s.font];
    const ratio = s.lineHeight / s.size;
    if (min && ratio < min) {
      errs.push(`type.${name}: ${s.size}/${s.lineHeight} = ${ratio.toFixed(2)} < ${min} (${s.font})`);
    }
  }
  return errs;
}

const px = (n) => `${n}px`;
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const fontStack = (f) => `var(${f.variable}), "${f.family}", system-ui, sans-serif`;
const FONT_ROLE = { baloo: "display", nunito: "body" };

export function renderCss(t) {
  const L = [];
  L.push(`/* ${HEADER_NOTE} */`);
  L.push("/* UI Cozy Journey (spec 2026-12-28 §3). Tiền tố cz: chạy song song bảng màu cũ tới Phase 2. */");
  L.push("");
  L.push(":root {");
  for (const [n, v] of Object.entries(t.color)) L.push(`  --cz-${n}: ${v};`);
  for (const [n, v] of Object.entries(t.radius)) L.push(`  --cz-radius-${n}: ${px(v)};`);
  for (const [n, v] of Object.entries(t.space)) L.push(`  --cz-space-${n}: ${px(v)};`);
  for (const [n, s] of Object.entries(t.shadow)) L.push(`  --cz-shadow-${n}: 0 ${px(s.y)} 0 var(--cz-${s.color});`);
  L.push("}");
  L.push("");
  L.push("@theme inline {");
  for (const n of Object.keys(t.color)) L.push(`  --color-cz-${n}: var(--cz-${n});`);
  for (const n of Object.keys(t.radius)) L.push(`  --radius-cz-${n}: var(--cz-radius-${n});`);
  for (const [key, f] of Object.entries(t.font)) L.push(`  --font-cz-${FONT_ROLE[key] ?? key}: ${fontStack(f)};`);
  L.push("}");
  L.push("");
  L.push("@layer components {");
  for (const [n, s] of Object.entries(t.type)) {
    L.push(`  .cz-text-${n} {`);
    L.push(`    font-family: ${fontStack(t.font[s.font])};`);
    L.push(`    font-size: ${px(s.size)};`);
    L.push(`    line-height: ${px(s.lineHeight)};`);
    L.push(`    font-weight: ${s.weight};`);
    if (s.letterSpacing) L.push(`    letter-spacing: ${px(s.letterSpacing)};`);
    if (s.uppercase) L.push("    text-transform: uppercase;");
    L.push("  }");
  }
  L.push("}");
  return L.join("\n") + "\n";
}

function swiftRgb(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `SwiftUI.Color(.sRGB, red: ${r} / 255, green: ${g} / 255, blue: ${b} / 255, opacity: 1)`;
}

export function renderSwift(t) {
  const L = [];
  L.push(`// ${HEADER_NOTE}`);
  L.push("// UI Cozy Journey (spec 2026-12-28 §3). Tiền tố Cozy: chạy song song WordlyColors cũ tới Phase 2.");
  L.push("");
  L.push("import SwiftUI");
  L.push("");
  L.push("enum Cozy {");
  L.push("    enum Color {");
  for (const [n, v] of Object.entries(t.color)) L.push(`        static let ${camel(n)} = ${swiftRgb(v)}`);
  L.push("");
  L.push("        /// Theo khoá tokens.json, cho test và màn xem thử duyệt hết màu.");
  L.push("        static let all: [String: SwiftUI.Color] = [");
  for (const n of Object.keys(t.color)) L.push(`            "${n}": ${camel(n)},`);
  L.push("        ]");
  L.push("    }");
  L.push("");
  L.push("    /// Mã hex gốc, để test đối chiếu với design/tokens.json.");
  L.push("    enum ColorHex {");
  for (const [n, v] of Object.entries(t.color)) L.push(`        static let ${camel(n)} = "${v}"`);
  L.push("");
  L.push("        static let all: [String: String] = [");
  for (const [n, v] of Object.entries(t.color)) L.push(`            "${n}": "${v}",`);
  L.push("        ]");
  L.push("    }");
  L.push("");
  L.push("    enum Radius {");
  for (const [n, v] of Object.entries(t.radius)) L.push(`        static let ${camel(n)}: CGFloat = ${v}`);
  L.push("    }");
  L.push("");
  L.push("    enum Space {");
  for (const [n, v] of Object.entries(t.space)) L.push(`        static let ${/^\d/.test(n) ? `s${n}` : camel(n)}: CGFloat = ${v}`);
  L.push("    }");
  L.push("");
  L.push("    /// Bóng đặc: lệch xuống y điểm, không nhoè.");
  L.push("    enum Shadow {");
  for (const [n, s] of Object.entries(t.shadow)) {
    L.push(`        static let ${camel(n)}Y: CGFloat = ${s.y}`);
    L.push(`        static let ${camel(n)}Color = Color.${camel(s.color)}`);
  }
  L.push("    }");
  L.push("");
  L.push("    struct TextStyle {");
  L.push("        let font: String");
  L.push("        let weight: Int");
  L.push("        let size: CGFloat");
  L.push("        let lineHeight: CGFloat");
  L.push("        let letterSpacing: CGFloat");
  L.push("        let uppercase: Bool");
  L.push("    }");
  L.push("");
  L.push("    enum Typography {");
  for (const [n, s] of Object.entries(t.type)) {
    L.push(
      `        static let ${camel(n)} = TextStyle(font: "${s.font}", weight: ${s.weight}, size: ${s.size}, ` +
        `lineHeight: ${s.lineHeight}, letterSpacing: ${s.letterSpacing ?? 0}, uppercase: ${s.uppercase ? "true" : "false"})`,
    );
  }
  L.push("    }");
  L.push("}");
  return L.join("\n") + "\n";
}
