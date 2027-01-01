import SwiftUI
import TipKit

/// Trang "Nguồn từ" — dùng chung cho widget màn hình khoá, màn hình chính và
/// thông báo nhắc ôn (spec 2026-10-15-shared-word-source-design.md §5.2).
/// Không hiện số lượng từ (chủ dự án chốt), chỉ giới hạn ghim "x/30".
struct WordSourceView: View {
    @ObservedObject private var store = WordSourceStore.shared

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                // Tiêu đề trang đã là "Nguồn từ" → đầu mục nói nó dùng cho đâu (W5)
                MeGroup("Dùng cho widget và thông báo nhắc ôn",
                        footer: "Chưa có từ đã lưu thì Wordly dùng từ mới trong kho.") {
                    sourceToggle(.kBookmark, "Từ đã lưu", detail: "Những từ bạn bấm Lưu khi dịch", id: "sourceSaved",
                                 isOn: Binding(get: { store.settings.includeSaved },
                                               set: { on in store.update { $0.setIncludeSaved(on) } }))
                    sourceToggle(.kSparkle, "Trộn từ mới trong kho", detail: "1 từ mới sau mỗi 2 từ của bạn, theo trình độ",
                                 id: "sourceBank", locked: store.settings.bankLocked,
                                 isOn: Binding(get: { store.settings.includeBank },
                                               set: { on in store.update { $0.setIncludeBank(on) } }))
                }

                MeGroup("Từ ghim", footer: "Từ ghim được nhắc nhiều gấp đôi.") {
                    NavigationLink { PinnedWordsView() } label: {
                        MeRowLabel(.kPin, "Chọn từ ghim",
                                   "\(store.settings.validPinCount(savedIds: store.savedIds))/\(WordSourceSettings.maxPins) từ")
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("pinnedEntry")
                    VStack(alignment: .leading, spacing: 0) {
                        CozyToggleRow(title: "Chỉ dùng từ ghim",
                                      isOn: Binding(get: { store.settings.pinnedOnly },
                                                    set: { on in store.update { $0.pinnedOnly = on } }))
                            .accessibilityIdentifier("pinnedOnly")
                        if store.settings.pinnedOnly && store.settings.validPinCount(savedIds: store.savedIds) == 0 {
                            HStack(spacing: 6) {
                                CozyIcon(icon: .kWarning, size: 20)
                                Text("Chưa có từ ghim nào — đang dùng nguồn từ ở trên.").cozyText(.bodySoft)
                            }
                            .foregroundStyle(Cozy.Color.ink)
                            .padding(.horizontal, 16).padding(.bottom, 12)
                        }
                    }
                }
            }
            .padding(16)
        }
        .screenBackground()
        .navigationTitle("Nguồn từ")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .onAppear { store.reload() }
    }

    /// Công tắc iOS (trước là ô tick kiểu web). Nguồn duy nhất còn lại → khoá, không tắt được.
    private func sourceToggle(_ icon: WordlyIcon, _ title: String, detail: String, id: String, locked: Bool = false,
                              isOn: Binding<Bool>) -> some View {
        CozyToggleRow(icon: icon, title: title, subtitle: locked ? "Đang là nguồn duy nhất nên luôn bật" : detail, isOn: isOn)
            .disabled(locked)
            .accessibilityIdentifier(id)
    }
}

/// Chọn từ ghim trong danh sách từ đã lưu (chủ dự án chốt). Từ ghim lên đầu.
struct PinnedWordsView: View {
    @ObservedObject private var store = WordSourceStore.shared
    @State private var query = ""
    @State private var toast: String?

    private var words: [WidgetWordItem] {
        let all = store.savedWords
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        let filtered = q.isEmpty ? all : all.filter { $0.word.lowercased().contains(q) || $0.meaning.lowercased().contains(q) }
        let pinned = Set(store.settings.pinnedIds)
        return filtered.filter { pinned.contains($0.id) } + filtered.filter { !pinned.contains($0.id) }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if store.savedWords.isEmpty {
                    EmptyStateView(icon: .kPin, title: "Chưa có từ đã lưu", message: "Lưu từ khi dịch để ghim.")
                } else {
                    CozySearchField(prompt: "Tìm từ đã lưu", text: $query)
                    MeGroup("Đã ghim \(store.settings.validPinCount(savedIds: store.savedIds))/\(WordSourceSettings.maxPins)") {
                        ForEach(words) { w in
                            let on = store.settings.isPinned(w.id)
                            Button {
                                switch store.update({ $0.togglePin(w.id) }) {
                                case .limitReached: toast = "Tối đa \(WordSourceSettings.maxPins) từ ghim"
                                default: break
                                }
                            } label: {
                                HStack(spacing: 12) {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(w.word).cozyText(.title3).foregroundStyle(Cozy.Color.ink)
                                        Text(w.meaning).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).lineLimit(1)
                                    }
                                    Spacer()
                                    CozyIcon(icon: .kPin, size: 28)
                                        .opacity(on ? 1 : 0.3)
                                        .padding(6)
                                        .background(Circle().fill(on ? Cozy.Color.leaf100 : .clear))
                                }
                                .cozyRow()
                                .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            .accessibilityIdentifier("pin.\(w.id)")
                            .accessibilityLabel(w.word)
                            .accessibilityAddTraits(on ? .isSelected : [])
                        }
                    }
                }
            }
            .padding(16)
        }
        .screenBackground()
        .navigationTitle("Từ ghim")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .toast($toast, icon: .kWarning)
    }
}

/// Nút 📌 ghim nhanh trong popup chi tiết từ đã lưu.
struct QuickPinButton: View {
    let id: String
    @ObservedObject private var store = WordSourceStore.shared
    @Binding var toast: String?

    var body: some View {
        let on = store.settings.isPinned(id)
        Button {
            PinTip().invalidate(reason: .actionPerformed)
            // Nút tự đổi chữ "Ghim"/"Đã ghim" → không cần thông báo đè lên ví dụ; chỉ báo khi chạm giới hạn (S4)
            if case .limitReached = store.update({ $0.togglePin(id) }) {
                toast = "Tối đa \(WordSourceSettings.maxPins) từ ghim"
            }
        } label: {
            HStack(spacing: 4) {
                CozyIcon(icon: .kPin, size: 22)
                Text(on ? "Đã ghim" : "Ghim")
            }
            .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
            .foregroundStyle(on ? Cozy.Color.card : Cozy.Color.ink)
            .padding(.leading, 8).padding(.trailing, 12)
            .frame(height: 44)
            .background(Capsule().fill(on ? Cozy.Color.leaf600 : Cozy.Color.card))
            .background(Capsule().fill(on ? Cozy.Color.leaf700 : Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
            .padding(.bottom, Cozy.Shadow.chipY)
        }
        .accessibilityIdentifier("quickPin")
        .popoverTip(PinTip())
        .accessibilityLabel(on ? "Bỏ ghim" : "Ghim từ này")
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}
