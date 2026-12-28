"use client";

// /pro/checkout/[id] — quét VietQR, trang tự hỏi lại trạng thái mỗi 3 giây
// (spec 2026-12-03 §3, mockup màn 2–3). Không có nút "Tôi đã chuyển": webhook
// SePay tự xác nhận.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { POLL_MS, checkoutPhase, formatDateVn, formatVnd } from "@/lib/billing/pro-ui";

const PLAN_LABEL = { month: "Gói tháng", year: "Gói năm" };

function CopyRow({ label, value, copyValue, mono }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue ?? value);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {}
  };
  return (
    <div className="flex items-center gap-3 py-2.5" style={{ borderTop: "1px solid var(--divider)" }}>
      <span className="text-[13px] w-28 shrink-0" style={{ color: "var(--ink-soft)" }}>{label}</span>
      <span className={`flex-1 font-bold break-all ${mono ? "font-mono tracking-wide" : ""}`} style={{ color: "var(--ink)" }}>{value}</span>
      {copyValue !== false && (
        <Button variant="secondary" size="sm" icon={done ? Check : Copy} onClick={copy}>{done ? "Đã chép" : "Chép"}</Button>
      )}
    </div>
  );
}

async function fetchOrder(id) {
  const res = await fetch(`/api/billing/web-orders/${id}`, { cache: "no-store" });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Không tải được đơn");
  return d;
}

export default function CheckoutView({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(
    () => fetchOrder(id).then((d) => { setData(d); setError(""); }, (e) => setError(e.message)),
    [id],
  );

  const phase = data ? checkoutPhase(data.order, now) : null;

  // Tải lần đầu, rồi hỏi lại mỗi 3 giây khi còn chờ tiền (dừng khi paid/review/hết hạn)
  useEffect(() => {
    if (phase && phase !== "pending") return undefined;
    if (!phase) load();
    const t = setInterval(() => {
      setNow(new Date());
      load();
    }, POLL_MS);
    return () => clearInterval(t);
  }, [phase, load]);

  if (error && !data) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <p className="mb-4" style={{ color: "var(--ink)" }}>{error}</p>
        <Link href="/pro" className="font-semibold" style={{ color: "var(--electric-text)" }}>Về trang Wordly Pro</Link>
      </div>
    );
  }
  if (!data) {
    return <div className="flex justify-center py-24"><Loader2 className="animate-spin" style={{ color: "var(--ink-soft)" }} /></div>;
  }

  const { order, qr } = data;

  if (phase === "paid") {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <Card elevated padding="2rem" className="text-center">
          <div className="w-16 h-16 rounded-full mx-auto mb-3 grid place-items-center" style={{ background: "var(--electric)", color: "#fff" }}>
            <Check size={30} strokeWidth={3} />
          </div>
          <h1 className="text-2xl font-extrabold mb-1" style={{ color: "var(--ink)" }}>Đã mở Wordly Pro</h1>
          <ProUntil />
          <Link href="/" className="block">
            <Button size="lg" fullWidth>Về trang dịch</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold mb-1" style={{ color: "var(--ink)" }}>Quét mã để thanh toán</h1>
      <p className="mb-5" style={{ color: "var(--ink-soft)" }}>{PLAN_LABEL[order.plan]} · {formatVnd(order.amount)}</p>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] items-start">
        <Card elevated padding="1.25rem" className="text-center">
          {/* Ảnh do qr.sepay.vn tạo (số tiền + nội dung điền sẵn) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.url} alt={`Mã VietQR chuyển ${formatVnd(order.amount)}`} width={240} height={240}
            className="mx-auto rounded-2xl bg-white p-2" style={{ opacity: phase === "expired" ? 0.3 : 1 }} />
          <p className="text-[13px] mt-3" style={{ color: "var(--ink-soft)" }}>
            Mở app ngân hàng → Quét QR. Số tiền và nội dung đã điền sẵn.
          </p>
        </Card>

        <div className="grid gap-3.5">
          {phase === "pending" && (
            <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl font-semibold text-sm" role="status"
              style={{ background: "var(--sunshine-soft)", color: "var(--ink)" }}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0 animate-pulse" style={{ background: "var(--duo-yellow)" }} />
              Đang chờ tiền về… trang tự cập nhật
            </div>
          )}
          {phase === "review" && (
            <div className="px-3.5 py-3 rounded-xl text-sm" role="status" style={{ background: "var(--sunshine-soft)", color: "var(--ink)" }}>
              Đã nhận chuyển khoản nhưng số tiền chưa khớp. Wordly sẽ kiểm tra và mở Pro cho bạn; cần gấp thì liên hệ trang Hỗ trợ.
            </div>
          )}
          {phase === "expired" && (
            <div className="px-3.5 py-3 rounded-xl text-sm" role="status" style={{ background: "var(--hover-bg)", color: "var(--ink)" }}>
              Mã đã hết hạn giữ chỗ. Đã chuyển rồi thì Pro vẫn tự mở khi tiền về; chưa chuyển thì tạo mã mới.
            </div>
          )}

          <Card elevated padding="0.25rem 1rem">
            <CopyRow label="Ngân hàng" value={qr.bank} copyValue={false} />
            <CopyRow label="Số tài khoản" value={qr.account_number} />
            <CopyRow label="Chủ tài khoản" value={qr.account_name} copyValue={false} />
            <CopyRow label="Số tiền" value={formatVnd(order.amount)} copyValue={String(order.amount)} />
            <CopyRow label="Nội dung" value={order.transfer_content ?? order.ref_code} mono />
          </Card>
          <p className="text-[13px]" style={{ color: "var(--ink-soft)" }}>
            Chuyển tay thì giữ đúng nội dung để Pro tự mở. Mã giữ trong 30 phút.
          </p>
          <Link href="/pro" className="text-sm font-semibold" style={{ color: phase === "expired" ? "var(--electric-text)" : "var(--ink-soft)" }}>
            {phase === "expired" ? "Tạo mã mới" : "Đổi gói"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ProUntil() {
  const [until, setUntil] = useState("");
  useEffect(() => {
    fetch("/api/billing/status").then((r) => (r.ok ? r.json() : null))
      .then((s) => s?.expires_at && setUntil(formatDateVn(s.expires_at))).catch(() => {});
  }, []);
  return (
    <p className="mb-5" style={{ color: "var(--ink-soft)" }}>
      {until ? `Có hiệu lực đến ${until} trên web và iPhone.` : "Dùng được ngay trên web và iPhone."}
    </p>
  );
}
