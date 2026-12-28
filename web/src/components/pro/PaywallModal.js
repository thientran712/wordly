"use client";

// Paywall dùng chung (spec 2026-12-03 §3, mockup màn 4): mọi 402 từ API phát
// sự kiện LIMIT_EVENT (lib/web-client.js) → mở ở đây với tiêu đề theo mã.
// Trang khác muốn mở chủ động (bấm ổ khoá) thì gọi openPaywall(code, limit).
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { LIMIT_EVENT } from "@/lib/web-client";
import { paywallCopy, formatVnd } from "@/lib/billing/pro-ui";

const BENEFITS = ["Lưu từ không giới hạn", "Dịch câu, ảnh, giọng nói không giới hạn", "Tra từ điển chi tiết không giới hạn"];

export function openPaywall(code, limit) {
  window.dispatchEvent(new CustomEvent(LIMIT_EVENT, { detail: { code, limit } }));
}

// monthPrice: giá gói tháng từ cấu hình server (root layout đọc webProConfig).
export default function PaywallModal({ monthPrice }) {
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    const onLimit = (e) => setDetail(e.detail || {});
    window.addEventListener(LIMIT_EVENT, onLimit);
    return () => window.removeEventListener(LIMIT_EVENT, onLimit);
  }, []);

  if (!detail) return null;
  const close = () => setDetail(null);

  // Pro chạm trần chống lạm dụng: chỉ báo, không mời nâng cấp
  if (detail.abuse) {
    return (
      <Modal onClose={close}>
        <p className="pr-8 mb-5" style={{ color: "var(--ink)" }}>{detail.error}</p>
        <Button variant="secondary" fullWidth onClick={close}>Đã hiểu</Button>
      </Modal>
    );
  }

  const copy = paywallCopy(detail.code, detail.limit);
  return (
    <Modal onClose={close}>
      <Badge tone="pro">PRO</Badge>
      <h2 className="text-2xl font-extrabold mt-2.5 mb-1.5 pr-8" style={{ color: "var(--ink)" }}>{copy.title}</h2>
      {copy.hint && <p className="text-[13px] mb-4" style={{ color: "var(--ink-soft)" }}>{copy.hint}</p>}
      <ul className="grid gap-2.5 mb-5 mt-3">
        {BENEFITS.map((b) => (
          <li key={b} className="flex gap-2.5 items-start" style={{ color: "var(--ink)" }}>
            <Check size={18} strokeWidth={3} className="shrink-0 mt-0.5" style={{ color: "var(--electric-text)" }} />
            <span>{b}</span>
          </li>
        ))}
      </ul>
      <Link href="/pro" onClick={close} className="block">
        <Button size="lg" fullWidth>{monthPrice ? `Xem gói Pro · từ ${formatVnd(monthPrice)}` : "Xem gói Pro"}</Button>
      </Link>
      <Button variant="ghost" fullWidth className="mt-1.5" onClick={close}>Để sau</Button>
    </Modal>
  );
}
