"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { Mail, Lock, User, Loader2 } from "lucide-react";
import { CURRENT_TERMS_VERSION } from "@/lib/legal/terms";
import { authErrorKind, authErrorMessage, signupOutcome } from "@/lib/auth/signup-code";
import { MIN_PASSWORD, passwordLengthError } from "@/lib/auth/password-reset";
import LegalSentence from "./LegalSentence";
import SignupCodeStep from "./SignupCodeStep";

const inputStyle = {
  background: "var(--input-bg)",
  border: "1.5px solid var(--input-border)",
  color: "var(--ink)",
};
const inputFocus = (e) => { e.target.style.borderColor = "rgba(var(--electric-rgb),0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(var(--electric-rgb),0.1)"; };
const inputBlur  = (e) => { e.target.style.borderColor = "var(--input-border)"; e.target.style.boxShadow = "none"; };

export default function AuthForm({ mode = "login" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);
  // Đã đăng ký (hoặc đăng nhập bằng email chưa xác nhận) → bước nhập mã 6 số
  const [codeStep, setCodeStep] = useState(null); // { email, sentAt }
  const router = useRouter();

  // Tick ô đồng ý = đồng ý bản điều khoản hiện tại → ghi lên server. Lỗi thì
  // TermsGate ghi lại lúc vào app (đăng nhập là đồng ý), không chặn người dùng.
  const finishSignup = async () => {
    await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: CURRENT_TERMS_VERSION }),
    }).catch(() => {});
    trackEvent("sign_up", { method: "email" });
    router.push("/");
    router.refresh();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const supabase = createClient();
    const cleanEmail = email.trim();
    try {
      if (mode === "signup") {
        if (!agreed) return;
        const pwErr = passwordLengthError(password);
        if (pwErr) { setError(pwErr); return; }
        // emailRedirectTo giữ cho người bấm link trong email cũ (mẫu email hiện chỉ có mã)
        const result = await supabase.auth.signUp({
          email: cleanEmail, password,
          options: { data: { name }, emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        const outcome = signupOutcome(result);
        if (outcome === "signed_in") await finishSignup();
        else if (outcome === "code_sent" || outcome === "code_recently_sent") setCodeStep({ email: cleanEmail, sentAt: Date.now() });
        else if (outcome === "already_registered") setError(authErrorMessage("userExists"));
        else setError(authErrorMessage(authErrorKind(result.error)));
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          if (authErrorKind(error) === "emailNotConfirmed") {
            // Đăng ký từ trước nhưng chưa nhập mã: gửi mã mới rồi mở bước nhập mã.
            // Gửi lỗi vì vừa gửi gần đây thì mã cũ vẫn dùng được — bỏ qua.
            await supabase.auth.resend({ type: "signup", email: cleanEmail }).catch(() => {});
            setCodeStep({ email: cleanEmail, sentAt: Date.now() });
            return;
          }
          setError(authErrorMessage(authErrorKind(error)));
          return;
        }
        trackEvent("login", { method: "email" });
        router.push("/"); router.refresh();
      }
    } catch (err) {
      setError(authErrorMessage(authErrorKind(err)));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    const supabase = createClient();
    trackEvent(mode === "signup" ? "sign_up" : "login", { method: "google" });
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { setError(authErrorMessage(authErrorKind(error))); setIsGoogleLoading(false); }
  };

  const cardStyle = {
    background: "var(--card-bg)",
    border: "1px solid var(--green-subtle-border)",
    boxShadow: "0 24px 64px rgba(0,0,0,0.3), 0 0 0 1px var(--green-subtle-border)",
  };

  if (codeStep) {
    return (
      <div className="rounded-[28px] p-8 sm:p-10 w-full max-w-md animate-fade-in" style={cardStyle}>
        <SignupCodeStep
          email={codeStep.email}
          initialLastSent={codeStep.sentAt}
          onVerified={finishSignup}
          onUseAnotherEmail={() => { setCodeStep(null); setError(null); }}
        />
      </div>
    );
  }

  return (
    <div className="rounded-[28px] p-8 sm:p-10 w-full max-w-md animate-fade-in" style={cardStyle}>
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="w-16 h-16 mx-auto mb-3 rounded-2xl overflow-hidden">
          <img src="/favicon.png" alt="Wordly" className="w-full h-full object-cover" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight gradient-text-brand">
          Wordly
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>
          {mode === "signup" ? "Tạo tài khoản của bạn" : "Chào mừng trở lại"}
        </p>
      </div>

      {/* Google */}
      <button
        onClick={handleGoogleSignIn}
        disabled={isGoogleLoading}
        className="w-full py-3 px-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-3 mb-4 disabled:opacity-60 hover:-translate-y-0.5 transition-all"
        style={{
          background: "var(--input-bg)",
          border: "1.5px solid var(--input-border)",
          color: "var(--ink)",
        }}
      >
        {isGoogleLoading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
            <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
            <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71 0-.593.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
            <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
          </svg>
        )}
        <span>Tiếp tục với Google</span>
      </button>
      <p className="text-xs text-center -mt-1 mb-2" style={{ color: "var(--ink-soft)" }}>
        <LegalSentence prefix="Bằng việc tiếp tục, bạn đồng ý với" suffix=" của Wordly." />
      </p>

      {/* Divider */}
      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px" style={{ background: "var(--divider)" }} />
        <span className="text-xs font-semibold uppercase" style={{ color: "var(--ink-soft)" }}>hoặc</span>
        <div className="flex-1 h-px" style={{ background: "var(--divider)" }} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label className="flex items-center gap-1.5 font-bold text-sm mb-2" style={{ color: "var(--ink)" }}>
              <User size={14} style={{ color: "var(--electric-text)" }} /> Tên của bạn
            </label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="Minh" required
              className="w-full px-4 py-3.5 rounded-2xl text-sm focus:outline-none transition-all"
              style={inputStyle} onFocus={inputFocus} onBlur={inputBlur}
            />
          </div>
        )}

        <div>
          <label className="flex items-center gap-1.5 font-bold text-sm mb-2" style={{ color: "var(--ink)" }}>
            <Mail size={14} style={{ color: "var(--electric-text)" }} /> Email
          </label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="ban@example.com" required
            className="w-full px-4 py-3.5 rounded-2xl text-sm focus:outline-none transition-all"
            style={inputStyle} onFocus={inputFocus} onBlur={inputBlur}
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 font-bold text-sm mb-2" style={{ color: "var(--ink)" }}>
            <Lock size={14} style={{ color: "var(--electric-text)" }} /> Mật khẩu
          </label>
          <input
            type="password" value={password} onChange={e => setPassword(e.target.value)}
            placeholder={mode === "signup" ? `Tối thiểu ${MIN_PASSWORD} ký tự` : "••••••••"} required
            className="w-full px-4 py-3.5 rounded-2xl text-sm focus:outline-none transition-all"
            style={inputStyle} onFocus={inputFocus} onBlur={inputBlur}
          />
          {mode === "login" && (
            <div className="text-right mt-2">
              <Link href="/forgot-password" className="text-xs font-semibold hover:underline" style={{ color: "var(--electric-text)" }}>
                Quên mật khẩu?
              </Link>
            </div>
          )}
        </div>

        {mode === "signup" && (
          <label className="flex items-start gap-2.5 text-sm cursor-pointer" style={{ color: "var(--ink-soft)" }}>
            <input
              type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 w-4 h-4 shrink-0 cursor-pointer" style={{ accentColor: "var(--electric)" }}
            />
            <span><LegalSentence prefix="Tôi đồng ý với" /></span>
          </label>
        )}

        {error && (
          <div role="alert" className="p-3 rounded-xl text-sm" style={{ background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.25)", color: "var(--error-text)" }}>
            {error}
          </div>
        )}

        <button
          type="submit" disabled={isLoading || (mode === "signup" && !agreed)}
          className="w-full py-4 rounded-2xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all"
          style={{ background: "var(--electric)", color: "var(--on-electric)", boxShadow: "0 8px 24px rgba(var(--electric-rgb),0.3)" }}
        >
          {isLoading ? <><Loader2 size={18} className="animate-spin" /> Đang xử lý...</> :
           mode === "signup" ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </form>

      <p className="text-center text-sm mt-6" style={{ color: "var(--ink-soft)" }}>
        {mode === "signup" ? (
          <>Đã có tài khoản?{" "}
            <Link href="/login" className="font-bold hover:underline" style={{ color: "var(--electric-text)" }}>Đăng nhập</Link></>
        ) : (
          <>Chưa có tài khoản?{" "}
            <Link href="/signup" className="font-bold hover:underline" style={{ color: "var(--electric-text)" }}>Đăng ký</Link></>
        )}
      </p>
    </div>
  );
}
