"use client";

// Nhập mã 6 số xác nhận đăng ký — bản web của iOS SignupCodeView. Dùng khi vừa
// đăng ký và khi đăng nhập bằng email chưa xác nhận. Đủ 6 số thì tự xác nhận.
import { MailCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { CODE_VALIDITY_NOTE, resendLabel } from "@/lib/auth/signup-code";
import useSignupCode from "./useSignupCode";

export default function SignupCodeStep({ email, initialLastSent = null, onVerified, onUseAnotherEmail }) {
  const { code, isLoading, error, info, wait, verify, resend, onChange } = useSignupCode({ email, initialLastSent, onVerified });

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
