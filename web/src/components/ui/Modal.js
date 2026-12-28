"use client";

import { X } from "lucide-react";
import { useDialog } from "@/lib/ui/use-dialog";

// Hộp thoại dùng chung. Cách đóng thống nhất: nút X, Esc, bấm ra nền mờ.
// Không truyền onClose = hộp bắt buộc (vd TermsGate) — không đóng được.
// aria-labelledby tự gắn vào tiêu đề h1–h3 đầu tiên; không có tiêu đề thì
// truyền ariaLabel.
export default function Modal({ onClose, maxWidth = "28rem", ariaLabel, children }) {
  const ref = useDialog({ onClose });
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "var(--overlay-bg)", backdropFilter: "blur(8px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className="rounded-2xl p-6 w-full max-h-[90vh] overflow-y-auto animate-slide-up relative outline-none"
        style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", boxShadow: "0 24px 64px rgba(0,0,0,0.4)", maxWidth }}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="absolute top-4 right-4 w-8 h-8 rounded-xl flex items-center justify-center transition-all active:scale-95 no-min-h"
            style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
