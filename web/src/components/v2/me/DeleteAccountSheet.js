"use client";

// Xoá tài khoản bản Cozy (lát G) — logic ở useDeleteAccount (dùng chung với DeleteAccountModal v1).
// Tài khoản Apple không xoá được ở web (cần mã xác nhận Apple mới, chỉ app iPhone lấy được)
// → chỉ giải thích. Đang xoá thì không đóng được (BottomSheet không có onClose).
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import { AuthError } from "@/components/v2/auth/AuthFrame";
import { DATA_LOSS, SUBSCRIPTION_WARNING, useDeleteAccount } from "@/components/profile/useDeleteAccount";

export default function DeleteAccountSheet({ mode, warnSubscription, onClose }) {
  const { busy, error, remove } = useDeleteAccount();

  if (mode === "app") {
    return (
      <BottomSheet onClose={onClose} ariaLabel="Xoá tài khoản trong app iPhone">
        <div className="flex flex-col gap-4 pt-1 pb-2">
          <div className="flex items-center gap-3 pr-12">
            <Icon name="c-cat" size={56} />
            <h2 className="cz-text-title-2">Xoá tài khoản trong app iPhone</h2>
          </div>
          <p className="cz-text-body" style={{ color: "var(--cz-ink-soft)" }}>
            Tài khoản đăng nhập bằng Apple cần Apple xác nhận lại khi xoá. Mở app Wordly trên iPhone → Cá nhân → Xoá tài khoản.
          </p>
          <CozyButton tone="white" size="lg" block onClick={onClose}>Đã hiểu</CozyButton>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet onClose={busy ? undefined : onClose} ariaLabel="Xoá vĩnh viễn tài khoản?">
      <div className="flex flex-col gap-4 pt-1 pb-2">
        <div className="flex items-center gap-3 pr-12">
          <Icon name="c-cat" size={56} />
          <h2 className="cz-text-title-2">Xoá vĩnh viễn tài khoản?</h2>
        </div>
        <p
          className="cz-text-body px-3 py-2"
          style={warnSubscription
            ? { color: "var(--cz-ink)", background: "var(--cz-coral-100)", borderRadius: "var(--cz-radius-md)" }
            : { color: "var(--cz-ink-soft)" }}
        >
          {warnSubscription && <Icon name="k-warning" size={20} className="inline-block align-[-4px] mr-1" />}
          {warnSubscription ? SUBSCRIPTION_WARNING : DATA_LOSS}
        </p>
        <AuthError>{error}</AuthError>
        <div className="grid sm:grid-cols-2 gap-3">
          <CozyButton tone="white" onClick={onClose} disabled={busy}>Giữ tài khoản</CozyButton>
          <CozyButton tone="coral" icon="k-trash" onClick={remove} loading={busy}>{busy ? "Đang xoá..." : "Xoá vĩnh viễn"}</CozyButton>
        </div>
      </div>
    </BottomSheet>
  );
}
