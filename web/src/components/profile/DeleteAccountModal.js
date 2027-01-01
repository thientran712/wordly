"use client";

// Xác nhận xoá tài khoản — câu chữ như alert "Xoá vĩnh viễn tài khoản?" iOS,
// nút lặp lại động từ (atlas-ui-craft §4). Tài khoản Apple không xoá được ở
// web: server cần mã xác nhận Apple mới (Guideline 5.1.1(v)) để thu hồi token,
// chỉ app iPhone lấy được → chỉ giải thích, không có nút xoá.
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { DATA_LOSS, SUBSCRIPTION_WARNING, useDeleteAccount } from "./useDeleteAccount";

export default function DeleteAccountModal({ mode, warnSubscription, onClose }) {
  const { busy, error, remove } = useDeleteAccount();

  if (mode === "app") {
    return (
      <Modal onClose={onClose} maxWidth="26rem">
        <h2 className="text-xl font-bold mb-2 pr-8" style={{ color: "var(--ink)" }}>Xoá tài khoản trong app iPhone</h2>
        <p className="text-sm mb-5" style={{ color: "var(--ink-soft)" }}>
          Tài khoản đăng nhập bằng Apple cần Apple xác nhận lại khi xoá. Mở app Wordly trên iPhone → Cá nhân → Xoá tài khoản.
        </p>
        <Button variant="secondary" fullWidth onClick={onClose}>Đã hiểu</Button>
      </Modal>
    );
  }


  return (
    <Modal onClose={busy ? undefined : onClose} maxWidth="26rem">
      <h2 className="text-xl font-bold mb-2 pr-8" style={{ color: "var(--ink)" }}>Xoá vĩnh viễn tài khoản?</h2>
      <p className="text-sm mb-5" style={{ color: warnSubscription ? "var(--error-text)" : "var(--ink-soft)" }}>
        {warnSubscription ? SUBSCRIPTION_WARNING : DATA_LOSS}
      </p>
      {error && <p role="alert" className="text-sm mb-3" style={{ color: "var(--error-text)" }}>{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onClose} disabled={busy}>Giữ tài khoản</Button>
        <Button variant="danger" onClick={remove} disabled={busy}>{busy ? "Đang xoá..." : "Xoá vĩnh viễn"}</Button>
      </div>
    </Modal>
  );
}
