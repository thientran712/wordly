import SwiftUI
import UIKit

// MARK: - Colors
// Bảng màu cũ (kiểu Duolingo) đã bỏ ở UI Cozy Phase 2 lát F — mọi màu lấy từ
// token Cozy (Tokens.generated.swift, nguồn design/tokens.json).

// MARK: - Typography
// Web dùng Plus Jakarta Sans cho toàn bộ chữ (next/font). Font được đóng gói
// trong Resources/Fonts (giấy phép OFL).
// Dynamic Type: cỡ truyền vào là cỡ thiết kế ở mức mặc định "Large" — font co
// giãn theo cài đặt cỡ chữ của người dùng (relativeTo kiểu chữ gần nhất), nên ở
// mức mặc định giao diện giữ nguyên như trước. Toàn app chặn trên ở
// `maxDynamicType` (WordlyApp) để bố cục không vỡ.
enum WordlyFonts {
    static let postScriptNames = [
        "PlusJakartaSans-Regular", "PlusJakartaSans-Medium", "PlusJakartaSans-SemiBold",
        "PlusJakartaSans-Bold", "PlusJakartaSans-ExtraBold",
    ]

    /// Cỡ chữ hệ thống lớn nhất app hỗ trợ (đủ cho người cần chữ to, bố cục vẫn dùng được).
    static let maxDynamicType: DynamicTypeSize = .accessibility2

    static func body(_ size: CGFloat, weight: Font.Weight = .regular) -> Font {
        .custom(name(for: weight), size: size, relativeTo: textStyle(for: size))
    }
    /// Tiêu đề lớn — web dùng font-black, Jakarta đậm nhất là ExtraBold (800)
    static func display(_ size: CGFloat) -> Font {
        .custom("PlusJakartaSans-ExtraBold", size: size, relativeTo: textStyle(for: size))
    }
    static func mono(_ size: CGFloat) -> Font {
        .system(size: size, weight: .regular, design: .monospaced)
    }

    /// Kiểu chữ hệ thống có cỡ mặc định gần cỡ thiết kế nhất — quyết định tỉ lệ phóng.
    static func textStyle(for size: CGFloat) -> Font.TextStyle {
        switch size {
        case ..<11.5: return .caption2     // 11
        case ..<12.5: return .caption      // 12
        case ..<14: return .footnote       // 13
        case ..<15.5: return .subheadline  // 15
        case ..<16.5: return .callout      // 16
        case ..<18.5: return .body         // 17
        case ..<21: return .title3         // 20
        case ..<25: return .title2         // 22
        case ..<31: return .title          // 28
        default: return .largeTitle        // 34
        }
    }

    /// Cỡ đã co giãn theo cài đặt cỡ chữ (dùng cho chỗ cần số, như SF Symbol cỡ cố định).
    static func scaled(_ size: CGFloat, traits: UITraitCollection? = nil) -> CGFloat {
        UIFontMetrics(forTextStyle: uiTextStyle(textStyle(for: size)))
            .scaledValue(for: size, compatibleWith: traits)
    }

    private static func uiTextStyle(_ style: Font.TextStyle) -> UIFont.TextStyle {
        switch style {
        case .caption2: return .caption2
        case .caption: return .caption1
        case .footnote: return .footnote
        case .subheadline: return .subheadline
        case .callout: return .callout
        case .body: return .body
        case .title3: return .title3
        case .title2: return .title2
        case .title: return .title1
        case .largeTitle: return .largeTitle
        case .headline: return .headline
        default: return .body
        }
    }

    private static func name(for weight: Font.Weight) -> String {
        switch weight {
        case .medium: return "PlusJakartaSans-Medium"
        case .semibold: return "PlusJakartaSans-SemiBold"
        case .bold: return "PlusJakartaSans-Bold"
        case .heavy, .black: return "PlusJakartaSans-ExtraBold"
        default: return "PlusJakartaSans-Regular"
        }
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
