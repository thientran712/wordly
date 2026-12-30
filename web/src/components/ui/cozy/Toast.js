"use client";

import Icon from "./Icon";

// Toast Cozy (spec §3.5): trượt lên (tắt khi Giảm chuyển động), có nút hoàn tác
// khi xoá. role="status" để trình đọc màn hình đọc mà không cướp focus.
export default function Toast({ icon = "k-check", children, actionLabel, onAction }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="cz-anim-toast-in inline-flex items-center"
      style={{
        gap: 8,
        background: "var(--cz-card)",
        color: "var(--cz-ink)",
        borderRadius: "var(--cz-radius-pill)",
        padding: "4px 6px 4px 4px",
        boxShadow: "0 4px 0 var(--cz-line-2), 0 10px 20px -8px rgba(120,70,40,.3)",
        font: '800 15px/1.55 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif',
      }}
    >
      <Icon name={icon} size={28} />
      <span style={{ paddingRight: actionLabel ? 0 : 8 }}>{children}</span>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="cz-press inline-flex items-center"
          style={{
            gap: 4,
            minHeight: 36,
            border: "none",
            cursor: "pointer",
            borderRadius: "var(--cz-radius-pill)",
            background: "var(--cz-sky-100)",
            color: "var(--cz-ink)",
            padding: "2px 12px 2px 4px",
            font: "inherit",
          }}
        >
          <Icon name="k-undo" size={24} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
