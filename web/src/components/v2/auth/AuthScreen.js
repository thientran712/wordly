"use client";

// Đăng nhập / đăng ký Cozy (lát F). Logic chung với v1: components/auth/useAuthForm.
import CozyButton from "@/components/ui/cozy/CozyButton";
import LegalSentence from "@/components/auth/LegalSentence";
import useAuthForm from "@/components/auth/useAuthForm";
import { MIN_PASSWORD } from "@/lib/auth/password-reset";
import { ROUTES } from "@/lib/routes";
import AuthFrame, { AuthError, AuthField, TextLink } from "./AuthFrame";
import SignupCodeCozy from "./SignupCodeCozy";

const COPY = {
  login: { title: "Chào mừng trở lại", bubble: "Chào bạn! Vào học tiếp nào, từ của bạn vẫn ở đây." },
  signup: { title: "Tạo tài khoản của bạn", bubble: "Tạo tài khoản để lưu từ và ôn mỗi ngày cùng mình nhé!" },
};

export default function AuthScreen({ mode = "login" }) {
  const {
    email, setEmail, password, setPassword, name, setName, agreed, setAgreed,
    error, isLoading, isGoogleLoading, codeStep,
    handleSubmit, handleGoogleSignIn, finishSignup, leaveCodeStep,
  } = useAuthForm(mode);
  const signup = mode === "signup";

  if (codeStep) {
    return (
      <AuthFrame bubble="Mình vừa gửi mã vào email của bạn đó!">
        <SignupCodeCozy email={codeStep.email} initialLastSent={codeStep.sentAt} onVerified={finishSignup} onUseAnotherEmail={leaveCodeStep} />
      </AuthFrame>
    );
  }

  return (
    <AuthFrame bubble={COPY[mode].bubble}>
      <h1 className="cz-text-title-1 text-center" style={{ color: "var(--cz-ink)" }}>{COPY[mode].title}</h1>

      <CozyButton tone="white" size="lg" block loading={isGoogleLoading} onClick={handleGoogleSignIn}>
        {!isGoogleLoading && <GoogleLogo />}
        Tiếp tục với Google
      </CozyButton>
      <p className="cz-text-body-soft text-center" style={{ color: "var(--cz-ink-soft)", fontSize: 13 }}>
        <LegalSentence prefix="Bằng việc tiếp tục, bạn đồng ý với" suffix=" của Wordly." />
      </p>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="flex-1" style={{ height: 2, background: "var(--cz-line)" }} />
        <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>hoặc</span>
        <span className="flex-1" style={{ height: 2, background: "var(--cz-line)" }} />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {signup && (
          <AuthField id="auth-name" label="Tên của bạn" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Minh" required autoComplete="name" />
        )}
        <AuthField id="auth-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@example.com" required autoComplete="email" />
        <AuthField
          id="auth-password" label="Mật khẩu" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder={signup ? `Tối thiểu ${MIN_PASSWORD} ký tự` : "••••••••"} required
          autoComplete={signup ? "new-password" : "current-password"}
        />
        {!signup && (
          <div className="text-right cz-text-body-soft">
            <TextLink href={ROUTES.forgotPassword}>Quên mật khẩu?</TextLink>
          </div>
        )}
        {signup && (
          <label className="flex items-start gap-2.5 cz-text-body-soft cursor-pointer" style={{ color: "var(--cz-ink-soft)" }}>
            <input
              type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 w-5 h-5 shrink-0 cursor-pointer" style={{ accentColor: "var(--cz-leaf-600)" }}
            />
            <span><LegalSentence prefix="Tôi đồng ý với" /></span>
          </label>
        )}
        <AuthError>{error}</AuthError>
        <CozyButton type="submit" size="lg" block loading={isLoading} disabled={signup && !agreed}>
          {isLoading ? "Đang xử lý..." : signup ? "Tạo tài khoản" : "Đăng nhập"}
        </CozyButton>
      </form>

      <p className="text-center cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>
        {signup ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <TextLink href={signup ? ROUTES.login : ROUTES.signup}>{signup ? "Đăng nhập" : "Đăng ký"}</TextLink>
      </p>
    </AuthFrame>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
      <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71 0-.593.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
    </svg>
  );
}
