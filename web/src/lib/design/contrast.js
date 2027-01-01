// Kiểm tương phản các cặp chữ/nền khai báo trong design/tokens.json > pairs
// (spec 2026-12-28 §3.2). Dùng lại hàm WCAG ở lib/ui/contrast.js.
import { contrastRatio } from "../ui/contrast.js";

// WCAG 2.x AA. "large" = chữ ≥ 18px đậm (≈ 14pt bold) hoặc ≥ 24px thường.
export const MIN_RATIO = Object.freeze({ normal: 4.5, large: 3 });

/** Tỉ lệ tương phản của một cặp {fg, bg} theo tên token; màu không có → NaN. */
export function pairRatio(tokens, { fg, bg }) {
  const a = tokens.color[fg];
  const b = tokens.color[bg];
  if (!a || !b) return NaN;
  return contrastRatio(a, b);
}

/** Danh sách mô tả các cặp không đạt (rỗng = đạt hết). */
export function failingPairs(tokens) {
  const out = [];
  for (const p of tokens.pairs) {
    const r = pairRatio(tokens, p);
    const min = MIN_RATIO[p.text];
    if (!(r >= min)) {
      const shown = Number.isNaN(r) ? "màu không có" : r.toFixed(2);
      out.push(`${p.fg} trên ${p.bg} (${p.text}): ${shown} < ${min ?? "?"}`);
    }
  }
  return out;
}
