"use client";

// Nhập mã 6 số xác nhận đăng ký — bản web của iOS SignupCodeView. Dùng khi vừa
// đăng ký và khi đăng nhập bằng email chưa xác nhận. Đủ 6 số thì tự xác nhận.
import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import {
  CODE_FORMAT_ERROR, CODE_VALIDITY_NOTE, RESENT_NOTE,
  authErrorKind, authErrorMessage, isValidCode, normalizeCode, resendLabel, secondsUntilResend,
} from "@/lib/auth/signup-code";

export default function SignupCodeStep({ email, initialLastSent = null, onVerified, onUseAnotherEmail }) {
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

  return (
    <div className="text-center">
      <MailCheck size={44} className="mx-auto mb-3" style={{ color: "var(--electric-text)" }} />
      <h1 className="text-2xl font-extrabold mb-2" style={{ color: "var(--ink)" }}>Xác nhận email</h1>
      <p className="text-sm font-medium" style={{ color: "var(--ink-soft)" }}>
        Nhập mã 6 số đã gửi tới<br />
        <span className="font-bold break-all" style={{ color: "var(--ink)" }}>{email}</span>
      </p>
      <p className="text-xs mt-2 mb-6" style={{ color: "var(--ink-soft)" }}>{CODE_VALIDITY_NOTE}</p>

      <form onSubmit={(e) => { e.preventDefault(); verify(code); }} className="space-y-3">
        <Input
          value={code}
          onChange={onChange}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          autoFocus
          placeholder="123456"
          aria-label="Mã xác nhận 6 số"
          className="text-center"
          style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "0.5em", paddingLeft: "0.5em" }}
        />

        {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--error-text)" }}>{error}</p>}
        {info && <p className="text-sm font-medium" style={{ color: "var(--electric-text)" }}>{info}</p>}

        <Button type="submit" size="lg" fullWidth disabled={isLoading || code.length < 6}>
          {isLoading ? "Đang xác nhận..." : "Xác nhận"}
        </Button>
      </form>

      <Button variant="ghost" className="mt-2" onClick={resend} disabled={wait > 0 || isLoading}
        style={{ color: wait > 0 ? "var(--ink-ghost)" : "var(--electric-text)", fontVariantNumeric: "tabular-nums" }}>
        {resendLabel(wait)}
      </Button>
      <p className="text-xs mt-1" style={{ color: "var(--ink-ghost)" }}>Không thấy email? Xem cả mục Spam/Quảng cáo.</p>
      <Button variant="ghost" size="sm" className="mt-3" onClick={onUseAnotherEmail} disabled={isLoading}>
        Dùng email khác
      </Button>
    </div>
  );
}
