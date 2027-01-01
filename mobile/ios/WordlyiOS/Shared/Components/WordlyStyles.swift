import SwiftUI

// Kiểu dùng chung còn lại từ giao diện cũ (thẻ, ô nhập, nút, huy hiệu) — chỉ ở app, không vào widget.
// Lát F UI Cozy: tách khỏi DesignSystem.swift (file đó widget cũng biên dịch, không có token Cozy)
// và đổi sang màu Cozy.

// MARK: - View Modifiers
// Theo web/src/components/ui/Card.js: bo 16, viền 1px, không đổ bóng.
struct WordlyCard: ViewModifier {
    var padding: CGFloat = 20

    func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(Cozy.Color.card as Color)
            .clipShape(RoundedRectangle(cornerRadius: 16))
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Cozy.Color.line2, lineWidth: 1)
            )
    }
}

// Ô nhập Cozy: nền trắng, viền line-2 dày 2, bo md; đang gõ thì viền lá.
struct WordlyInputStyle: ViewModifier {
    var isFocused: Bool = false

    func body(content: Content) -> some View {
        content
            .font(.cozy("nunito", weight: 700, size: 16, relativeTo: .body))
            .foregroundStyle(Cozy.Color.ink)
            .padding(.horizontal, 16)
            .frame(minHeight: 52)
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(Cozy.Color.card))
            .overlay(
                RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                    .stroke(isFocused ? Cozy.Color.leaf600 : Cozy.Color.line2, lineWidth: 2)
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
                    .tint(Cozy.Color.card)
                    .scaleEffect(0.8)
            }
            configuration.label
        }
        .font(WordlyFonts.body(15, weight: .semibold))
        .frame(maxWidth: isFullWidth ? .infinity : nil)
        .padding(.horizontal, 24)
        .padding(.vertical, 14)
        .background(Cozy.Color.leaf600)
        .foregroundStyle(Cozy.Color.card)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .shadow(color: Cozy.Color.leaf600.opacity(0.3), radius: 8, y: 2)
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
            .background(Cozy.Color.bg)
            .foregroundStyle(Cozy.Color.ink)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Cozy.Color.line2, lineWidth: 1)
            )
            .scaleEffect(configuration.isPressed ? 0.95 : 1)
            .animation(.spring(response: 0.2), value: configuration.isPressed)
    }
}

// MARK: - FSRS State badge
struct FSRSBadge: View {
    let state: String

    private var config: (label: String, color: Color, bg: Color, emoji: String) {
        switch state {
        case "review":     return ("Ôn tập",   Cozy.Color.leaf600, Cozy.Color.leaf100, "🌿")
        case "relearning": return ("Học lại",  Cozy.Color.butter,  Cozy.Color.butter100, "🔁")
        default:           return ("Đang học", Cozy.Color.coral600,     Cozy.Color.coral100,    "🌱")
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
            .foregroundStyle(Cozy.Color.leaf700)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(Cozy.Color.leaf100)
            .clipShape(Capsule())
            .overlay(Capsule().stroke(Cozy.Color.leaf600.opacity(0.3), lineWidth: 1))
    }
}
