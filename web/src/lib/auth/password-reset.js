// Đổi mật khẩu bằng mã 6 số (email khôi phục chỉ chứa mã — web/public/email-templates/recovery.html),
// như iOS ResetPasswordLogic. "" = hợp lệ.
// 8 = GOTRUE_PASSWORD_MIN_LENGTH trên VPS (infra/vps/supabase/docker-compose.yml) —
// kiểm trước ở client để báo lỗi tiếng Việt rõ thay vì lỗi weak_password của GoTrue.
// Chỉ áp cho đăng ký/đặt mật khẩu mới; đăng nhập không chặn (tài khoản cũ 6-7 ký tự).
export const MIN_PASSWORD = 8;

export function passwordLengthError(password) {
  return String(password ?? "").length < MIN_PASSWORD ? `Mật khẩu tối thiểu ${MIN_PASSWORD} ký tự` : "";
}

export function newPasswordError(password, confirm) {
  const lenErr = passwordLengthError(password);
  if (lenErr) return lenErr;
  if (password !== confirm) return "Mật khẩu nhập lại không khớp";
  return "";
}
