// Logic thuần cho hộp thoại (Modal): phím tắt, bẫy focus, nhãn — tách khỏi
// component để test bằng node:test. Hook React dùng các hàm này ở use-dialog.js.

/** Phần tử có thể nhận focus bằng Tab trong hộp thoại. */
export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=\"hidden\"])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "[contenteditable=\"true\"]",
  "[tabindex]",
].map((s) => `${s}:not([tabindex="-1"])`).join(",");

/**
 * Phím nhấn trong hộp thoại cần làm gì.
 * @returns {"close"|"trap"|null}
 */
export function dialogKeyAction(event, { closable }) {
  if (!event || event.isComposing) return null;
  if (event.key === "Escape" || event.key === "Esc") return closable ? "close" : null;
  if (event.key === "Tab") return "trap";
  return null;
}

/**
 * Khi nhấn Tab: phần tử cần chuyển focus tới để vòng trong hộp thoại.
 * null = để trình duyệt tự chuyển; "container" = không có gì focus được,
 * giữ focus ở chính hộp thoại.
 */
export function focusTrapTarget(focusables, active, shiftKey) {
  if (!focusables || focusables.length === 0) return "container";
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const idx = focusables.indexOf(active);
  if (idx === -1) return shiftKey ? last : first;
  if (!shiftKey && active === last) return first;
  if (shiftKey && active === first) return last;
  return null;
}

/** id cho aria-labelledby: id của tiêu đề, gán id dự phòng nếu chưa có. */
export function pickLabelId(heading, fallbackId) {
  if (!heading) return null;
  if (!heading.id) heading.id = fallbackId;
  return heading.id;
}
