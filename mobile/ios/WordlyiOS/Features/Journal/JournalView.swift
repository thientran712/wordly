import SwiftUI

/// Câu hay (Sổ từ › Câu hay, spec §4.4 ⑨): ghi nhanh câu/bài học gặp trong ngày, nhóm theo ngày.
/// Lát G UI Cozy: giao diện Cozy; JournalViewModel + API giữ nguyên.
struct JournalView: View {
    @StateObject private var vm = JournalViewModel()
    @FocusState private var inputFocused: Bool

    // Nằm trong Sổ từ → Câu hay (NotebookView)
    // — không tự bọc NavigationStack, nếu không sẽ lồng hai stack.
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                composer
                if vm.isLoading && vm.entries.isEmpty {
                    LoadingStateView()
                } else if vm.entries.isEmpty {
                    EmptyStateView(icon: .kBook, title: "Chưa có câu nào",
                                   message: "Ghi lại câu hay đầu tiên bạn gặp hôm nay — đọc lại là nhớ lâu.")
                } else {
                    ForEach(vm.groups, id: \.dateLabel) { group in
                        VStack(alignment: .leading, spacing: 8) {
                            Text(group.dateLabel.uppercased()).cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                                .accessibilityAddTraits(.isHeader)
                            ForEach(group.entries) { entry in
                                JournalEntryRow(entry: entry) { vm.delete(id: entry.id) }
                            }
                        }
                    }
                }
            }
            .padding(16)
            .padding(.bottom, 24)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        .scrollDismissesKeyboard(.interactively)
        .task { await vm.fetch() }
        .refreshable { await vm.fetch() }
    }

    // MARK: - Ô ghi nhanh
    private var composer: some View {
        CozyCard(padding: 14) {
            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 8) {
                    CozyIcon(icon: .kPencil, size: 26)
                    Text("Ghi câu hay hôm nay").cozyText(.title3)
                }
                TextEditor(text: $vm.newContent)
                    .focused($inputFocused)
                    .font(.cozy("nunito", weight: 700, size: 16, relativeTo: .body))
                    .foregroundStyle(Cozy.Color.ink)
                    .scrollContentBackground(.hidden)
                    .frame(minHeight: 72, maxHeight: 140)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(Cozy.Color.bg))
                    .overlay(
                        RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                            .stroke(inputFocused ? Cozy.Color.leaf600 : Cozy.Color.line2, lineWidth: 2)
                    )
                    .overlay(alignment: .topLeading) {
                        if vm.newContent.isEmpty {
                            Text("Câu, bài học, hoặc câu hỏi bạn gặp hôm nay…")
                                .font(.cozy("nunito", weight: 700, size: 16, relativeTo: .body))
                                .foregroundStyle(Cozy.Color.inkGhost)
                                .padding(.horizontal, 15)
                                .padding(.top, 14)
                                .allowsHitTesting(false)
                                .accessibilityHidden(true)
                        }
                    }
                    .accessibilityLabel("Câu hay mới")
                Button {
                    Task { await vm.add(); inputFocused = false }
                } label: {
                    HStack(spacing: 6) {
                        if !vm.isAdding { CozyIcon(icon: .kPlus, size: 22) }
                        Text(vm.isAdding ? "Đang lưu…" : "Thêm vào Câu hay")
                    }
                }
                .buttonStyle(CozyButtonStyle(tone: .primary, block: true, loading: vm.isAdding))
                .disabled(vm.newContent.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || vm.isAdding)
            }
        }
    }
}

// MARK: - Entry Row
/// Một câu: nội dung + thời gian; xoá bấm hai lần (lần đầu đổi sang "Xoá?" trong 2,5 giây).
struct JournalEntryRow: View {
    let entry: JournalEntry
    let onDelete: () -> Void
    @State private var showConfirmDelete = false

    var body: some View {
        CozyCard(padding: 14) {
            HStack(alignment: .top, spacing: 10) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(entry.content)
                        .cozyText(.body)
                        .foregroundStyle(Cozy.Color.ink)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .textSelection(.enabled)
                    Text(timeAgo(entry.createdDate))
                        .cozyText(.bodySoft)
                        .foregroundStyle(Cozy.Color.inkSoft)
                        .monospacedDigit()
                }
                Button {
                    if showConfirmDelete { onDelete() }
                    else {
                        showConfirmDelete = true
                        Task {
                            try? await Task.sleep(nanoseconds: 2_500_000_000)
                            showConfirmDelete = false
                        }
                    }
                } label: {
                    HStack(spacing: 2) {
                        CozyIcon(icon: .kTrash, size: 22)
                        if showConfirmDelete { Text("Xoá?") }
                    }
                    .font(.cozy("baloo", weight: 800, size: 14, relativeTo: .footnote))
                    .foregroundStyle(Cozy.Color.ink)
                    .padding(.horizontal, showConfirmDelete ? 8 : 0)
                    .frame(minWidth: 44, minHeight: 44)
                    .background(Capsule().fill(showConfirmDelete ? Cozy.Color.coral100 : .clear))
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(showConfirmDelete ? "Bấm lần nữa để xoá" : "Xoá câu này")
            }
        }
    }

    private func timeAgo(_ date: Date) -> String {
        let diff = Int(Date().timeIntervalSince(date))
        if diff < 60 { return "vừa xong" }
        if diff < 3600 { return "\(diff / 60) phút trước" }
        if diff < 86400 { return "\(diff / 3600) giờ trước" }
        if diff < 86400 * 7 { return "\(diff / 86400) ngày trước" }
        let df = DateFormatter(); df.dateFormat = "dd/MM/yyyy"; df.locale = Locale(identifier: "vi_VN")
        return df.string(from: date)
    }
}

// MARK: - Group Model
struct JournalGroup {
    let dateLabel: String
    var entries: [JournalEntry]
}

// MARK: - ViewModel
@MainActor
final class JournalViewModel: ObservableObject {
    @Published var entries: [JournalEntry] = []
    @Published var groups: [JournalGroup] = []
    @Published var isLoading = false
    @Published var isAdding = false
    @Published var newContent = ""

    func fetch() async {
        isLoading = true
        do {
            let resp = try await APIClient.shared.fetchJournal()
            entries = resp.entries
            groups = buildGroups(resp.entries)
        } catch {}
        isLoading = false
    }

    func add() async {
        let content = newContent.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !content.isEmpty else { return }
        isAdding = true
        do {
            let entry = try await APIClient.shared.addJournalEntry(content: content)
            entries.insert(entry, at: 0)
            groups = buildGroups(entries)
            newContent = ""
        } catch {}
        isAdding = false
    }

    func delete(id: String) {
        entries.removeAll { $0.id == id }
        groups = buildGroups(entries)
        Task { try? await APIClient.shared.deleteJournalEntry(id: id) }
    }

    private func buildGroups(_ entries: [JournalEntry]) -> [JournalGroup] {
        var map: [(String, [JournalEntry])] = []
        var keys: [String] = []
        var dict: [String: [JournalEntry]] = [:]
        let df = DateFormatter()
        df.dateFormat = "EEEE, d MMMM yyyy"
        df.locale = Locale(identifier: "vi_VN")
        for entry in entries {
            let day = String(entry.createdAt.prefix(10))
            if dict[day] == nil { keys.append(day); dict[day] = [] }
            dict[day]!.append(entry)
        }
        for key in keys { map.append((key, dict[key]!)) }
        return map.map { (_, entries) in
            let date = entries.first!.createdDate
            return JournalGroup(dateLabel: df.string(from: date), entries: entries)
        }
    }
}
