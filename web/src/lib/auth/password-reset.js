// Đổi mật khẩu bằng mã 6 số (email khôi phục chỉ chứa mã — web/public/email-templates/recovery.html),
// như iOS ResetPasswordLogic. "" = hợp lệ.
export const MIN_PASSWORD = 6;

export function newPasswordError(password, confirm) {
  if (String(password ?? "").length < MIN_PASSWORD) return `Mật khẩu tối thiểu ${MIN_PASSWORD} ký tự`;
  if (password !== confirm) return "Mật khẩu nhập lại không khớp";
  return "";
}
