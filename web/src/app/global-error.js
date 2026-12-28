"use client"; // Error boundary bắt buộc là Client Component

import { useEffect } from "react";
import Link from "next/link";
import "./globals.css";
import { errorPageCopy } from "@/lib/ui/error-copy";

// Lỗi ngay ở root layout: trang này thay cả layout nên tự có <html>/<body>
// và tự áp theme (data-theme) — không có sidebar, font Jakarta.
export default function GlobalError({ error, retry, reset }) {
  useEffect(() => {
    console.error(error);
    try {
      const t = localStorage.getItem("wordly-theme");
      document.documentElement.setAttribute("data-theme", t === "light" ? "light" : "dark");
    } catch {
      // localStorage bị chặn — giữ theme tối mặc định.
    }
  }, [error]);

  const copy = errorPageCopy(error, {
    online: typeof navigator === "undefined" ? true : navigator.onLine,
  });
  const again = copy.reload ? () => window.location.reload() : retry || reset;

  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body>
        <title>Wordly · Đã có lỗi</title>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.25rem", fontFamily: "system-ui, sans-serif" }}>
          <div style={{ maxWidth: "24rem", width: "100%", textAlign: "center" }}>
            <h1 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "0.5rem", color: "var(--ink)" }}>{copy.title}</h1>
            <p style={{ fontSize: "0.875rem", marginBottom: "1.5rem", color: "var(--ink-soft)" }}>{copy.body}</p>
            <button
              type="button"
              onClick={again}
              style={{ width: "100%", padding: "0.75rem", borderRadius: "0.75rem", fontWeight: 600, background: "var(--electric)", color: "var(--on-electric)", border: "none", cursor: "pointer" }}
            >
              {copy.reload ? "Tải lại trang" : "Thử lại"}
            </button>
            <Link href="/" style={{ display: "block", marginTop: "0.75rem", fontSize: "0.875rem", fontWeight: 600, color: "var(--electric-text)" }}>
              Về trang chủ
            </Link>
            {copy.code && (
              <p style={{ fontSize: "0.75rem", marginTop: "1.25rem", color: "var(--ink-ghost)" }}>Mã lỗi: {copy.code}</p>
            )}
          </div>
        </main>
      </body>
    </html>
  );
}
