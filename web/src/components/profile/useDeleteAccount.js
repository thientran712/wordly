"use client";

// Logic xoá tài khoản (tách khỏi DeleteAccountModal ở lát G để bản Cozy dùng chung):
// DELETE /api/account → đăng xuất → /login.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export const DATA_LOSS = "Toàn bộ từ đã lưu, lịch sử dịch, sổ tay và cài đặt nhắc học sẽ bị xoá và không khôi phục được.";
export const SUBSCRIPTION_WARNING = "Bạn đang có gói Wordly Pro. Xoá tài khoản KHÔNG tự huỷ gói trên App Store — hãy huỷ gói trước để không bị trừ tiền kỳ sau. Toàn bộ dữ liệu sẽ bị xoá và không khôi phục được.";

export function useDeleteAccount() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  return { busy, error, remove };
}
