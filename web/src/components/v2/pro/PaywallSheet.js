"use client";

// P1 Paywall Cozy (spec §5.2) — sheet dùng chung mọi chỗ khoá khi UI_V2. Nghe cùng sự kiện LIMIT_EVENT
// với PaywallModal cũ (mọi 402 từ API, openPaywall(code, limit)). Luồng mua = useBuyWebPro (SePay có sẵn).
import { useEffect, useState } from "react";
import Link from "next/link";
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { useBuyWebPro } from "@/components/pro/useBuyWebPro";
import { LIMIT_EVENT } from "@/lib/web-client";
import { abuseCopy, formatDateVn, paywallCopy } from "@/lib/billing/pro-ui";
import { paywallBenefits } from "@/lib/billing/pro-view";
import { buttonVariant } from "@/lib/design/variants";
import { ROUTES } from "@/lib/routes";
import PlanPicker from "./PlanPicker";

const renewLink = buttonVariant({ tone: "butter", block: true });

export default function PaywallSheet({ prices, ready }) {
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    const onLimit = (e) => setDetail(e.detail || {});
    window.addEventListener(LIMIT_EVENT, onLimit);
    return () => window.removeEventListener(LIMIT_EVENT, onLimit);
  }, []);

  if (!detail) return null;
  const close = () => setDetail(null);

  // Pro chạm trần chống lạm dụng: chỉ báo, không có gói
  if (detail.abuse) {
    return (
      <BottomSheet onClose={close} ariaLabel="Đã dùng nhiều hôm nay">
        <div className="flex flex-col gap-4">
          <div style={{ paddingRight: 44 }}><SpeechBubble character="c-mochi">{abuseCopy}</SpeechBubble></div>
          {detail.error && <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{detail.error}</p>}
          <CozyButton tone="white" block onClick={close}>Đã hiểu</CozyButton>
        </div>
      </BottomSheet>
    );
  }
  // Tách ra để chỉ hỏi trạng thái gói khi sheet mở
  return <PaywallBody detail={detail} prices={prices} ready={ready} onClose={close} />;
}

function PaywallBody({ detail, prices, ready, onClose }) {
  const [plan, setPlan] = useState("year");
  const { status, busy, error, buy } = useBuyWebPro();
  const copy = paywallCopy(detail.code, detail.limit);
  const manage = Boolean(status?.pro);

  return (
    <BottomSheet onClose={onClose} ariaLabel="Wordly Pro">
      <div className="flex flex-col gap-4">
        {/* chừa chỗ nút đóng của sheet (góc phải trên) */}
        <div style={{ paddingRight: 44 }}>
          <SpeechBubble character="c-mochi-cheer">
            {manage ? "Bạn đang dùng Wordly Pro rồi nha!" : copy.title}
          </SpeechBubble>
        </div>
        {!manage && copy.hint && <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{copy.hint}</p>}

        <ul className="flex flex-col gap-2">
          {paywallBenefits(detail.code).map((b) => (
            <li key={b.key} className="flex items-center gap-3 cz-text-body">
              <Icon name={b.icon} size={28} />
              <span>{b.text}</span>
            </li>
          ))}
        </ul>

        {manage ? (
          <>
            <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
              {status.expires_at ? `Pro có hiệu lực đến ${formatDateVn(status.expires_at)}.` : "Pro không có hạn dùng."}
              {status.has_active_subscription ? " Đổi hoặc huỷ gói trong app iPhone." : ""}
            </p>
            {!status.has_active_subscription && (
              <Link href={ROUTES.pro} onClick={onClose} className={renewLink.className} style={renewLink.style}>
                Gia hạn thêm
              </Link>
            )}
          </>
        ) : (
          <>
            <PlanPicker prices={prices} value={plan} onChange={setPlan} />
            <CozyButton size="lg" block loading={busy} disabled={!ready} onClick={() => buy(plan)}>Tiếp tục</CozyButton>
            <p className="cz-text-body-soft text-center" style={{ color: "var(--cz-ink-soft)" }}>
              {ready ? "Trả trước, không tự gia hạn." : "Thanh toán trên web chưa mở. Thử lại sau nhé."}
            </p>
            {error && <p role="alert" className="cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
            <Link href={ROUTES.pro} onClick={onClose} className="cz-text-action text-center" style={{ color: "var(--cz-leaf-700)" }}>Xem so sánh Free và Pro</Link>
          </>
        )}
        <CozyButton tone="ghost" block onClick={onClose}>Để sau</CozyButton>
      </div>
    </BottomSheet>
  );
}
