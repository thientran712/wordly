"use client";

import Link from "next/link";
import { AlertTriangle, SearchX, WifiOff } from "lucide-react";

// Khung chung cho trang lỗi / 404 (tiếng Việt, theo theme hiện tại).
export default function ErrorView({ kind = "error", title, body, code, onRetry, retryLabel = "Thử lại" }) {
  const Icon = kind === "not-found" ? SearchX : kind === "offline" ? WifiOff : AlertTriangle;
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-5 py-12">
      <div className="max-w-sm w-full text-center">
        <span
          className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center"
          style={{ background: "var(--hover-bg)", color: kind === "not-found" ? "var(--ink-soft)" : "var(--orange-text)" }}
          aria-hidden="true"
        >
          <Icon size={26} />
        </span>
        <h1 className="text-xl font-extrabold mb-2" style={{ color: "var(--ink)" }}>{title}</h1>
        <p className="text-sm mb-6" style={{ color: "var(--ink-soft)" }}>{body}</p>
        <div className="flex flex-col gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="w-full py-3 rounded-xl font-semibold text-sm active:scale-95 transition-all"
              style={{ background: "var(--electric)", color: "var(--on-electric)" }}
            >
              {retryLabel}
            </button>
          )}
          <Link
            href="/"
            className="w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: "var(--hover-bg)", color: "var(--ink)", border: "1px solid var(--card-border)" }}
          >
            Về trang chủ
          </Link>
        </div>
        {code && (
          <p className="text-xs mt-5" style={{ color: "var(--ink-ghost)" }}>
            Mã lỗi: <span className="font-mono">{code}</span>
          </p>
        )}
      </div>
    </main>
  );
}
