"use client";

// Đơn chuyển khoản: tải lần đầu, rồi hỏi lại mỗi 3 giây khi còn chờ tiền (dừng khi paid/review/hết hạn).
// Dùng chung cho trang quét QR cũ và bản Cozy.
import { useCallback, useEffect, useState } from "react";
import { POLL_MS, checkoutPhase } from "@/lib/billing/pro-ui";

async function fetchOrder(id) {
  const res = await fetch(`/api/billing/web-orders/${id}`, { cache: "no-store" });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Không tải được đơn");
  return d;
}

export function useCheckout(id) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(
    () => fetchOrder(id).then((d) => { setData(d); setError(""); }, (e) => setError(e.message)),
    [id],
  );

  const phase = data ? checkoutPhase(data.order, now) : null;

  useEffect(() => {
    if (phase && phase !== "pending") return undefined;
    if (!phase) load();
    const t = setInterval(() => {
      setNow(new Date());
      load();
    }, POLL_MS);
    return () => clearInterval(t);
  }, [phase, load]);

  return { data, error, phase };
}
