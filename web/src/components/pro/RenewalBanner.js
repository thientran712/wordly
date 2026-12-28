"use client";

// Thanh nhắc gia hạn Pro mua trên web (≤ 3 ngày trước khi hết) — gói chuyển
// khoản không tự gia hạn. Logic: lib/billing/renewal-reminder.js.
import Link from "next/link";
import { Crown } from "lucide-react";
import { renewalNotice, renewalNoticeText } from "@/lib/billing/renewal-reminder";

export default function RenewalBanner({ status }) {
  const text = renewalNoticeText(renewalNotice(status));
  if (!text) return null;
  return (
    <Link
      href="/pro"
      className="flex items-center gap-3 rounded-2xl px-4 py-3 mb-4"
      style={{ background: "var(--hover-bg)", color: "var(--ink)" }}
    >
      <Crown size={18} className="shrink-0" style={{ color: "var(--orange-text)" }} />
      <span className="flex-1 min-w-0 text-sm">
        <span className="font-bold">Wordly Pro</span> · {text}
      </span>
      <span className="text-sm font-bold shrink-0" style={{ color: "var(--electric-text)" }}>Gia hạn</span>
    </Link>
  );
}
