"use client";

// Logic form đăng nhập / đăng ký (tách khỏi AuthForm để UI v1 và v2 dùng chung).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { CURRENT_TERMS_VERSION } from "@/lib/legal/terms";
import { authErrorKind, authErrorMessage, signupOutcome } from "@/lib/auth/signup-code";
import { passwordLengthError } from "@/lib/auth/password-reset";

export default function useAuthForm(mode = "login") {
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

  const leaveCodeStep = () => { setCodeStep(null); setError(null); };

  return {
    email, setEmail, password, setPassword, name, setName, agreed, setAgreed,
    error, isLoading, isGoogleLoading, codeStep,
    handleSubmit, handleGoogleSignIn, finishSignup, leaveCodeStep,
  };
}
