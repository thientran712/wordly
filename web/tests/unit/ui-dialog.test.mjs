import test from "node:test";
import assert from "node:assert/strict";
import { dialogKeyAction, focusTrapTarget, FOCUSABLE_SELECTOR, pickLabelId } from "../../src/lib/ui/dialog.js";

const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };

test("dialogKeyAction: Esc đóng khi cho phép đóng, Tab bẫy focus, phím khác bỏ qua", () => {
  assert.equal(dialogKeyAction({ key: "Escape" }, { closable: true }), "close");
  assert.equal(dialogKeyAction({ key: "Esc" }, { closable: true }), "close");
  assert.equal(dialogKeyAction({ key: "Escape" }, { closable: false }), null);
  assert.equal(dialogKeyAction({ key: "Tab" }, { closable: false }), "trap");
  assert.equal(dialogKeyAction({ key: "Enter" }, { closable: true }), null);
  // Esc đang gõ chữ Việt (IME) thì không đóng hộp thoại
  assert.equal(dialogKeyAction({ key: "Escape", isComposing: true }, { closable: true }), null);
});

test("focusTrapTarget: Tab ở phần tử cuối quay về đầu, Shift+Tab ở đầu sang cuối", () => {
  assert.equal(focusTrapTarget([a, b, c], c, false), a);
  assert.equal(focusTrapTarget([a, b, c], a, true), c);
});

test("focusTrapTarget: ở giữa thì để trình duyệt tự xử lý (null)", () => {
  assert.equal(focusTrapTarget([a, b, c], b, false), null);
  assert.equal(focusTrapTarget([a, b, c], b, true), null);
});

test("focusTrapTarget: focus đang ở ngoài hộp → kéo về đầu (hoặc cuối nếu Shift)", () => {
  const outside = { id: "x" };
  assert.equal(focusTrapTarget([a, b, c], outside, false), a);
  assert.equal(focusTrapTarget([a, b, c], outside, true), c);
});

test("focusTrapTarget: không có phần tử focus được → trả 'container' để giữ focus trong hộp", () => {
  assert.equal(focusTrapTarget([], a, false), "container");
});

test("FOCUSABLE_SELECTOR gồm nút, link, input và bỏ phần tử disabled / tabindex=-1", () => {
  for (const s of ["a[href]", "button:not([disabled])", "input:not([disabled])", "textarea:not([disabled])", "select:not([disabled])"]) {
    assert.ok(FOCUSABLE_SELECTOR.includes(s), s);
  }
  assert.ok(FOCUSABLE_SELECTOR.includes(':not([tabindex="-1"])'));
});

test("pickLabelId: dùng id tiêu đề đầu tiên, gán id mới nếu tiêu đề chưa có", () => {
  const h = { id: "" };
  assert.equal(pickLabelId(h, "gen-1"), "gen-1");
  assert.equal(h.id, "gen-1");
  const h2 = { id: "co-san" };
  assert.equal(pickLabelId(h2, "gen-2"), "co-san");
  assert.equal(pickLabelId(null, "gen-3"), null);
});
