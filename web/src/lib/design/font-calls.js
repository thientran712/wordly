// Đọc tham số của lời gọi next/font trong mã nguồn (vd `Baloo_2({ ... })`).
// next/font bắt tham số là literal viết thẳng, nên test đối chiếu
// lib/design/fonts.js với design/tokens.json bằng cách đọc chữ, không import.
// Chỉ hỗ trợ dạng dùng trong fonts.js: chuỗi, mảng chuỗi.

const CALL = /\b([A-Z][A-Za-z0-9_]*)\(\{([^}]*)\}\)/g;
const PROP = /(\w+)\s*:\s*(\[[^\]]*\]|"[^"]*"|'[^']*')/g;
const STR = /"([^"]*)"|'([^']*)'/g;

const strings = (s) => [...s.matchAll(STR)].map((m) => m[1] ?? m[2]);

/** { TênHàm: { prop: string | string[] } } */
export function parseFontCalls(source) {
  const out = {};
  for (const [, fn, body] of source.matchAll(CALL)) {
    const opts = {};
    for (const [, key, raw] of body.matchAll(PROP)) {
      opts[key] = raw.startsWith("[") ? strings(raw) : strings(raw)[0];
    }
    out[fn] = opts;
  }
  return out;
}
