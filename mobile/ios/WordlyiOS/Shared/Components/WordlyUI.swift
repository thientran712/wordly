import SwiftUI

// Bộ component dùng chung cho mọi màn — trạng thái trống/lỗi/đang tải, chip, toast —
// theo UI Cozy (spec 2026-12-28 §3.5: ListState có linh vật, chip bóng đặc, toast viên tròn).

// MARK: - Trạng thái tải dữ liệu
enum Loadable<Value> {
    case idle
    case loading
    case loaded(Value)
    case failed(String)

    var value: Value? {
        if case .loaded(let v) = self { return v }
        return nil
    }
    var isLoading: Bool {
        if case .loading = self { return true }
        return false
    }
}

/// Hiển thị đúng một trong: đang tải / lỗi (có nút thử lại) / nội dung.
struct LoadableView<Value, Content: View>: View {
    let state: Loadable<Value>
    var retry: (() -> Void)?
    @ViewBuilder let content: (Value) -> Content

    var body: some View {
        switch state {
        case .idle, .loading:
            LoadingStateView()
        case .failed(let message):
            ErrorStateView(message: message, retry: retry)
        case .loaded(let value):
            content(value)
        }
    }
}

struct LoadingStateView: View {
    var label: String = "Đang tải…"
    var body: some View {
        VStack(spacing: 10) {
            CozyPulse { CozyIcon(icon: .cMochi, size: 56) }
            Text(label).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
        }
        .frame(maxWidth: .infinity, minHeight: 160)
        .accessibilityElement(children: .combine)
    }
}

struct ErrorStateView: View {
    let message: String
    var retry: (() -> Void)?

    var body: some View {
        VStack(spacing: 12) {
            CozyIcon(icon: .kWarning, size: 48)
            Text(message)
                .cozyText(.body)
                .foregroundStyle(Cozy.Color.ink)
                .multilineTextAlignment(.center)
            if let retry {
                Button("Thử lại", action: retry)
                    .buttonStyle(CozyButtonStyle(tone: .white))
            }
        }
        .padding(24)
        .frame(maxWidth: .infinity)
    }
}

struct EmptyStateView: View {
    var icon: WordlyIcon = .cMochi
    let title: String
    var message: String?
    var actionTitle: String?
    var action: (() -> Void)?

    var body: some View {
        VStack(spacing: 10) {
            CozyIcon(icon: icon, size: 72)
            Text(title)
                .cozyText(.title3)
                .foregroundStyle(Cozy.Color.ink)
                .multilineTextAlignment(.center)
            if let message {
                Text(message)
                    .cozyText(.bodySoft)
                    .foregroundStyle(Cozy.Color.inkSoft)
                    .multilineTextAlignment(.center)
            }
            if let actionTitle, let action {
                Button(actionTitle, action: action)
                    .buttonStyle(CozyButtonStyle())
                    .padding(.top, 4)
            }
        }
        .padding(28)
        .frame(maxWidth: .infinity)
    }
}

// MARK: - Khối dựng giao diện
/// Ô icon SF Symbol (chỉ còn màn Alex dùng — Phase 3 vẽ lại thành chat).
struct IconTile: View {
    let systemImage: String
    var color: Color = Cozy.Color.leaf600
    var size: CGFloat = 40

    var body: some View {
        Image(systemName: systemImage)
            .font(.system(size: size * 0.45, weight: .semibold))
            .foregroundStyle(color)
            .frame(width: size, height: size)
            .background(color.opacity(0.14))
            .clipShape(RoundedRectangle(cornerRadius: size * 0.3, style: .continuous))
    }
}

/// Chip lọc Cozy: viên trắng bóng đặc; chọn thì nền lá-600 chữ trắng. Vùng chạm ≥ 44.
struct FilterChip: View {
    let label: String
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
                .lineLimit(1)
                .foregroundStyle(isSelected ? Cozy.Color.card : Cozy.Color.ink)
                .padding(.horizontal, 14)
                .frame(minHeight: 40)
                .background(Capsule().fill(isSelected ? Cozy.Color.leaf600 : Cozy.Color.card))
                .background(Capsule().fill(isSelected ? Cozy.Color.leaf700 : Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
                .padding(.bottom, Cozy.Shadow.chipY)
                .frame(minHeight: 44)
                .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}

/// Nhãn nhỏ: nền màu nhạt, chữ ink (đủ tương phản trên mọi màu Cozy).
struct Badge: View {
    let text: String
    var color: Color = Cozy.Color.leaf600

    var body: some View {
        Text(text)
            .font(.cozy("nunito", weight: 800, size: 11.5, relativeTo: .caption2))
            .foregroundStyle(Cozy.Color.ink)
            .padding(.horizontal, 8)
            .padding(.vertical, 2)
            .background(Capsule().fill(color.opacity(0.22)))
    }
}

struct ProgressRing: View {
    let progress: Double          // 0…1
    var lineWidth: CGFloat = 10
    var color: Color = Cozy.Color.leaf

    var body: some View {
        ZStack {
            Circle().stroke(Cozy.Color.line, lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: max(0, min(1, progress)))
                .stroke(color, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.easeOut(duration: 0.4), value: progress)
        }
    }
}

private struct ToastModifier: ViewModifier {
    @Binding var message: String?
    let icon: WordlyIcon
    let duration: Double
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content
            .overlay(alignment: .bottom) {
                if let text = message {
                    CozyToast(icon: icon, message: text)
                        .padding(.bottom, 24)
                        .padding(.horizontal, 16)
                        .transition(.cozyToast(reduceMotion: reduceMotion))
                        .task(id: text) {
                            try? await Task.sleep(for: .seconds(duration))
                            withAnimation { message = nil }
                        }
                }
            }
            .animation(CozyMotion.animation(.spring(response: 0.35), reduceMotion: reduceMotion), value: message)
    }
}

extension View {
    /// Toast Cozy tự ẩn sau `duration` giây khi `message` khác nil. Mặc định dấu tích;
    /// lỗi (ảnh quá lớn, lỗi mic…) truyền `icon: .kWarning`.
    func toast(_ message: Binding<String?>, icon: WordlyIcon = .kCheck, duration: Double = 2.5) -> some View {
        modifier(ToastModifier(message: message, icon: icon, duration: duration))
    }

    /// Nền chuẩn của một màn hình.
    func screenBackground() -> some View {
        background(Cozy.Color.bg.ignoresSafeArea())
    }
}
