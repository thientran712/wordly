import SwiftUI

// Khối dựng màn cài đặt Cozy (lát G) thay `Form`: nhóm thẻ trắng = `MeGroup`, mỗi dòng
// đệm chuẩn `.cozyRow()`. Công tắc vẫn là `Toggle` hệ thống (VoiceOver + UI test "switch"),
// chỉ nhuộm lá-600.

extension View {
    /// Đệm chuẩn của một dòng trong `MeGroup` (cao ≥ 56, lề 16).
    func cozyRow() -> some View {
        padding(.horizontal, 16)
            .padding(.vertical, 12)
            .frame(maxWidth: .infinity, minHeight: 56, alignment: .leading)
    }
}

/// Dòng công tắc: icon Cozy tuỳ chọn + tiêu đề + mô tả.
struct CozyToggleRow: View {
    var icon: WordlyIcon?
    let title: String
    var subtitle: String?
    var subtitleTint: Color = Cozy.Color.inkSoft
    @Binding var isOn: Bool

    var body: some View {
        Toggle(isOn: $isOn) {
            HStack(spacing: 12) {
                if let icon { CozyIcon(icon: icon, size: 32) }
                VStack(alignment: .leading, spacing: 2) {
                    Text(title).cozyText(.body).foregroundStyle(Cozy.Color.ink)
                    if let subtitle, !subtitle.isEmpty {
                        Text(subtitle).cozyText(.bodySoft).foregroundStyle(subtitleTint)
                    }
                }
            }
        }
        .tint(Cozy.Color.leaf600)
        .cozyRow()
    }
}

/// Thanh chọn một trong vài giá trị (thay `Picker(.segmented)`): nền line, ô chọn trắng.
struct CozySegmented<Value: Hashable>: View {
    let options: [(value: Value, label: String)]
    @Binding var selection: Value

    var body: some View {
        HStack(spacing: 4) {
            ForEach(options, id: \.value) { option in
                let on = option.value == selection
                Button { selection = option.value } label: {
                    Text(option.label)
                        .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
                        .lineLimit(1).minimumScaleFactor(0.8)
                        .foregroundStyle(on ? Cozy.Color.ink : Cozy.Color.inkSoft)
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .background(Capsule().fill(on ? Cozy.Color.card : .clear))
                        .contentShape(Capsule())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(4)
        .background(Capsule().fill(Cozy.Color.line))
    }
}
