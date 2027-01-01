"use client";

// Nhập mã 6 số xác nhận đăng ký (Cozy). Logic chung với v1: components/auth/useSignupCode.
import CozyButton from "@/components/ui/cozy/CozyButton";
import useSignupCode from "@/components/auth/useSignupCode";
import { CODE_VALIDITY_NOTE, resendLabel } from "@/lib/auth/signup-code";
import { AuthError, AuthField, AuthInfo, TextLink } from "./AuthFrame";

export default function SignupCodeCozy({ email, initialLastSent = null, onVerified, onUseAnotherEmail }) {
  const { code, isLoading, error, info, wait, verify, resend, onChange } = useSignupCode({ email, initialLastSent, onVerified });

  return (
    <div className="flex flex-col gap-4 text-center">
      <h1 className="cz-text-title-1" style={{ color: "var(--cz-ink)" }}>Xác nhận email</h1>
      <p className="cz-text-body" style={{ color: "var(--cz-ink-soft)" }}>
        Nhập mã 6 số đã gửi tới<br />
        <strong className="break-all" style={{ color: "var(--cz-ink)" }}>{email}</strong>
      </p>
      <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", fontSize: 13 }}>{CODE_VALIDITY_NOTE}</p>

      <form onSubmit={(e) => { e.preventDefault(); verify(code); }} className="flex flex-col gap-3">
        <AuthField
          id="signup-code" big value={code} onChange={onChange} inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]*" maxLength={6} autoFocus placeholder="123456" aria-label="Mã xác nhận 6 số"
        />
        <AuthError>{error}</AuthError>
        <AuthInfo>{info}</AuthInfo>
        <CozyButton type="submit" size="lg" block loading={isLoading} disabled={code.length < 6}>
          {isLoading ? "Đang xác nhận..." : "Xác nhận"}
        </CozyButton>
      </form>

      <div className="cz-text-body"><TextLink onClick={resend} disabled={wait > 0 || isLoading}>{resendLabel(wait)}</TextLink></div>
      <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", fontSize: 13 }}>Không thấy email? Xem cả mục Spam/Quảng cáo.</p>
      <div className="cz-text-body"><TextLink onClick={onUseAnotherEmail} disabled={isLoading}>Dùng email khác</TextLink></div>
    </div>
  );
}
