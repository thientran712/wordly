import SwiftUI

/// Ô tìm kiếm Cozy: viên trắng bóng đặc, icon kính lúp, không tự viết hoa/sửa chữ.
struct CozySearchField: View {
    let prompt: String
    @Binding var text: String
    var accessibilityLabel: String?

    var body: some View {
        HStack(spacing: 8) {
            CozyIcon(icon: .kSearch, size: 22).foregroundStyle(Cozy.Color.inkSoft)
            TextField(prompt, text: $text)
                .cozyText(.body)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .accessibilityLabel(accessibilityLabel ?? prompt)
            if !text.isEmpty {
                Button { text = "" } label: { CozyIcon(icon: .kClose, size: 18).foregroundStyle(Cozy.Color.inkSoft) }
                    .buttonStyle(.plain)
                    .frame(width: 44, height: 44)
                    .accessibilityLabel("Xoá ô tìm")
            }
        }
        .padding(.leading, 14)
        .padding(.trailing, text.isEmpty ? 14 : 0)
        .frame(minHeight: 48)
        .background(Capsule().fill(Cozy.Color.card))
        .background(Capsule().fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
        .padding(.bottom, Cozy.Shadow.chipY)
    }
}
