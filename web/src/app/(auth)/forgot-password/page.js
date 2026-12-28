"use client";

// Quên mật khẩu — như iOS: gửi mã 6 số → nhập mã + mật khẩu mới. Email khôi
// phục chỉ chứa mã ({{ .Token }}), không có link, nên không thể chờ bấm link.
// /reset-password vẫn giữ cho link trong email cũ.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import {
  CODE_FORMAT_ERROR, CODE_VALIDITY_NOTE, RESENT_NOTE,
  authErrorKind, authErrorMessage, isValidCode, normalizeCode, resendLabel, secondsUntilResend,
} from "@/lib/auth/signup-code";
import { MIN_PASSWORD, newPasswordError } from "@/lib/auth/password-reset";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState("email"); // email | code
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [lastSent, setLastSent] = useState(null);
  const [now, setNow] = useState(0);
  const wait = secondsUntilResend(lastSent, now);

  useEffect(() => {
    if (lastSent == null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [lastSent]);

  const sendCode = async () => {
    setIsLoading(true);
    setError(null);
    setInfo(null);
    const { error: err } = await createClient().auth.resetPasswordForEmail(email.trim());
    const t = Date.now();
    setIsLoading(false);
    if (err && authErrorKind(err) !== "rateLimited") { setError(authErrorMessage(authErrorKind(err))); return false; }
    setLastSent(t);
    setNow(t);
    if (err) setError(authErrorMessage("rateLimited"));
    return true;
  };

  const onSubmitEmail = async (e) => {
    e.preventDefault();
    if (await sendCode()) setStep("code");
  };

  const onResend = async () => {
    if (await sendCode()) setInfo(RESENT_NOTE);
  };

  const onSubmitCode = async (e) => {
    e.preventDefault();
    if (!isValidCode(code)) { setError(CODE_FORMAT_ERROR); return; }
    const pwErr = newPasswordError(password, confirm);
    if (pwErr) { setError(pwErr); return; }
    setIsLoading(true);
    setError(null);
    setInfo(null);
    const supabase = createClient();
    const { error: vErr } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: "recovery" });
    if (vErr) {
      setError(authErrorMessage(authErrorKind(vErr) === "network" ? "network" : "codeInvalid"));
      setIsLoading(false);
      return;
    }
    const { error: uErr } = await supabase.auth.updateUser({ password });
    if (uErr) {
      setError(authErrorMessage(authErrorKind(uErr)));
      setIsLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  };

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
            onClick={() => (step === "code" ? (setStep("email"), setError(null), setInfo(null)) : router.push("/login"))}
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
