import SwiftUI

/// Thanh tab UI Cozy (spec §4.0, mockup TabBar): 5 tab, tab đang chọn có nền lá nhạt + chữ leaf-700.
/// Thanh tab hệ thống bị ẩn (`.toolbar(.hidden, for: .tabBar)` ở từng tab), thanh này nằm ở
/// đáy từng tab (`cozyTabChrome`). Màn trong phiên (quiz) ẩn bằng `AppRouter.tabBarHidden`.
/// UI test tìm bằng định danh `cozyTabBar` / `tab.<tên>` (không còn `app.tabBars`).
struct CozyTabBar: View {
    /// Chiều cao phần nút (không tính vùng an toàn đáy): 6 lề trên + 52 nút.
    static let height: CGFloat = 58
    @Binding var selection: AppRouter.Tab

    var body: some View {
        HStack(spacing: 0) {
            ForEach(AppRouter.Tab.allCases, id: \.self) { tab in
                CozyTabButton(tab: tab, selected: tab == selection) { selection = tab }
            }
        }
        .padding(.horizontal, 6)
        .padding(.top, 6)
        .background(
            Cozy.Color.card
                .overlay(alignment: .top) { Rectangle().fill(Cozy.Color.line).frame(height: 2) }
                .ignoresSafeArea(edges: .bottom)
        )
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("cozyTabBar")
    }
}

private struct CozyTabButton: View {
    let tab: AppRouter.Tab
    let selected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 2) {
                CozyIcon(icon: tab.icon, size: 26)
                    .frame(width: 48, height: 32)
                    .background(Capsule().fill(selected ? Cozy.Color.leaf100 : .clear))
                    .opacity(selected ? 1 : 0.6)
                Text(tab.label)
                    .font(.cozy("nunito", weight: selected ? 900 : 800, size: 11.5, relativeTo: .caption2))
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    // ink-soft (AA) thay ink-ghost của spec cho chữ tab chưa chọn
                    .foregroundStyle(selected ? Cozy.Color.leaf700 : Cozy.Color.inkSoft)
            }
            .frame(maxWidth: .infinity, minHeight: 52)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(tab.label)
        .accessibilityAddTraits(selected ? [.isSelected, .isButton] : .isButton)
        .accessibilityIdentifier("tab.\(tab.rawValue)")
    }
}

/// Gắn thanh tab Cozy vào đáy một tab: ẩn thanh hệ thống, vẽ thanh Cozy đè lên đáy và chừa chỗ cho
/// nội dung cuộn bằng `contentMargins` (đi theo environment nên xuyên qua NavigationStack —
/// `safeAreaInset` gắn ngoài NavigationStack thì ScrollView/List bên trong không nhận, dòng cuối bị che).
private struct CozyTabChrome: ViewModifier {
    @EnvironmentObject private var router: AppRouter

    func body(content: Content) -> some View {
        content
            .toolbar(.hidden, for: .tabBar)
            .contentMargins(.bottom, router.tabBarHidden ? 0 : CozyTabBar.height + 8, for: .scrollContent)
            .contentMargins(.bottom, router.tabBarHidden ? 0 : CozyTabBar.height, for: .scrollIndicators)
            .overlay(alignment: .bottom) {
                if !router.tabBarHidden {
                    CozyTabBar(selection: $router.selectedTab)
                }
            }
    }
}

extension View {
    func cozyTabChrome() -> some View { modifier(CozyTabChrome()) }
}
