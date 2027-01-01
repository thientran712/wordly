"use client";

// Quên mật khẩu Cozy: 2 bước (email → mã + mật khẩu mới). Logic chung: components/auth/useForgotPassword.
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import useForgotPassword from "@/components/auth/useForgotPassword";
import { CODE_VALIDITY_NOTE, normalizeCode, resendLabel } from "@/lib/auth/signup-code";
import { MIN_PASSWORD } from "@/lib/auth/password-reset";
import AuthFrame, { AuthError, AuthField, AuthInfo, TextLink } from "./AuthFrame";

export default function ForgotPasswordCozy() {
  const {
    step, email, setEmail, code, setCode, password, setPassword, confirm, setConfirm,
    isLoading, error, info, wait, onSubmitEmail, onResend, onSubmitCode, back,
  } = useForgotPassword();
  const emailStep = step === "email";

  return (
    <AuthFrame bubble={emailStep ? "Quên mật khẩu hả? Không sao, mình gửi mã giúp bạn." : "Mã đang trên đường tới hộp thư của bạn!"}>
      <button type="button" onClick={back} className="flex items-center gap-1.5 self-start cz-text-action" style={{ color: "var(--cz-ink-soft)" }}>
        <Icon name="k-back" size={18} /> {emailStep ? "Quay lại đăng nhập" : "Dùng email khác"}
      </button>
      <div className="text-center flex flex-col gap-1">
        <h1 className="cz-text-title-1" style={{ color: "var(--cz-ink)" }}>{emailStep ? "Quên mật khẩu?" : "Đặt mật khẩu mới"}</h1>
        {emailStep ? (
          <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Nhập email, Wordly gửi mã 6 số để đặt lại mật khẩu.</p>
        ) : (
          <>
            <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
              Nhập mã đã gửi tới <strong className="break-all" style={{ color: "var(--cz-ink)" }}>{email.trim()}</strong>
            </p>
            <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", fontSize: 13 }}>{CODE_VALIDITY_NOTE}</p>
          </>
        )}
      </div>

      {emailStep ? (
        <form onSubmit={onSubmitEmail} className="flex flex-col gap-3">
          <AuthField id="forgot-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@example.com" required autoFocus autoComplete="email" />
          <AuthError>{error}</AuthError>
          <CozyButton type="submit" size="lg" block loading={isLoading} disabled={!email.trim()}>
            {isLoading ? "Đang gửi..." : "Gửi mã xác nhận"}
          </CozyButton>
        </form>
      ) : (
        <form onSubmit={onSubmitCode} className="flex flex-col gap-3">
          <AuthField id="forgot-code" big value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} inputMode="numeric"
            autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} autoFocus placeholder="123456" aria-label="Mã xác nhận 6 số" />
          <AuthField id="forgot-pw" label="Mật khẩu mới" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder={`Tối thiểu ${MIN_PASSWORD} ký tự`} autoComplete="new-password" />
          <AuthField id="forgot-pw2" label="Nhập lại mật khẩu mới" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" />
          <AuthError>{error}</AuthError>
          <AuthInfo>{info}</AuthInfo>
          <CozyButton type="submit" size="lg" block loading={isLoading} disabled={code.length < 6 || !password}>
            {isLoading ? "Đang đổi..." : "Đổi mật khẩu"}
          </CozyButton>
          <div className="text-center cz-text-body"><TextLink onClick={onResend} disabled={wait > 0 || isLoading}>{resendLabel(wait)}</TextLink></div>
          <p className="cz-text-body-soft text-center" style={{ color: "var(--cz-ink-soft)", fontSize: 13 }}>Không thấy email? Xem cả mục Spam/Quảng cáo.</p>
        </form>
      )}
    </AuthFrame>
  );
}
