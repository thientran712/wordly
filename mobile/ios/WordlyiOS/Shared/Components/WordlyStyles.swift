import SwiftUI

// Kiểu dùng chung còn lại (thẻ, ô nhập, logo) — chỉ ở app, không vào widget.
// Lát F UI Cozy: tách khỏi DesignSystem.swift (file đó widget cũng biên dịch, không có token Cozy)
// và đổi sang màu Cozy.

// MARK: - View Modifiers
// Thẻ Cozy: nền trắng bo lg, bóng đặc line-2 (spec §3.4) — cùng kiểu CozyCard.
struct WordlyCard: ViewModifier {
    var padding: CGFloat = 20

    func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Color.card))
            .background(
                RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
                    .fill(Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY)
            )
            .padding(.bottom, Cozy.Shadow.cardY)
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

extension View {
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
