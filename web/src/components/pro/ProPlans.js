"use client";

// /pro — chọn gói Wordly Pro trên web (spec 2026-12-03 §3, mockup màn 1).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PlanCard from "@/components/pro/PlanCard";
import { formatVnd, yearlySavingsPercent, monthlyEquivalent, formatDateVn } from "@/lib/billing/pro-ui";

export const PRO_BENEFITS = [
  "Lưu từ không giới hạn",
  "Dịch câu, ảnh, giọng nói không giới hạn",
  "Tra từ điển chi tiết không giới hạn",
  "Tối đa 10 khung giờ nhắc ôn mỗi ngày",
  "Không quảng cáo trên app iPhone",
];

export default function ProPlans({ prices, ready }) {
  const router = useRouter();
  const [plan, setPlan] = useState("year");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/billing/status").then((r) => (r.ok ? r.json() : null)).then(setStatus).catch(() => {});
  }, []);

  const savings = yearlySavingsPercent(prices.month, prices.year);
  const price = formatVnd(prices[plan]);
  const appleRenewing = status?.has_active_subscription;

  const buy = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/billing/web-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Không tạo được mã thanh toán, thử lại sau.");
      router.push(`/pro/checkout/${d.order.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] items-start">
        <div>
          <Badge tone="pro">PRO</Badge>
          <h1 className="text-2xl font-extrabold mt-3 mb-1" style={{ color: "var(--ink)" }}>Học không giới hạn với Wordly Pro</h1>
          <p className="mb-5" style={{ color: "var(--ink-soft)" }}>Dùng chung tài khoản với app iPhone.</p>
          <ul className="grid gap-2.5">
            {PRO_BENEFITS.map((b) => (
              <li key={b} className="flex gap-2.5 items-start" style={{ color: "var(--ink)" }}>
                <Check size={18} strokeWidth={3} className="shrink-0 mt-0.5" style={{ color: "var(--electric-text)" }} />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <Card elevated padding="1rem">
          {status?.pro && (
            <p className="text-sm font-semibold mb-3" style={{ color: "var(--grass-text)" }}>
              Bạn đang dùng Wordly Pro đến {formatDateVn(status.expires_at)}. Mua thêm sẽ cộng nối thời gian.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2 mb-4">
            <PlanCard
              title="Gói năm"
              price={formatVnd(prices.year)}
              detail={`12 tháng · ≈ ${formatVnd(monthlyEquivalent(prices.year))}/tháng`}
              badge={savings > 0 ? `Tiết kiệm ${savings}%` : null}
              selected={plan === "year"}
              onSelect={() => setPlan("year")}
            />
            <PlanCard
              title="Gói tháng"
              price={formatVnd(prices.month)}
              detail="1 tháng"
              selected={plan === "month"}
              onSelect={() => setPlan("month")}
            />
          </div>
          {appleRenewing ? (
            <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
              Bạn đang dùng gói tự gia hạn qua Apple. Đổi hoặc huỷ gói trong app iPhone.
            </p>
          ) : (
            <>
              <Button size="lg" fullWidth onClick={buy} disabled={busy || !ready}>
                {busy && <Loader2 size={18} className="animate-spin" />}
                {plan === "year" ? "Mua gói năm" : "Mua gói tháng"} · {price}
              </Button>
              <p className="text-[13px] text-center mt-2.5" style={{ color: "var(--ink-soft)" }}>
                {ready ? "Trả một lần bằng chuyển khoản, không tự gia hạn." : "Thanh toán trên web chưa mở. Thử lại sau nhé."}
              </p>
            </>
          )}
          {error && <p role="alert" className="text-sm mt-3" style={{ color: "var(--error-text)" }}>{error}</p>}
        </Card>
      </div>
    </div>
  );
}
