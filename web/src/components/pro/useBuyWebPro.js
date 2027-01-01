"use client";

// Trạng thái gói + tạo đơn chuyển khoản (POST /api/billing/web-orders) rồi sang trang quét QR.
// Dùng chung cho /pro cũ (ProPlans), /pro Cozy và paywall Cozy.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/routes";

export function useBuyWebPro() {
  const router = useRouter();
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/billing/status").then((r) => (r.ok ? r.json() : null)).then(setStatus).catch(() => {});
  }, []);

  const buy = async (plan) => {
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
      router.push(ROUTES.proCheckout(d.order.id));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return { status, busy, error, buy };
}
