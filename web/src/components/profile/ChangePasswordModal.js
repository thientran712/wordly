"use client";

// Đổi mật khẩu (chỉ tài khoản email) — copy như ChangePasswordView iOS.
import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { MIN_PASSWORD, newPasswordError } from "@/lib/auth/password-reset";

export default function ChangePasswordModal({ onClose }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const pwErr = newPasswordError(password, confirm);
    if (pwErr) { setError(pwErr); return; }
    setBusy(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (err) { setError(err.message); return; }
    setDone(true);
    setTimeout(onClose, 1800);
  };

  return (
    <Modal onClose={onClose} maxWidth="24rem">
      <h2 className="text-xl font-bold mb-5 pr-8" style={{ color: "var(--ink)" }}>Đổi mật khẩu</h2>
      {done ? (
        <p className="flex items-center gap-2 font-bold py-4" style={{ color: "var(--electric-text)" }}>
          <Check size={20} /> Mật khẩu đã được cập nhật!
        </p>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-bold" style={{ color: "var(--ink)" }}>
            Mật khẩu mới
            <div className="relative">
              <Input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder={`Tối thiểu ${MIN_PASSWORD} ký tự`} autoFocus required className="pr-10" />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="no-min-h absolute right-3 top-1/2 -translate-y-1/2 p-1" style={{ color: "var(--ink-soft)" }}>
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>
          <label className="grid gap-1.5 text-sm font-bold" style={{ color: "var(--ink)" }}>
            Xác nhận mật khẩu
            <Input type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)}
              placeholder="Nhập lại mật khẩu" required />
          </label>
          {error && <p role="alert" className="text-sm" style={{ color: "var(--error-text)" }}>{error}</p>}
          <Button type="submit" size="lg" fullWidth disabled={busy}>{busy ? "Đang lưu..." : "Lưu mật khẩu mới"}</Button>
        </form>
      )}
    </Modal>
  );
}
