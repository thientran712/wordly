import SwiftUI

/// Nút Cozy: bóng đặc lệch xuống, nhấn thì lún bằng đúng bóng (tắt khi Giảm chuyển động).
/// `Button("Lưu từ") { … }.buttonStyle(CozyButtonStyle(tone: .primary))`
struct CozyButtonStyle: ButtonStyle {
    var tone: CozyButtonTone = .primary
    var size: CozyButtonSize = .md
    var block = false
    var loading = false

    func makeBody(configuration: Configuration) -> some View {
        CozyButtonBody(configuration: configuration, tone: tone, size: size, block: block, loading: loading)
    }
}

private struct CozyButtonBody: View {
    let configuration: ButtonStyleConfiguration
    let tone: CozyButtonTone
    let size: CozyButtonSize
    let block: Bool
    let loading: Bool

    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let pressed = configuration.isPressed && isEnabled && !loading
        let lift = CozyMotion.pressOffset(pressed: pressed, reduceMotion: reduceMotion)
        let shadowY = tone.shadowKey == nil ? 0 : Cozy.Shadow.buttonY
        HStack(spacing: 8) {
            if loading {
                CozyPulse { CozyIcon(icon: .kSpinner, size: size.iconSize) }
            }
            configuration.label
        }
        .font(.cozy("baloo", weight: 800, size: size.fontSize, relativeTo: .headline))
        .foregroundStyle(Cozy.Color.token(tone.fgKey))
        .padding(.horizontal, size == .md ? 18 : 22)
        .frame(minHeight: size.minHeight)
        .frame(maxWidth: block ? .infinity : nil)
        .background(
            RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                .fill(tone.bgKey.map { Cozy.Color.token($0) } ?? .clear)
        )
        .background(
            RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                .fill(tone.shadowKey.map { Cozy.Color.token($0) } ?? .clear)
                .offset(y: shadowY - lift)
        )
        .offset(y: lift)
        .padding(.bottom, shadowY)
        .opacity(isEnabled || loading ? 1 : 0.5)
        .animation(CozyMotion.animation(.easeOut(duration: 0.08), reduceMotion: reduceMotion), value: pressed)
        .accessibilityAddTraits(loading ? .updatesFrequently : [])
        .accessibilityValue(loading ? "Đang xử lý" : "")
    }
}

/// Nút chỉ có icon: bắt buộc nhãn đọc màn hình, vùng chạm tối thiểu 44.
struct CozyIconButton: View {
    static let minTouch: CGFloat = 44
    static func touchSize(for size: CGFloat) -> CGFloat { max(minTouch, size) }

    let icon: WordlyIcon
    let label: String
    var size: CGFloat = 44
    var iconSize: CGFloat = 22
    let action: () -> Void

    init(_ icon: WordlyIcon, label: String, size: CGFloat = 44, iconSize: CGFloat = 22, action: @escaping () -> Void) {
        self.icon = icon
        self.label = label
        self.size = size
        self.iconSize = iconSize
        self.action = action
    }

    var body: some View {
        let box = Self.touchSize(for: size)
        Button(action: action) {
            CozyIcon(icon: icon, size: iconSize)
                .foregroundStyle(Cozy.Color.inkSoft)
                .frame(width: box, height: box)
                .background(RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous).fill(Cozy.Color.card))
                .background(
                    RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous)
                        .fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY)
                )
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }
}

/// Nhấp nháy nhẹ cho trạng thái đang tải (như .cz-anim-pulse web); Giảm chuyển động thì đứng yên.
struct CozyPulse<Content: View>: View {
    @ViewBuilder let content: () -> Content
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var dim = false

    var body: some View {
        content()
            .opacity(dim ? 0.45 : 1)
            // Gắn animation vào đúng view này: withAnimation(repeatForever) rò transaction ra cả
            // sheet/màn chứa nó → app không bao giờ đứng yên (XCUITest chờ idle 60 giây mỗi thao tác)
            .animation(CozyMotion.animation(.easeInOut(duration: 0.8).repeatForever(), reduceMotion: reduceMotion), value: dim)
            .onAppear { if !reduceMotion { dim = true } }
    }
}

extension View {
    /// Nền nút chính Cozy cho nút tự vẽ nhãn (giữ nguyên logic loading/disabled của màn cũ):
    /// nền lá, bóng đặc lá đậm lệch xuống như CozyButtonStyle(.primary).
    func cozyPrimaryFill() -> some View {
        self
            .foregroundStyle(Color.white)
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(Cozy.Color.leaf600))
            .background(
                RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                    .fill(Cozy.Color.leaf700).offset(y: Cozy.Shadow.buttonY)
            )
            .padding(.bottom, Cozy.Shadow.buttonY)
    }
}
