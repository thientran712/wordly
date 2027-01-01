import SwiftUI

/// Thanh chọn chế độ ở đầu một tab (vd. Alex | Vòng quay ở Luyện nói) — kiểu Cozy:
/// nền line, ô chọn trắng.
struct HubPicker<Option: Hashable>: View {
    let options: [Option]
    @Binding var selection: Option
    let title: (Option) -> String
    var icon: ((Option) -> WordlyIcon)? = nil
    @Namespace private var ns

    var body: some View {
        HStack(spacing: 4) {
            ForEach(options, id: \.self) { option in
                let on = option == selection
                Button {
                    withAnimation(.snappy(duration: 0.25)) { selection = option }
                } label: {
                    HStack(spacing: 6) {
                        if let icon { CozyIcon(icon: icon(option), size: 22) }
                        Text(title(option)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                    .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
                    .foregroundStyle(on ? Cozy.Color.ink : Cozy.Color.inkSoft)
                    .frame(maxWidth: .infinity, minHeight: 40)
                    .background {
                        if on {
                            Capsule().fill(Cozy.Color.card)
                                .matchedGeometryEffect(id: "pill", in: ns)
                        }
                    }
                    .contentShape(Capsule())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(4)
        .background(Capsule().fill(Cozy.Color.line))
        .padding(.horizontal, 16)
        .padding(.top, 6)
        .padding(.bottom, 8)
    }
}
