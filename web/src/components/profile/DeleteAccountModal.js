"use client";

// Xác nhận xoá tài khoản — câu chữ như alert "Xoá vĩnh viễn tài khoản?" iOS,
// nút lặp lại động từ (atlas-ui-craft §4). Tài khoản Apple không xoá được ở
// web: server cần mã xác nhận Apple mới (Guideline 5.1.1(v)) để thu hồi token,
// chỉ app iPhone lấy được → chỉ giải thích, không có nút xoá.
import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";

const DATA_LOSS = "Toàn bộ từ đã lưu, lịch sử dịch, sổ tay và cài đặt nhắc học sẽ bị xoá và không khôi phục được.";
const SUBSCRIPTION_WARNING = "Bạn đang có gói Wordly Pro. Xoá tài khoản KHÔNG tự huỷ gói trên App Store — hãy huỷ gói trước để không bị trừ tiền kỳ sau. Toàn bộ dữ liệu sẽ bị xoá và không khôi phục được.";

export default function DeleteAccountModal({ mode, warnSubscription, onClose }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (!res.ok) throw new Error();
      await createClient().auth.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      setError("Không xoá được tài khoản, thử lại sau.");
      setBusy(false);
    }
  };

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
