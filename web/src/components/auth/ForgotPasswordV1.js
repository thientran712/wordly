"use client";

// Quên mật khẩu (giao diện v1) — logic ở useForgotPassword (dùng chung với v2).
import { ArrowLeft, KeyRound } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { CODE_VALIDITY_NOTE, normalizeCode, resendLabel } from "@/lib/auth/signup-code";
import { MIN_PASSWORD } from "@/lib/auth/password-reset";
import useForgotPassword from "./useForgotPassword";

export default function ForgotPasswordV1() {
  const {
    step, email, setEmail, code, setCode, password, setPassword, confirm, setConfirm,
    isLoading, error, info, wait, onSubmitEmail, onResend, onSubmitCode, back,
  } = useForgotPassword();

  return (
    <>
      <div className="bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
        <div className="blob blob-4"></div>
      </div>

      <main className="relative z-10 min-h-screen flex items-center justify-center px-4 py-8">
        <div
          className="rounded-[32px] p-8 sm:p-10 w-full max-w-md animate-fade-in"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", boxShadow: "0 20px 48px rgba(0, 0, 0, 0.12)" }}
        >
          <button
            type="button"
            onClick={back}
            className="flex items-center gap-1.5 text-sm text-(--ink-soft) font-semibold hover:text-(--electric) mb-6"
          >
            <ArrowLeft size={15} /> {step === "code" ? "Dùng email khác" : "Quay lại đăng nhập"}
          </button>

          <div className="text-center mb-6">
            <KeyRound size={40} className="mx-auto mb-3" style={{ color: "var(--electric-text)" }} />
            <h1 className="text-2xl font-extrabold" style={{ color: "var(--ink)" }}>
              {step === "email" ? "Quên mật khẩu?" : "Đặt mật khẩu mới"}
            </h1>
            {step === "email" ? (
              <p className="text-sm mt-1 text-(--ink-soft)">Nhập email, Wordly gửi mã 6 số để đặt lại mật khẩu.</p>
            ) : (
              <>
                <p className="text-sm mt-1 text-(--ink-soft)">
                  Nhập mã đã gửi tới <span className="font-bold break-all text-(--ink)">{email.trim()}</span>
                </p>
                <p className="text-xs mt-1 text-(--ink-soft)">{CODE_VALIDITY_NOTE}</p>
              </>
            )}
          </div>

          {step === "email" ? (
            <form onSubmit={onSubmitEmail} className="space-y-4">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@example.com"
                required autoFocus aria-label="Email" />
              {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--error-text)" }}>{error}</p>}
              <Button type="submit" size="lg" fullWidth disabled={isLoading || !email.trim()}>
                {isLoading ? "Đang gửi..." : "Gửi mã xác nhận"}
              </Button>
            </form>
          ) : (
            <form onSubmit={onSubmitCode} className="space-y-3">
              <Input value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} inputMode="numeric"
                autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} autoFocus placeholder="123456"
                aria-label="Mã xác nhận 6 số" className="text-center"
                style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "0.5em", paddingLeft: "0.5em" }} />
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder={`Mật khẩu mới (tối thiểu ${MIN_PASSWORD} ký tự)`} autoComplete="new-password" aria-label="Mật khẩu mới" />
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" aria-label="Nhập lại mật khẩu mới" />
              {error && <p role="alert" className="text-sm font-medium" style={{ color: "var(--error-text)" }}>{error}</p>}
              {info && <p className="text-sm font-medium" style={{ color: "var(--electric-text)" }}>{info}</p>}
              <Button type="submit" size="lg" fullWidth disabled={isLoading || code.length < 6 || !password}>
                {isLoading ? "Đang đổi..." : "Đổi mật khẩu"}
              </Button>
              <Button type="button" variant="ghost" fullWidth onClick={onResend} disabled={wait > 0 || isLoading}
                style={{ color: wait > 0 ? "var(--ink-ghost)" : "var(--electric-text)", fontVariantNumeric: "tabular-nums" }}>
                {resendLabel(wait)}
              </Button>
              <p className="text-xs text-center" style={{ color: "var(--ink-ghost)" }}>Không thấy email? Xem cả mục Spam/Quảng cáo.</p>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
