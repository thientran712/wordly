"use client";

// Logic quên mật khẩu (dùng chung v1/v2) — như iOS: gửi mã 6 số → nhập mã + mật khẩu mới.
// Email khôi phục chỉ chứa mã ({{ .Token }}), không có link, nên không thể chờ bấm link.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  CODE_FORMAT_ERROR, RESENT_NOTE,
  authErrorKind, authErrorMessage, isValidCode, secondsUntilResend,
} from "@/lib/auth/signup-code";
import { newPasswordError } from "@/lib/auth/password-reset";

export default function useForgotPassword() {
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

  /** Nút quay lại: ở bước mã → về bước email; ở bước email → về đăng nhập. */
  const back = () => {
    if (step === "code") { setStep("email"); setError(null); setInfo(null); }
    else router.push("/login");
  };

  return {
    step, email, setEmail, code, setCode, password, setPassword, confirm, setConfirm,
    isLoading, error, info, wait, onSubmitEmail, onResend, onSubmitCode, back,
  };
}
