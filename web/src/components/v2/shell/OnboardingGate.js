"use client";

// Cổng Điều khoản + Chọn mục tiêu (lát F) — thay TermsGate cũ trong V2Root. Không có đường bỏ qua:
// Điều khoản chỉ có Đồng ý / Không đồng ý (→ đăng xuất); mục tiêu phải chọn rồi mới vào app.
import { usePathname } from "next/navigation";
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import LegalSentence from "@/components/auth/LegalSentence";
import GoalPicker from "@/components/v2/goal/GoalPicker";
import { useDialog } from "@/lib/ui/use-dialog";
import { TERMS_POINTS } from "@/lib/legal/terms-gate";
import useOnboardingGate from "./useOnboardingGate";

const POINT_ICONS = ["k-user", "k-book", "k-bell", "k-lock"];

export default function OnboardingGate() {
  const pathname = usePathname();
  const { step, profile, declined, isSaving, error, accept, signOut, decline, undoDecline, goalSaved, openTerms } = useOnboardingGate(pathname);

  if (step === "terms") {
    return (
      <BottomSheet ariaLabel="Wordly cập nhật Điều khoản">
        {declined ? (
          <div className="flex flex-col gap-3 pt-2">
            <h2 className="cz-text-title-2">Không đồng ý thì chưa dùng được Wordly</h2>
            <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Đăng xuất thì dữ liệu vẫn giữ, lần sau đồng ý là dùng tiếp.</p>
            <CozyButton size="lg" block onClick={openTerms}>Xem lại điều khoản</CozyButton>
            <CozyButton tone="white" size="lg" block onClick={signOut} disabled={isSaving}>Đăng xuất</CozyButton>
            <CozyButton tone="ghost" block onClick={undoDecline} disabled={isSaving}>Quay lại</CozyButton>
          </div>
        ) : (
          <div className="flex flex-col gap-4 pt-2">
            <h2 className="cz-text-title-2 text-center">Wordly cập nhật Điều khoản</h2>
            <SpeechBubble>Điều khoản sử dụng và Chính sách quyền riêng tư vừa được cập nhật. Đọc và đồng ý để dùng tiếp nhé:</SpeechBubble>
            <ul className="flex flex-col gap-3 p-4" style={{ background: "var(--cz-bg)", borderRadius: "var(--cz-radius-lg)" }}>
              {TERMS_POINTS.map((p, i) => (
                <li key={p.title} className="flex gap-3 items-start">
                  <Icon name={POINT_ICONS[i]} size={22} style={{ color: "var(--cz-leaf-700)", flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div className="cz-text-action">{p.title}</div>
                    <div className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{p.detail}</div>
                  </div>
                </li>
              ))}
            </ul>
            <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}><LegalSentence prefix="Đọc đầy đủ" /></p>
            {error && <p role="alert" className="cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
            <CozyButton size="lg" block loading={isSaving} onClick={accept}>{isSaving ? "Đang lưu..." : "Đồng ý và tiếp tục"}</CozyButton>
            <CozyButton tone="ghost" block onClick={decline} disabled={isSaving}>Không đồng ý</CozyButton>
          </div>
        )}
      </BottomSheet>
    );
  }

  if (step === "goal") return <GoalGateScreen profile={profile} onSaved={goalSaved} />;
  return null;
}

function GoalGateScreen({ profile, onSaved }) {
  const ref = useDialog({ open: true });
  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      className="fixed inset-0 z-[90] overflow-y-auto outline-none"
      style={{ background: "var(--cz-bg)" }}
    >
      <div className="mx-auto w-full flex flex-col gap-5 px-4 py-8 md:py-14" style={{ maxWidth: 520 }}>
        <div className="flex items-center justify-center gap-2" role="img" aria-label="Bước 1 trên 2">
          <span style={{ width: 28, height: 10, borderRadius: 9, background: "var(--cz-leaf-600)" }} />
          <span style={{ width: 10, height: 10, borderRadius: 9, background: "var(--cz-line-2)" }} />
        </div>
        <h1 className="cz-text-title-1 text-center" style={{ color: "var(--cz-ink)" }}>Chọn mục tiêu của bạn</h1>
        <GoalPicker profile={profile} submitLabel="Bắt đầu" onSaved={onSaved} />
      </div>
    </div>
  );
}
