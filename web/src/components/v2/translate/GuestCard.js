import Link from "next/link";
import Card from "@/components/ui/cozy/Card";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { ROUTES } from "@/lib/routes";

// Khách (spec §4.2): vẫn dịch/tra như hiện nay; thẻ mời đăng ký thay GuestBanner cũ (cùng nội dung).
export default function GuestCard() {
  return (
    <Card className="flex flex-col gap-3" style={{ background: "var(--cz-leaf-100)" }}>
      <SpeechBubble character="c-mochi">Đăng ký để lưu từ, ôn bằng quiz và được nhắc ôn trên iPhone nha!</SpeechBubble>
      <div className="flex gap-2">
        <Link href={ROUTES.signup} className="cz-btn cz-press flex-1 cz-text-action" style={{ background: "var(--cz-leaf-600)", color: "#fff", boxShadow: "0 4px 0 var(--cz-leaf-700)", minHeight: 48 }}>
          Đăng ký miễn phí
        </Link>
        <Link href={ROUTES.login} className="cz-btn cz-press flex-1 cz-text-action" style={{ background: "var(--cz-card)", color: "var(--cz-ink)", boxShadow: "0 4px 0 var(--cz-line-2)", minHeight: 48 }}>
          Đăng nhập
        </Link>
      </div>
    </Card>
  );
}
