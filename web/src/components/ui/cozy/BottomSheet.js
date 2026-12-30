"use client";

import { useDialog } from "@/lib/ui/use-dialog";
import IconButton from "./IconButton";

// Sheet dưới Cozy (spec §3.5). Bọc useDialog hiện có để giữ đúng hành vi đã sửa
// ở #100: Esc đóng, bẫy focus, trả focus, aria-labelledby tự gắn vào tiêu đề;
// nút đóng có aria-label. Không truyền onClose = sheet bắt buộc (không đóng được).
export default function BottomSheet({ open = true, onClose, ariaLabel, children }) {
  const ref = useDialog({ open, onClose });
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center"
      style={{ background: "rgba(74,58,53,.35)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className="cz-anim-toast-in relative w-full outline-none overflow-y-auto"
        style={{
          maxWidth: 560,
          maxHeight: "88vh",
          background: "var(--cz-card)",
          color: "var(--cz-ink)",
          borderRadius: "var(--cz-radius-xl) var(--cz-radius-xl) 0 0",
          padding: "12px 16px calc(16px + env(safe-area-inset-bottom))",
          boxShadow: "0 -6px 0 var(--cz-line-2)",
        }}
      >
        <div aria-hidden="true" style={{ width: 44, height: 5, borderRadius: 9, background: "var(--cz-line-2)", margin: "0 auto 8px" }} />
        {onClose && (
          <IconButton icon="k-close" label="Đóng" onClick={onClose} className="absolute" style={{ top: 10, right: 12, boxShadow: "none", background: "var(--cz-bg)" }} />
        )}
        {children}
      </div>
    </div>
  );
}
