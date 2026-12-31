"use client";

import Link from "next/link";
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { ROUTES } from "@/lib/routes";

// Khách bấm tab cần tài khoản (spec §4.0): mời đăng nhập, không văng sang /login.
// Tab Hành trình: vẫn cho thử Luyện nói tự do (/speak công khai).
const LINES = {
  journey: "Hành trình lưu tiến độ theo tài khoản. Đăng nhập để bắt đầu nha!",
  review: "Sổ từ và tin nhắn ôn cần tài khoản để nhớ từ bạn đã lưu.",
  arena: "Đăng nhập để vào giải đấu cùng mọi người nhé.",
  me: "Đăng nhập để xem hồ sơ và cài đặt của bạn.",
  save: "Đăng nhập để lưu từ vào Sổ từ và được nhắc ôn nha!",
};

export default function GuestInvite({ tab, onClose }) {
  const open = Boolean(tab);
  return (
    <BottomSheet open={open} onClose={onClose} ariaLabel="Mời đăng nhập">
      {open && (
        <div className="flex flex-col gap-4 pt-2 pb-2">
          <SpeechBubble character="c-mochi" animate>{LINES[tab] ?? LINES.me}</SpeechBubble>
          <Link href={ROUTES.login} className="cz-btn cz-press cz-text-title-3" style={btn("var(--cz-leaf-600)", "#fff", "var(--cz-leaf-700)")}>
            Đăng nhập
          </Link>
          <Link href={ROUTES.signup} className="cz-btn cz-press cz-text-title-3" style={btn("var(--cz-card)", "var(--cz-ink)", "var(--cz-line-2)", true)}>
            Tạo tài khoản miễn phí
          </Link>
          {tab === "journey" && (
            <Link href={ROUTES.speak} onClick={onClose} className="cz-text-body text-center underline" style={{ color: "var(--cz-leaf-700)" }}>
              Thử Luyện nói tự do không cần tài khoản
            </Link>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

function btn(bg, color, shadow, bordered = false) {
  return {
    background: bg, color, minHeight: 52, boxShadow: `0 5px 0 ${shadow}`,
    border: bordered ? "2px solid var(--cz-line-2)" : "none", textDecoration: "none",
  };
}
