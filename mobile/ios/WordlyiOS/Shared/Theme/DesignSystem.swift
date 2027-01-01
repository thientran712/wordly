import SwiftUI
import UIKit

// MARK: - Colors
// Bảng màu cũ (kiểu Duolingo) đã bỏ ở UI Cozy Phase 2 lát F — mọi màu lấy từ
// token Cozy (Tokens.generated.swift, nguồn design/tokens.json).

// MARK: - Typography
// Lát G UI Cozy: app + widget chỉ dùng Baloo 2 / Nunito (Resources/Fonts, OFL).
// Kiểu chữ theo vai trò + Dynamic Type nằm ở CozyFont.swift (chỉ app). File này
// widget cũng biên dịch, nên chỉ giữ phần widget cần: chọn file Nunito theo độ đậm.

/// File Nunito đóng gói chỉ có 700/800/900 → độ đậm hệ thống gom về ba mức đó.
enum NunitoFace {
    static func name(for weight: Font.Weight) -> String {
        switch weight {
        case .heavy, .black: return "Nunito-Black"
        case .semibold, .bold: return "Nunito-ExtraBold"
        default: return "Nunito-Bold"
        }
    }
}

extension Font {
    /// Nunito cỡ cố định — dùng ở widget (khung widget cố định, không co giãn theo Dynamic Type).
    static func nunitoFixed(_ size: CGFloat, weight: Font.Weight = .regular) -> Font {
        .custom(NunitoFace.name(for: weight), fixedSize: size)
    }
}

// MARK: - Color Extension
extension Color {
    init(hex: String) {
        let h = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: h).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch h.count {
        case 3: (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6: (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8: (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default: (a, r, g, b) = (255, 0, 0, 0)
        }
        self.init(.sRGB, red: Double(r)/255, green: Double(g)/255, blue: Double(b)/255, opacity: Double(a)/255)
    }

    /// Dùng khi lưu màu người dùng tự chọn (ColorPicker) vào JSON settings.
    /// Giữ cả độ mờ (thanh "Độ mờ" của ColorPicker) — trước đây bỏ alpha nên
    /// kéo độ mờ không có tác dụng.
    func toHex() -> String {
        let ui = UIColor(self)
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        ui.getRed(&r, green: &g, blue: &b, alpha: &a)
        return Self.hexString(red: r, green: g, blue: b, alpha: a)
    }

    /// Đục → "#RRGGBB" (như dữ liệu cũ); có độ mờ → "#AARRGGBB", đúng dạng
    /// `init(hex:)` đọc. Thành phần ngoài 0…1 (màu Display P3) bị kẹp lại.
    static func hexString(red: CGFloat, green: CGFloat, blue: CGFloat, alpha: CGFloat) -> String {
        func byte(_ v: CGFloat) -> Int { Int((min(max(v, 0), 1) * 255).rounded()) }
        let rgb = String(format: "%02X%02X%02X", byte(red), byte(green), byte(blue))
        let a = byte(alpha)
        return a == 255 ? "#\(rgb)" : String(format: "#%02X", a) + rgb
    }
}
