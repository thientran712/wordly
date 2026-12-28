import SwiftUI
import UIKit

// MARK: - Colors
// Khớp web/src/app/globals.css (bảng màu kiểu Duolingo). Màu tự đổi theo chế độ
// sáng/tối của hệ thống — ThemeManager đặt preferredColorScheme cho cả app.
// Sửa màu ở web thì sửa ở đây, và cập nhật DesignSystemTests.
enum WordlyColors {
    // Brand — cùng màu ở cả hai chế độ
    static let electric        = Color(hex: "#58CC02")
    static let electricDark    = Color(hex: "#58A700")   // --electric-muted
    static let electricBorder  = Color(hex: "#58CC02").opacity(0.3)
    static let electricSubtle  = adaptive(light: Color(hex: "#58CC02").opacity(0.08), dark: Color(hex: "#58CC02").opacity(0.12))
    static let onElectric      = Color.white            // chữ trên nút xanh
    /// Màu nền phẳng của logo/app icon (Brand.xcassets/Logo, AppIcon) — một màu duy nhất
    static let logoGreen       = Color(hex: "#6BCA03")

    // Màu nhấn theo nhóm
    static let duoBlue   = Color(hex: "#1CB0F6")
    static let duoOrange = Color(hex: "#FF9600")
    static let duoPurple = Color(hex: "#CE82FF")
    static let duoYellow = Color(hex: "#FFC800")

    // Nền + chữ
    static let background      = adaptive(light: "#FFFFFF", dark: "#131F24")   // --cream
    static let surface         = adaptive(light: "#F7F7F7", dark: "#1A2930")
    static let surfaceElevated = adaptive(light: "#FFFFFF", dark: "#1F2E36")
    static let cardBG          = adaptive(light: "#FFFFFF", dark: "#1F2E36")
    // Chế độ sáng đậm hơn web một chút (12/10/2026) — bản web (#3C3C3C/#777777/
    // #AFAFAF/#E5E5E5) trên nền trắng trông nhạt, nhất là tab Dịch.
    static let cardBorder      = adaptive(light: Color(hex: "#D9D9D9"), dark: Color.white.opacity(0.08))
    static let ink             = adaptive(light: "#2B2B2B", dark: "#FFFFFF")
    static let inkSoft         = adaptive(light: "#5E5E5E", dark: "#AFAFAF")
    static let inkGhost        = adaptive(light: "#8C8C8C", dark: "#6B7A80")
    static let divider         = adaptive(light: Color(hex: "#D9D9D9"), dark: Color.white.opacity(0.08))
    static let hoverBG         = adaptive(light: Color(hex: "#F7F7F7"), dark: Color.white.opacity(0.06))
    static let inputBG         = adaptive(light: Color(hex: "#F7F7F7"), dark: Color.white.opacity(0.05))
    static let inputBorder     = adaptive(light: Color(hex: "#E5E5E5"), dark: Color.white.opacity(0.12))

    // Ngữ nghĩa
    static let error        = Color(hex: "#FF4B4B")
    static let errorSoft    = adaptive(light: Color(hex: "#FFDFE0"), dark: Color(hex: "#FF4B4B").opacity(0.15))
    static let errorBorder  = adaptive(light: Color(hex: "#FFB3B3"), dark: Color(hex: "#FF4B4B").opacity(0.3))
    static let grass        = adaptive(light: "#58A700", dark: "#89E219")      // --grass-text
    static let grassSoft    = adaptive(light: Color(hex: "#58CC02").opacity(0.1), dark: Color(hex: "#89E219").opacity(0.12))
    static let sunshine     = Color(hex: "#FFC800")
    static let sunshineText = adaptive(light: "#A87B00", dark: "#FFC800")
    static let sunshineSoft = adaptive(light: Color(hex: "#FFF3C4"), dark: Color(hex: "#FFC800").opacity(0.12))

    // Hàm cũ nhận `scheme` — giữ để không phải sửa mọi chỗ gọi; giờ trả về
    // màu tự đổi theo chế độ nên tham số không còn ảnh hưởng.
    static func bg(scheme: ColorScheme) -> Color { background }
    static func cardBG(scheme: ColorScheme) -> Color { cardBG }
    static func ink(scheme: ColorScheme) -> Color { ink }
    static func inkSoft(scheme: ColorScheme) -> Color { inkSoft }
    static func surfaceElevated(scheme: ColorScheme) -> Color { surfaceElevated }
    static func divider(scheme: ColorScheme) -> Color { divider }
    static func inputBG(scheme: ColorScheme) -> Color { inputBG }

    private static func adaptive(light: String, dark: String) -> Color {
        adaptive(light: Color(hex: light), dark: Color(hex: dark))
    }
    private static func adaptive(light: Color, dark: Color) -> Color {
        let l = UIColor(light), d = UIColor(dark)
        return Color(UIColor { $0.userInterfaceStyle == .dark ? d : l })
    }
}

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

// MARK: - View Modifiers
// Theo web/src/components/ui/Card.js: bo 16, viền 1px, không đổ bóng.
struct WordlyCard: ViewModifier {
    var padding: CGFloat = 20

    func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(WordlyColors.cardBG as Color)
            .clipShape(RoundedRectangle(cornerRadius: 16))
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(WordlyColors.cardBorder, lineWidth: 1)
            )
    }
}

// Theo Input.js: nền --input-bg, viền --input-border, bo 12; focus viền xanh.
struct WordlyInputStyle: ViewModifier {
    var isFocused: Bool = false

    func body(content: Content) -> some View {
        content
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .background(WordlyColors.inputBG)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(isFocused ? WordlyColors.electric : WordlyColors.inputBorder,
                            lineWidth: isFocused ? 2 : 1)
            )
    }
}

/// `.font(.system(size:))` nhưng co giãn theo Dynamic Type (@ScaledMetric).
struct ScaledSystemFont: ViewModifier {
    @ScaledMetric private var size: CGFloat
    private let weight: Font.Weight
    private let design: Font.Design

    init(size: CGFloat, weight: Font.Weight, design: Font.Design) {
        _size = ScaledMetric(wrappedValue: size, relativeTo: WordlyFonts.textStyle(for: size))
        self.weight = weight
        self.design = design
    }

    func body(content: Content) -> some View {
        content.font(.system(size: size, weight: weight, design: design))
    }
}

extension View {
    /// Thay `.font(.system(size:weight:))` ở màn hình thật (không dùng cho mô phỏng widget/màn khoá).
    func scaledSystemFont(size: CGFloat, weight: Font.Weight = .regular, design: Font.Design = .default) -> some View {
        modifier(ScaledSystemFont(size: size, weight: weight, design: design))
    }

    func wordlyCard(padding: CGFloat = 20) -> some View {
        modifier(WordlyCard(padding: padding))
    }
    func wordlyInputStyle(focused: Bool = false) -> some View {
        modifier(WordlyInputStyle(isFocused: focused))
    }
}

// MARK: - Logo
// Logo gấu của web (web/public, cùng hình với app icon). Thay emoji 🌈 cũ.
struct WordlyLogo: View {
    var size: CGFloat

    var body: some View {
        Image("Logo")
            .resizable()
            .scaledToFill()
            .frame(width: size, height: size)
            .clipShape(RoundedRectangle(cornerRadius: size * 0.22, style: .continuous))
    }
}

// MARK: - Buttons (theo Button.js của web)
// primary: nền xanh, chữ trắng, bo 12, bóng xanh nhẹ
struct ElectricButtonStyle: ButtonStyle {
    var isLoading: Bool = false
    var isFullWidth: Bool = false

    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 8) {
            if isLoading {
                ProgressView()
                    .tint(WordlyColors.onElectric)
                    .scaleEffect(0.8)
            }
            configuration.label
        }
        .font(WordlyFonts.body(15, weight: .semibold))
        .frame(maxWidth: isFullWidth ? .infinity : nil)
        .padding(.horizontal, 24)
        .padding(.vertical, 14)
        .background(WordlyColors.electric)
        .foregroundStyle(WordlyColors.onElectric)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: WordlyColors.electric.opacity(0.3), radius: 8, y: 2)
        .scaleEffect(configuration.isPressed ? 0.95 : 1)
        .animation(.spring(response: 0.2), value: configuration.isPressed)
    }
}

// secondary: nền --hover-bg, chữ --ink, viền --card-border
struct GhostButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(WordlyFonts.body(15, weight: .semibold))
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
            .background(WordlyColors.hoverBG)
            .foregroundStyle(WordlyColors.ink)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(WordlyColors.cardBorder, lineWidth: 1)
            )
            .scaleEffect(configuration.isPressed ? 0.95 : 1)
            .animation(.spring(response: 0.2), value: configuration.isPressed)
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

// MARK: - ThemeManager
@MainActor
final class ThemeManager: ObservableObject {
    static let shared = ThemeManager()
    @Published var colorScheme: ColorScheme? = .dark

    func apply(_ name: String) {
        colorScheme = name == "light" ? .light : .dark
    }
    func toggle() -> String {
        let next: ColorScheme = colorScheme == .dark ? .light : .dark
        colorScheme = next
        return next == .dark ? "dark" : "light"
    }
}

// MARK: - FSRS State badge
struct FSRSBadge: View {
    let state: String

    private var config: (label: String, color: Color, bg: Color, emoji: String) {
        switch state {
        case "review":     return ("Ôn tập",   WordlyColors.electric, WordlyColors.electricSubtle, "🌿")
        case "relearning": return ("Học lại",  WordlyColors.sunshine,  WordlyColors.sunshineSoft, "🔁")
        default:           return ("Đang học", WordlyColors.error,     WordlyColors.errorSoft,    "🌱")
        }
    }

    var body: some View {
        Text("\(config.emoji) \(config.label)")
            .font(WordlyFonts.body(10, weight: .bold))
            .foregroundStyle(config.color)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(config.bg)
            .clipShape(Capsule())
    }
}

struct LevelBadge: View {
    let level: String

    var body: some View {
        Text(level)
            .font(WordlyFonts.body(10, weight: .bold))
            .foregroundStyle(WordlyColors.electric)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(WordlyColors.electricSubtle)
            .clipShape(Capsule())
            .overlay(Capsule().stroke(WordlyColors.electricBorder, lineWidth: 1))
    }
}
