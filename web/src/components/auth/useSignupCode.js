"use client";

// Logic bước nhập mã 6 số xác nhận đăng ký (dùng chung v1/v2). Đủ 6 số thì tự xác nhận.
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CODE_FORMAT_ERROR, RESENT_NOTE,
  authErrorKind, authErrorMessage, isValidCode, normalizeCode, secondsUntilResend,
} from "@/lib/auth/signup-code";

export default function useSignupCode({ email, initialLastSent = null, onVerified }) {
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [lastSent, setLastSent] = useState(initialLastSent);
  const [now, setNow] = useState(initialLastSent ?? 0);
  const wait = secondsUntilResend(lastSent, now);

  // Đồng hồ đếm ngược nút gửi lại — chỉ chạy khi còn phải chờ
  useEffect(() => {
    if (lastSent == null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [lastSent]);

  const verify = async (value) => {
    if (!isValidCode(value)) { setError(CODE_FORMAT_ERROR); return; }
    setIsLoading(true);
    setError(null);
    setInfo(null);
    const { error: err } = await createClient().auth.verifyOtp({ email, token: value, type: "signup" });
    if (err) {
      setError(authErrorMessage(authErrorKind(err) === "network" ? "network" : "codeInvalid"));
      setIsLoading(false);
      return;
    }
    await onVerified?.();
  };

  const resend = async () => {
    setIsLoading(true);
    setError(null);
    setInfo(null);
    const { error: err } = await createClient().auth.resend({ type: "signup", email });
    const t = Date.now();
    if (err) {
      const kind = authErrorKind(err);
      if (kind === "rateLimited") { setLastSent(t); setNow(t); }
      setError(authErrorMessage(kind));
    } else {
      setLastSent(t);
      setNow(t);
      setInfo(RESENT_NOTE);
    }
    setIsLoading(false);
  };

  const onChange = (e) => {
    const next = normalizeCode(e.target.value);
    setCode(next);
    if (next.length === 6 && !isLoading) verify(next);
  };

  return { code, isLoading, error, info, wait, verify, resend, onChange };
}
