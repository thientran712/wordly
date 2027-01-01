import SwiftUI

/// Linh vật nói: nhân vật + bong bóng thoại. `animate` nhún nhẹ (tắt khi Giảm chuyển động).
struct SpeechBubble<Content: View>: View {
    var character: WordlyIcon = .cMochi
    var characterLabel: String?
    var animate = false
    @ViewBuilder let content: () -> Content

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var up = false

    var body: some View {
        HStack(alignment: .bottom, spacing: 8) {
            CozyIcon(icon: character, size: 56, label: characterLabel)
                .offset(y: up ? -4 : 0)
                .onAppear {
                    guard animate, let a = CozyMotion.animation(.easeInOut(duration: 1.2).repeatForever(), reduceMotion: reduceMotion) else { return }
                    withAnimation(a) { up = true }
                }
            content()
                .font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
                .foregroundStyle(Cozy.Color.ink)
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(CozyBubbleShape().fill(Cozy.Color.card))
                .background(CozyBubbleShape().fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
                .padding(.bottom, Cozy.Shadow.chipY)
        }
    }
}

/// Bo 18 ba góc, góc dưới trái 5 (đuôi bong bóng hướng về nhân vật).
private struct CozyBubbleShape: Shape {
    func path(in rect: CGRect) -> Path {
        UnevenRoundedRectangle(topLeadingRadius: 18, bottomLeadingRadius: 5, bottomTrailingRadius: 18,
                               topTrailingRadius: 18, style: .continuous).path(in: rect)
    }
}

/// Toast viên tròn: icon + chữ + nút hành động tuỳ chọn (Hoàn tác). VoiceOver đọc ngay khi hiện.
struct CozyToast: View {
    var icon: WordlyIcon = .kCheck
    let message: String
    var actionLabel: String?
    var action: (() -> Void)?

    var body: some View {
        HStack(spacing: 8) {
            CozyIcon(icon: icon, size: 28)
            Text(message).padding(.trailing, actionLabel == nil ? 8 : 0)
            if let actionLabel {
                Button { action?() } label: {
                    HStack(spacing: 4) {
                        CozyIcon(icon: .kUndo, size: 24)
                        Text(actionLabel)
                    }
                    .padding(.leading, 4)
                    .padding(.trailing, 12)
                    .frame(minHeight: 36)
                    .background(Capsule().fill(Cozy.Color.sky100))
                }
                .buttonStyle(.plain)
                .accessibilityLabel(actionLabel)
            }
        }
        .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
        .foregroundStyle(Cozy.Color.ink)
        .padding(4)
        .padding(.trailing, 2)
        .background(Capsule().fill(Cozy.Color.card))
        .background(Capsule().fill(Cozy.Color.line2).offset(y: 4))
        .shadow(color: Color(red: 120 / 255, green: 70 / 255, blue: 40 / 255).opacity(0.3), radius: 10, y: 10)
        .accessibilityElement(children: .contain)
        .onAppear { UIAccessibility.post(notification: .announcement, argument: message) }
    }
}

extension AnyTransition {
    /// Toast trượt lên + hiện dần; Giảm chuyển động chỉ hiện dần.
    static func cozyToast(reduceMotion: Bool) -> AnyTransition {
        reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity)
    }
}
