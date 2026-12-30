import SwiftUI

/// Thẻ trắng bo lg, bóng đặc line-2 lệch 5.
struct CozyCard<Content: View>: View {
    var padding: CGFloat = 16
    @ViewBuilder let content: () -> Content

    var body: some View {
        content()
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .foregroundStyle(Cozy.Color.ink)
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Color.card))
            .background(
                RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
                    .fill(Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY)
            )
            .padding(.bottom, Cozy.Shadow.cardY)
    }
}

/// Bóng đặc dùng chung cho chip/pill (viên tròn).
private struct PillShadow: ViewModifier {
    let fill: Color
    let shadow: Color
    let y: CGFloat
    func body(content: Content) -> some View {
        content
            .background(Capsule().fill(fill))
            .background(Capsule().fill(shadow).offset(y: y))
            .padding(.bottom, y)
    }
}

/// Chip: viên trắng, chữ Baloo 14.
struct CozyChip: View {
    let text: String
    var icon: WordlyIcon?

    var body: some View {
        HStack(spacing: 4) {
            if let icon { CozyIcon(icon: icon, size: 24) }
            Text(text).lineLimit(1)
        }
        .font(.cozy("baloo", weight: 800, size: 14, relativeTo: .subheadline))
        .foregroundStyle(Cozy.Color.ink)
        .padding(.leading, icon == nil ? 12 : 4)
        .padding(.trailing, 12)
        .padding(.vertical, 3)
        .modifier(PillShadow(fill: Cozy.Color.card, shadow: Cozy.Shadow.chipColor, y: Cozy.Shadow.chipY))
    }
}

/// Pill: nhỏ hơn chip, chữ Nunito 12,5 (đếm, nhãn phụ).
struct CozyPill: View {
    let text: String
    var icon: WordlyIcon?

    var body: some View {
        HStack(spacing: 4) {
            if let icon { CozyIcon(icon: icon, size: 18) }
            Text(text).lineLimit(1)
        }
        .font(.cozy("nunito", weight: 800, size: 12.5, relativeTo: .caption))
        .foregroundStyle(Cozy.Color.ink)
        .padding(.horizontal, 10)
        .padding(.vertical, 4)
        .modifier(PillShadow(fill: Cozy.Color.card, shadow: Cozy.Color.line2, y: 2))
    }
}

/// Hàng chip lọc chọn một: chip đang chọn nền leaf-600 chữ trắng (Baloo 18 đậm → đạt AA chữ lớn).
struct CozyFilterChips<Value: Hashable>: View {
    let options: [(value: Value, label: String)]
    @Binding var selection: Value

    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(options, id: \.value) { option in
                    let on = option.value == selection
                    Button { selection = option.value } label: {
                        Text(option.label)
                            .font(.cozy("baloo", weight: 800, size: 18, relativeTo: .headline))
                            .foregroundStyle(on ? Cozy.Color.card : Cozy.Color.ink)
                            .padding(.horizontal, 14)
                            .frame(minHeight: 44)
                            .modifier(PillShadow(fill: on ? Cozy.Color.leaf600 : Cozy.Color.card,
                                                 shadow: on ? Cozy.Color.leaf700 : Cozy.Shadow.chipColor,
                                                 y: Cozy.Shadow.chipY))
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? .isSelected : [])
                }
            }
            .padding(.vertical, 2)
        }
    }
}

/// Huy hiệu Pro Cozy: nền bơ, chữ ink. (ProBadge cũ ở PaywallView, bỏ ở Phase 2.)
struct CozyProBadge: View {
    var small = false

    var body: some View {
        HStack(spacing: 4) {
            CozyIcon(icon: .kPro, size: small ? 18 : 22)
            Text("Pro")
        }
        .font(.cozy("baloo", weight: 800, size: small ? 12 : 14, relativeTo: .caption))
        .foregroundStyle(Cozy.Color.ink)
        .padding(.leading, small ? 2 : 3)
        .padding(.trailing, small ? 8 : 10)
        .padding(.vertical, small ? 1 : 2)
        .modifier(PillShadow(fill: Cozy.Color.butter, shadow: Cozy.Color.butter600, y: 2))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Pro")
    }
}
