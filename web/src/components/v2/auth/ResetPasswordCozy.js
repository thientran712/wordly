"use client";

// Đặt mật khẩu mới từ link email cũ (Cozy). Logic chung: components/auth/useResetPassword.
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import useResetPassword from "@/components/auth/useResetPassword";
import { MIN_PASSWORD } from "@/lib/auth/password-reset";
import AuthFrame, { AuthError, AuthField, TextLink } from "./AuthFrame";

export default function ResetPasswordCozy() {
  const { password, setPassword, confirm, setConfirm, showPassword, setShowPassword, isLoading, done, error, handleSubmit } = useResetPassword();

  if (done) {
    return (
      <AuthFrame bubble="Xong rồi! Mình đưa bạn về app nhé." character="c-mochi-cheer">
        <div className="text-center flex flex-col items-center gap-2">
          <Icon name="k-check" size={48} style={{ color: "var(--cz-leaf-700)" }} />
          <h1 className="cz-text-title-1" style={{ color: "var(--cz-ink)" }}>Mật khẩu đã được cập nhật!</h1>
          <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Đang chuyển hướng về ứng dụng...</p>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame bubble="Chọn một mật khẩu mới thật chắc nhé!">
      <div className="text-center flex flex-col gap-1">
        <h1 className="cz-text-title-1" style={{ color: "var(--cz-ink)" }}>Mật khẩu mới</h1>
        <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Chọn một mật khẩu mạnh cho tài khoản của bạn</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <AuthField id="reset-pw" label="Mật khẩu mới" type={showPassword ? "text" : "password"} value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder={`Tối thiểu ${MIN_PASSWORD} ký tự`} required
          minLength={MIN_PASSWORD} autoComplete="new-password" />
        <AuthField id="reset-pw2" label="Xác nhận mật khẩu" type={showPassword ? "text" : "password"} value={confirm}
          onChange={(e) => setConfirm(e.target.value)} placeholder="Nhập lại mật khẩu" required autoComplete="new-password" />
        <div className="cz-text-body-soft">
          <TextLink onClick={() => setShowPassword((v) => !v)}>{showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}</TextLink>
        </div>
        <AuthError>{error}</AuthError>
        <CozyButton type="submit" size="lg" block loading={isLoading}>
          {isLoading ? "Đang cập nhật..." : "Đặt mật khẩu mới"}
        </CozyButton>
      </form>
    </AuthFrame>
  );
}
