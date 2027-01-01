"use client";

// P3 thanh toán chuyển khoản Cozy (spec §5.4): giữ nguyên luồng cũ (useCheckout hỏi lại mỗi 3 giây,
// webhook SePay tự xác nhận, không có nút "Tôi đã chuyển"), vẽ lại + màn ăn mừng khi tiền về.
import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import ListState from "@/components/ui/cozy/ListState";
import { useCheckout } from "@/components/pro/useCheckout";
import { buttonVariant } from "@/lib/design/variants";
import { formatDateVn, formatVnd } from "@/lib/billing/pro-ui";
import { ROUTES } from "@/lib/routes";
import Confetti from "./Confetti";

const PLAN_LABEL = { month: "Gói tháng", year: "Gói năm" };
const soft = { color: "var(--cz-ink-soft)" };
const homeLink = buttonVariant({ size: "lg", block: true });

export default function CheckoutCozy({ id }) {
  const { data, error, phase } = useCheckout(id);

  if (error && !data) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-12">
        <SpeechBubble character="c-mochi">{error}</SpeechBubble>
        <Link href={ROUTES.pro} className="cz-text-action" style={{ color: "var(--cz-leaf-700)" }}>Về trang Wordly Pro</Link>
      </div>
    );
  }
  if (!data) return <div className="mx-auto max-w-md px-4 py-12"><ListState state="loading" title="Đang tải đơn…" /></div>;
  if (phase === "paid") return <Celebrate />;

  const { order, qr } = data;
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
      <div>
        <h1 className="cz-text-title-1">Quét mã để thanh toán</h1>
        <p className="cz-text-body-soft" style={soft}>{PLAN_LABEL[order.plan]} · {formatVnd(order.amount)}</p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card padding={20} className="text-center">
          {/* Ảnh do qr.sepay.vn tạo (số tiền + nội dung điền sẵn) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.url} alt={`Mã VietQR chuyển ${formatVnd(order.amount)}`} width={240} height={240}
            className="mx-auto bg-white p-2" style={{ borderRadius: "var(--cz-radius-lg)", opacity: phase === "expired" ? 0.3 : 1 }} />
          <p className="cz-text-body-soft mt-3" style={soft}>Mở app ngân hàng → Quét QR. Số tiền và nội dung đã điền sẵn.</p>
        </Card>

        <div className="flex flex-col gap-3">
          <PhaseNote phase={phase} />
          <Card padding="4px 16px">
            <CopyRow label="Ngân hàng" value={qr.bank} copyValue={false} />
            <CopyRow label="Số tài khoản" value={qr.account_number} />
            <CopyRow label="Chủ tài khoản" value={qr.account_name} copyValue={false} />
            <CopyRow label="Số tiền" value={formatVnd(order.amount)} copyValue={String(order.amount)} />
            <CopyRow label="Nội dung" value={order.transfer_content ?? order.ref_code} mono />
          </Card>
          <p className="cz-text-body-soft" style={soft}>Chuyển tay thì giữ đúng nội dung để Pro tự mở. Mã giữ trong 30 phút.</p>
          <Link href={ROUTES.pro} className="cz-text-action" style={{ color: phase === "expired" ? "var(--cz-leaf-700)" : "var(--cz-ink-soft)" }}>
            {phase === "expired" ? "Tạo mã mới" : "Đổi gói"}
          </Link>
        </div>
      </div>
    </div>
  );
}

const NOTE = {
  pending: { bg: "var(--cz-butter-100)", text: "Đang chờ tiền về… trang tự cập nhật", dot: true },
  review: { bg: "var(--cz-butter-100)", text: "Đã nhận chuyển khoản nhưng số tiền chưa khớp. Wordly sẽ kiểm tra và mở Pro cho bạn; cần gấp thì liên hệ trang Hỗ trợ." },
  expired: { bg: "var(--cz-line)", text: "Mã đã hết hạn giữ chỗ. Đã chuyển rồi thì Pro vẫn tự mở khi tiền về; chưa chuyển thì tạo mã mới." },
};

function PhaseNote({ phase }) {
  const n = NOTE[phase];
  if (!n) return null;
  return (
    <div role="status" className="flex items-center gap-2.5 cz-text-body" style={{ background: n.bg, borderRadius: "var(--cz-radius-md)", padding: "12px 14px" }}>
      {n.dot && <span className="cz-anim-pulse h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: "var(--cz-butter-600)" }} />}
      {n.text}
    </div>
  );
}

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
    <div className="flex items-center gap-3 py-2.5" style={{ borderTop: "2px solid var(--cz-line)" }}>
      {/* Nhãn trên, giá trị dưới: số tài khoản/nội dung không bị ngắt giữa dãy số trên màn hẹp */}
      <div className="min-w-0 flex-1">
        <p className="cz-text-body-soft" style={soft}>{label}</p>
        <p className={`font-extrabold [overflow-wrap:anywhere] ${mono ? "font-mono tracking-wide" : ""}`}>{value}</p>
      </div>
      {copyValue !== false && (
        <CozyButton tone="white" icon={done ? "k-check" : "k-copy"} onClick={copy} aria-label={`Chép ${label.toLowerCase()}`}>
          {done ? "Đã chép" : "Chép"}
        </CozyButton>
      )}
    </div>
  );
}

// Màn ăn mừng (spec §5.4): Mochi reo + hoa giấy, báo hạn dùng mới.
function Celebrate() {
  const [until, setUntil] = useState("");
  useEffect(() => {
    fetch("/api/billing/status").then((r) => (r.ok ? r.json() : null))
      .then((s) => s?.expires_at && setUntil(formatDateVn(s.expires_at))).catch(() => {});
  }, []);
  return (
    <div className="relative mx-auto max-w-md px-4 py-10">
      <Confetti />
      <Card padding={24} className="relative flex flex-col items-center gap-3 text-center">
        <Icon name="c-mochi-cheer" size={120} className="cz-anim-bob" />
        <h1 className="cz-text-title-1">Chào mừng tới Wordly Pro!</h1>
        <p className="cz-text-body" style={soft}>
          {until ? `Có hiệu lực đến ${until} trên web và iPhone.` : "Dùng được ngay trên web và iPhone."}
        </p>
        <Link href={ROUTES.translate} className={homeLink.className} style={homeLink.style}>Bắt đầu học</Link>
      </Card>
    </div>
  );
}
