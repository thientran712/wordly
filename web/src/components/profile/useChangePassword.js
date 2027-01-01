"use client";

// Logic đổi mật khẩu (tách khỏi ChangePasswordModal ở lát G để bản Cozy dùng chung).
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { newPasswordError } from "@/lib/auth/password-reset";

export function useChangePassword(onClose) {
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

  return { password, setPassword, confirm, setConfirm, show, setShow, busy, done, error, submit };
}
