import Foundation

/// Kiểm dữ liệu màn "Quên mật khẩu": mã OTP 6 số (GoTrue gửi qua email,
/// `{{ .Token }}` trong mẫu recovery) + mật khẩu mới.
enum ResetPasswordLogic {
    // Khớp GOTRUE_PASSWORD_MIN_LENGTH=8 (infra/vps/supabase/docker-compose.yml) + web MIN_PASSWORD
    static let minPasswordLength = 8

    /// Bỏ khoảng trắng khi người dùng dán mã kiểu "123 456".
    static func normalizedCode(_ code: String) -> String {
        code.filter { !$0.isWhitespace }
    }

    /// Ô mã 6 số: chỉ giữ chữ số, tối đa 6 (dán cả câu trong email vẫn lấy đúng mã)
    static func otpInput(_ raw: String) -> String {
        String(raw.filter(\.isNumber).prefix(6))
    }

    /// Câu báo lỗi; nil = hợp lệ.
    static func error(code: String, password: String, confirm: String) -> String? {
        let c = normalizedCode(code)
        if c.count != 6 || !c.allSatisfy(\.isNumber) { return "Mã xác nhận gồm 6 chữ số trong email" }
        if password.count < minPasswordLength { return "Mật khẩu phải có ít nhất \(minPasswordLength) ký tự" }
        if password != confirm { return "Mật khẩu xác nhận không khớp" }
        return nil
    }
}
