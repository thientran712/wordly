import SwiftUI
import UIKit

// UI Cozy Journey (spec 2026-12-28 §3.3): Baloo 2 cho tiêu đề, Nunito cho thân.
// Cỡ/độ đậm/chiều cao dòng lấy từ Cozy.Typography (sinh từ design/tokens.json).
// Mọi kiểu chữ co giãn theo Dynamic Type (relativeTo), cỡ thiết kế ứng với "Large".

/// Vai trò chữ, khớp các kiểu trong tokens.json.
enum CozyTextRole: String, CaseIterable {
    case display, title1, title2, title3, body, bodySoft, label

    var style: Cozy.TextStyle {
        switch self {
        case .display: Cozy.Typography.display
        case .title1: Cozy.Typography.title1
        case .title2: Cozy.Typography.title2
        case .title3: Cozy.Typography.title3
        case .body: Cozy.Typography.body
        case .bodySoft: Cozy.Typography.bodySoft
        case .label: Cozy.Typography.label
        }
    }

    /// Kiểu chữ hệ thống gần cỡ thiết kế nhất, để Dynamic Type phóng hợp lý.
    var relativeTo: Font.TextStyle {
        switch self {
        case .display: .largeTitle
        case .title1: .title
        case .title2: .title3
        case .title3: .headline
        case .body: .subheadline
        case .bodySoft: .footnote
        case .label: .caption2
        }
    }

    var uiTextStyle: UIFont.TextStyle {
        switch self {
        case .display: .largeTitle
        case .title1: .title1
        case .title2: .title3
        case .title3: .headline
        case .body: .subheadline
        case .bodySoft: .footnote
        case .label: .caption2
        }
    }
}

enum CozyFont {
    /// File tĩnh trong Resources/Fonts (UIAppFonts trong project.yml).
    static let postScriptNames = [
        "Baloo2-SemiBold", "Baloo2-Bold", "Baloo2-ExtraBold",
        "Nunito-Bold", "Nunito-ExtraBold", "Nunito-Black",
    ]

    private static let weightNames = [600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black"]

    static func postScriptName(font: String, weight: Int) -> String {
        let family = font == "baloo" ? "Baloo2" : "Nunito"
        return "\(family)-\(weightNames[weight] ?? "Bold")"
    }

    static func name(_ role: CozyTextRole) -> String {
        postScriptName(font: role.style.font, weight: role.style.weight)
    }

    /// UIFont đã co giãn theo cỡ chữ của `traits` (nil = cài đặt hiện tại).
    static func uiFont(_ role: CozyTextRole, traits: UITraitCollection? = nil) -> UIFont {
        let base = UIFont(name: name(role), size: role.style.size)
            ?? .systemFont(ofSize: role.style.size, weight: .heavy)
        return UIFontMetrics(forTextStyle: role.uiTextStyle).scaledFont(for: base, compatibleWith: traits)
    }

    /// Khoảng cách thêm giữa các dòng để đạt lineHeight của token (đã co giãn cùng cỡ chữ).
    /// Chiều cao dòng thấp làm Baloo cắt dấu chồng (spike a), nên không bao giờ âm.
    static func lineSpacing(_ role: CozyTextRole, traits: UITraitCollection? = nil) -> CGFloat {
        let font = uiFont(role, traits: traits)
        let scale = font.pointSize / role.style.size
        return max(0, role.style.lineHeight * scale - font.lineHeight)
    }
}

extension Font {
    /// `Text("…").font(.cozy(.title1))`. Muốn đủ chiều cao dòng + chữ hoa của nhãn thì dùng `.cozyText(_:)`.
    static func cozy(_ role: CozyTextRole) -> Font {
        .custom(CozyFont.name(role), size: role.style.size, relativeTo: role.relativeTo)
    }

    /// Cỡ riêng của component (chip 14, nhãn CEFR 11…) vẫn co giãn theo Dynamic Type.
    static func cozy(_ font: String, weight: Int, size: CGFloat, relativeTo: Font.TextStyle) -> Font {
        .custom(CozyFont.postScriptName(font: font, weight: weight), size: size, relativeTo: relativeTo)
    }
}

private struct CozyTextModifier: ViewModifier {
    let role: CozyTextRole
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    func body(content: Content) -> some View {
        let traits = UITraitCollection(preferredContentSizeCategory: UIContentSizeCategory(dynamicTypeSize))
        content
            .font(.cozy(role))
            .lineSpacing(CozyFont.lineSpacing(role, traits: traits))
            .tracking(role.style.letterSpacing)
            .textCase(role.style.uppercase ? .uppercase : nil)
    }
}

extension View {
    /// Áp đủ kiểu chữ token: font, chiều cao dòng, giãn chữ, chữ hoa.
    func cozyText(_ role: CozyTextRole) -> some View { modifier(CozyTextModifier(role: role)) }
}

// MARK: - Dynamic Type (trước nằm ở WordlyFonts)
// Cỡ truyền vào là cỡ thiết kế ở mức mặc định "Large"; font co giãn theo kiểu chữ hệ thống
// gần nhất. Toàn app chặn trên ở `maxDynamicType` (WordlyApp) để bố cục không vỡ.
extension CozyFont {
    /// Cỡ chữ hệ thống lớn nhất app hỗ trợ (đủ cho người cần chữ to, bố cục vẫn dùng được).
    static let maxDynamicType: DynamicTypeSize = .accessibility2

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

    /// Cỡ đã co giãn theo cài đặt cỡ chữ (dùng cho chỗ cần số, như icon cỡ cố định).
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
}

/// CHUYỂN TIẾP lát G: tên cũ trỏ sang font Cozy để gỡ Plus Jakarta ngay; xoá khi các màn đã vẽ lại.
enum WordlyFonts {
    static func body(_ size: CGFloat, weight: Font.Weight = .regular) -> Font { .cozyBody(size, weight: weight) }
    static func display(_ size: CGFloat) -> Font { .cozyDisplay(size) }
}

extension Font {
    /// Thay font cũ (Plus Jakarta) ở màn vẽ lại lát F: tiêu đề Baloo 800, thân Nunito 700/800.
    /// Cỡ giữ như cũ, co giãn theo Dynamic Type (CozyFont.textStyle).
    static func cozyDisplay(_ size: CGFloat) -> Font {
        .cozy("baloo", weight: 800, size: size, relativeTo: CozyFont.textStyle(for: size))
    }

    static func cozyBody(_ size: CGFloat, weight: Font.Weight = .regular) -> Font {
        let heavy = weight == .bold || weight == .heavy || weight == .black
        return .cozy("nunito", weight: heavy ? 800 : 700, size: size, relativeTo: CozyFont.textStyle(for: size))
    }
}
