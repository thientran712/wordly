"use client";

// Hook dùng chung cho mọi hộp thoại: Esc để đóng, bẫy focus (Tab vòng trong
// hộp), trả focus về phần tử đã mở hộp khi đóng, tự gắn aria-labelledby vào
// tiêu đề đầu tiên. Logic thuần nằm ở dialog.js (có test).

import { useEffect, useId, useRef } from "react";
import { dialogKeyAction, focusTrapTarget, FOCUSABLE_SELECTOR, pickLabelId } from "./dialog.js";

// Nhiều hộp thoại chồng nhau: chỉ hộp trên cùng nhận phím.
const stack = [];

function focusables(root) {
  return Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0,
  );
}

/**
 * @param {{ open?: boolean, onClose?: () => void }} opts — onClose rỗng = hộp
 *   không cho đóng (Esc bị bỏ qua).
 * @returns ref gắn vào phần tử có role="dialog".
 */
export function useDialog({ open = true, onClose } = {}) {
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  const fallbackId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const node = ref.current;
    if (!node) return undefined;
    const opener = document.activeElement;
    const token = {};
    stack.push(token);

    const labelId = pickLabelId(node.querySelector("h1, h2, h3"), `dlg-${fallbackId}`);
    if (labelId && !node.hasAttribute("aria-label")) node.setAttribute("aria-labelledby", labelId);

    // Đưa focus vào hộp (giữ autoFocus nếu một ô đã tự nhận focus).
    if (!node.contains(document.activeElement)) {
      const items = focusables(node);
      const first = items.find((el) => el.getAttribute("aria-label") !== "Đóng") || items[0];
      (first || node).focus({ preventScroll: true });
    }

    const onKeyDown = (e) => {
      if (stack[stack.length - 1] !== token) return;
      const action = dialogKeyAction(e, { closable: typeof onCloseRef.current === "function" });
      if (action === "close") {
        e.preventDefault();
        onCloseRef.current();
      } else if (action === "trap") {
        const target = focusTrapTarget(focusables(node), document.activeElement, e.shiftKey);
        if (target) {
          e.preventDefault();
          (target === "container" ? node : target).focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const i = stack.indexOf(token);
      if (i !== -1) stack.splice(i, 1);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open, fallbackId]);

  return ref;
}
