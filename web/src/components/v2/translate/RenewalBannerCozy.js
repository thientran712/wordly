import Link from "next/link";
import Icon from "@/components/ui/cozy/Icon";
import { renewalNotice, renewalNoticeText } from "@/lib/billing/renewal-reminder";
import { ROUTES } from "@/lib/routes";

// RenewalBanner vẽ lại (spec §4.2): Pro mua trên web sắp hết hạn. Logic giữ ở renewal-reminder.js.
export default function RenewalBannerCozy({ status }) {
  const text = renewalNoticeText(renewalNotice(status));
  if (!text) return null;
  return (
    <Link
      href={ROUTES.pro}
      className="cz-press flex items-center gap-3 px-4 py-3"
      style={{ background: "var(--cz-butter-100)", color: "var(--cz-ink)", borderRadius: "var(--cz-radius-lg)", boxShadow: "var(--cz-shadow-chip)" }}
    >
      <Icon name="k-crown" size={28} />
      <span className="flex-1 min-w-0 cz-text-body"><b>Wordly Pro</b> · {text}</span>
      <span className="cz-text-action" style={{ color: "var(--cz-leaf-700)" }}>Gia hạn</span>
    </Link>
  );
}
