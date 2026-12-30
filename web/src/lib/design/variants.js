// Hàm thuần chọn biến thể cho component Cozy dùng chung (spec 2026-12-28 §3.4–3.5).
// Component ở components/ui/cozy/ chỉ ráp JSX từ kết quả các hàm này.
// Mỗi lựa chọn màu trả kèm `contrastPair` (tên token) để test đối chiếu với
// bảng tương phản trong tokens.json.

const v = (name) => `var(--cz-${name})`;

// ── CozyButton ───────────────────────────────────────────────────────────────
// primary: nền leaf-600 + chữ trắng (chỉ đạt AA cho chữ lớn → cỡ ≥ 18px đậm).
// Nút màu phụ: nền màu gốc + chữ ink. white: thẻ trắng. ghost: không nền.
const TONES = {
  primary: { bg: "leaf-600", fg: "card", shadow: "leaf-700", text: "large" },
  sky: { bg: "sky", fg: "ink", shadow: "sky-600", text: "normal" },
  mint: { bg: "mint", fg: "ink", shadow: "mint-600", text: "normal" },
  lilac: { bg: "lilac", fg: "ink", shadow: "lilac-600", text: "normal" },
  butter: { bg: "butter", fg: "ink", shadow: "butter-600", text: "normal" },
  coral: { bg: "coral", fg: "ink", shadow: "coral-600", text: "normal" },
  white: { bg: "card", fg: "ink", shadow: "line-2", text: "normal" },
  ghost: { bg: null, fg: "leaf-700", shadow: null, text: "normal", on: "card" },
};
export const BUTTON_TONES = Object.freeze(Object.keys(TONES));

const SIZES = {
  md: { minHeight: 48, fontSize: 18, padding: "10px 18px", iconSize: 24 },
  lg: { minHeight: 56, fontSize: 20, padding: "12px 22px", iconSize: 28 },
};

export function buttonVariant({ tone = "primary", size = "md", disabled = false, loading = false, block = false } = {}) {
  const t = TONES[tone];
  if (!t) throw new Error(`CozyButton: tone không có "${tone}"`);
  const s = SIZES[size];
  if (!s) throw new Error(`CozyButton: size không có "${size}"`);
  const off = disabled || loading;
  return {
    className: ["cz-btn", off ? null : "cz-press", block ? "w-full" : null].filter(Boolean).join(" "),
    style: {
      background: t.bg ? v(t.bg) : "transparent",
      color: v(t.fg),
      boxShadow: t.shadow ? `0 5px 0 ${v(t.shadow)}` : "none",
      minHeight: s.minHeight,
      fontSize: s.fontSize,
      fontWeight: 800,
      padding: s.padding,
      opacity: disabled && !loading ? 0.5 : 1,
    },
    iconSize: s.iconSize,
    disabled: off,
    "aria-busy": loading ? true : undefined,
    contrastPair: { fg: t.fg, bg: t.bg ?? t.on, text: t.text },
  };
}

// ── IconButton ───────────────────────────────────────────────────────────────
const MIN_TOUCH = 44;

export function iconButtonProps({ label, size = MIN_TOUCH } = {}) {
  if (typeof label !== "string" || !label.trim()) {
    throw new Error("IconButton: bắt buộc có label (aria-label) — nút chỉ có icon");
  }
  const box = Math.max(MIN_TOUCH, size);
  return { "aria-label": label, style: { width: box, height: box } };
}

// ── CefrTag ──────────────────────────────────────────────────────────────────
// Màu theo mockup (A nâu nhạt, B1 trời, B2 oải hương, C bơ) nhưng chữ dùng ink:
// chữ -600 trên nền -100 của mockup chỉ ~2,5:1, không đọc được ở cỡ 11px.
const CEFR = {
  A1: { tone: "sand", name: "Sơ cấp" },
  A2: { tone: "sand", name: "Sơ cấp" },
  B1: { tone: "sky", name: "Trung cấp" },
  B2: { tone: "lilac", name: "Trung cao" },
  C1: { tone: "butter", name: "Cao cấp" },
  C2: { tone: "butter", name: "Thành thạo" },
};

export function cefrTone(level) {
  const key = typeof level === "string" ? level.trim().toUpperCase() : "";
  const hit = CEFR[key];
  const tone = hit ? hit.tone : "neutral";
  const bgToken = hit ? hit.tone : "line";
  return {
    tone,
    label: hit ? key : null,
    name: hit ? hit.name : null,
    bg: v(bgToken),
    fg: v("ink"),
    contrastPair: { fg: "ink", bg: bgToken, text: "normal" },
  };
}

// ── MemoryBar ────────────────────────────────────────────────────────────────
// 5 vạch ≈ thang ôn [1,3,7,14,30,90] ngày: mỗi lần ôn đúng thêm một vạch.
// Vừa quên (relearning) thì lùi 2 vạch để người học thấy từ đang "mờ" đi.
export const MEMORY_MAX = 5;

export function memoryBars(reviewCount, state) {
  const n = Number.isFinite(reviewCount) ? Math.floor(reviewCount) : 0;
  const bars = Math.min(MEMORY_MAX, Math.max(0, n));
  return state === "relearning" ? Math.max(0, bars - 2) : bars;
}

// ── ProgressBar ──────────────────────────────────────────────────────────────
/** Phần trăm (0–100, làm tròn 2 số lẻ). max ≤ 0 hoặc giá trị lạ → 0. */
export function progressWidth(value, max) {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return Math.round(pct * 100) / 100;
}

// ── Chuyển động ──────────────────────────────────────────────────────────────
// Class định nghĩa ở app/cozy.css; tất cả tắt khi prefers-reduced-motion.
export const ANIMATIONS = Object.freeze(["bob", "toast-in", "pulse"]);

export function reducedMotionClass(name) {
  if (!ANIMATIONS.includes(name)) throw new Error(`Hoạt ảnh không có: ${name}`);
  return `cz-anim-${name}`;
}
