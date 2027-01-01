"use client";

// Đổi mật khẩu bản Cozy (lát G) — logic ở useChangePassword (dùng chung với ChangePasswordModal v1).
// BottomSheet giữ hành vi #100: Esc đóng, bẫy focus, nút đóng có aria-label.
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CozyButton from "@/components/ui/cozy/CozyButton";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";
import { AuthError, AuthField, TextLink } from "@/components/v2/auth/AuthFrame";
import { useChangePassword } from "@/components/profile/useChangePassword";
import { MIN_PASSWORD } from "@/lib/auth/password-reset";

export default function PasswordSheet({ onClose }) {
  const { password, setPassword, confirm, setConfirm, show, setShow, busy, done, error, submit } = useChangePassword(onClose);

  return (
    <BottomSheet onClose={onClose} ariaLabel="Đổi mật khẩu">
      <div className="flex flex-col gap-4 pt-1 pb-2">
        <h2 className="cz-text-title-2 pr-12">Đổi mật khẩu</h2>
        {done ? (
          <div role="status" className="py-2">
            <SpeechBubble character="c-mochi-cheer" animate>Mật khẩu đã được cập nhật!</SpeechBubble>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <AuthField id="change-pw" label="Mật khẩu mới" type={show ? "text" : "password"} value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder={`Tối thiểu ${MIN_PASSWORD} ký tự`}
              autoFocus required autoComplete="new-password" />
            <AuthField id="change-pw2" label="Xác nhận mật khẩu" type={show ? "text" : "password"} value={confirm}
              onChange={(e) => setConfirm(e.target.value)} placeholder="Nhập lại mật khẩu" required autoComplete="new-password" />
            <div className="cz-text-body-soft">
              <TextLink onClick={() => setShow((v) => !v)}>{show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}</TextLink>
            </div>
            <AuthError>{error}</AuthError>
            <CozyButton type="submit" size="lg" block loading={busy}>{busy ? "Đang lưu..." : "Lưu mật khẩu mới"}</CozyButton>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
