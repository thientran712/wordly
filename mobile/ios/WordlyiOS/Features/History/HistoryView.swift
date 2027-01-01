import SwiftUI

/// Sheet Lịch sử dịch (màn Dịch › "Xem hết"): mở lại, phát âm, xoá (nhấn giữ), xoá mục chưa lưu, hoàn tác.
/// Lát G UI Cozy: giao diện Cozy; HistoryViewModel + API giữ nguyên.
struct HistoryView: View {
    /// Tăng lên khi màn ngoài vừa ghi lịch sử (tự ghi / Lưu) → làm mới ngầm.
    /// Trước đây dùng .id(...) dựng lại cả view mỗi lần: view model mới, số
    /// đếm thành vòng xoay, danh sách tải lại từ đầu ~10s một lần khi đang dịch.
    var reloadToken: Int = 0
    var onPick: ((TranslateHistoryEntry) -> Void)? = nil

    @StateObject private var vm = HistoryViewModel()
    @State private var confirmClear = false   // popup xác nhận "Xoá hết"
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                header
                if vm.isLoading && vm.groups.isEmpty {
                    LoadingStateView()
                } else if vm.groups.isEmpty {
                    EmptyStateView(icon: .kHistory, title: "Chưa có lịch sử", message: "Dịch và lưu từ để hiện ở đây.")
                } else {
                    ForEach(vm.groups, id: \.day) { group in
                        VStack(alignment: .leading, spacing: 6) {
                            Text("\(group.dateLabel.uppercased()) · \(group.entries.count)")
                                .cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                                .accessibilityAddTraits(.isHeader)
                            CozyCard(padding: 0) {
                                VStack(spacing: 0) {
                                    ForEach(Array(group.entries.enumerated()), id: \.element.id) { i, entry in
                                        if i > 0 { Rectangle().fill(Cozy.Color.line).frame(height: 2).padding(.horizontal, 14) }
                                        HistoryEntryRow(entry: entry, onPick: onPick, onDelete: { vm.delete(id: entry.id) })
                                    }
                                }
                            }
                        }
                    }
                    if vm.hasMore { loadMoreButton }
                    if vm.unsavedCount > 0 { clearButton }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 24)
            .padding(.bottom, vm.undo == nil ? 24 : 88)
        }
        .accessibilityIdentifier("historySheet")
        .background(Cozy.Color.bg.ignoresSafeArea())
        .overlay(alignment: .bottom) {
            if let undo = vm.undo {
                CozyToast(icon: .kTrash, message: undo.label, actionLabel: "Hoàn tác") { vm.undoLast() }
                    .padding(.bottom, 16)
                    .transition(.cozyToast(reduceMotion: reduceMotion))
            }
        }
        .animation(CozyMotion.animation(.snappy, reduceMotion: reduceMotion), value: vm.undo)
        .task { await vm.fetchHistory() }
        .onChange(of: reloadToken) { _, _ in Task { await vm.fetchHistory() } }
        .confirmationDialog("Xoá lịch sử dịch?", isPresented: $confirmClear, titleVisibility: .visible) {
            Button("Xoá \(vm.unsavedCount) mục chưa lưu", role: .destructive) { vm.clearUnsaved() }
            Button("Huỷ", role: .cancel) {}
        } message: {
            Text("Các từ bạn đã bấm Lưu sẽ được giữ lại (vẫn có trong quiz, widget và thông báo nhắc ôn). Bạn có thể hoàn tác ngay sau khi xoá.")
        }
    }

    private var header: some View {
        HStack(spacing: 8) {
            CozyIcon(icon: .kHistory, size: 32)
            Text("Lịch sử dịch").cozyText(.title2).accessibilityAddTraits(.isHeader)
            Spacer()
            if !vm.groups.isEmpty { CozyPill(text: "\(vm.totalCount) mục") }
        }
    }

    private var loadMoreButton: some View {
        Button { Task { await vm.loadMore() } } label: { Text(vm.isLoadingMore ? "Đang tải…" : "Tải thêm") }
            .buttonStyle(CozyButtonStyle(tone: .white, block: true, loading: vm.isLoadingMore))
            .disabled(vm.isLoadingMore)
    }

    /// "Xoá hết" nằm cuối danh sách — trước đây sát mũi tên thu gọn, hay bị bấm nhầm.
    private var clearButton: some View {
        Button { confirmClear = true } label: {
            HStack(spacing: 6) { CozyIcon(icon: .kTrash, size: 22); Text("Xoá lịch sử chưa lưu") }
        }
        .buttonStyle(CozyButtonStyle(tone: .ghost, block: true))
    }
}

// MARK: - Entry Row
/// Một mục: bấm để mở lại ở màn Dịch, nút loa riêng, nhấn giữ để xoá.
struct HistoryEntryRow: View {
    let entry: TranslateHistoryEntry
    var onPick: ((TranslateHistoryEntry) -> Void)?
    var onDelete: (() -> Void)? = nil
    @StateObject private var tts = TTSManager.shared

    var body: some View {
        HStack(alignment: .center, spacing: 8) {
            Button {
                onPick?(entry)
            } label: {
                VStack(alignment: .leading, spacing: 3) {
                    Text(entry.sourceText).cozyText(.title3).foregroundStyle(Cozy.Color.ink).lineLimit(2)
                    Text(entry.translatedText).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).lineLimit(2)
                    HStack(spacing: 6) {
                        tag(entry.direction, fill: Cozy.Color.line)
                        if entry.isSaved == true {
                            // Từ đã lưu sẽ được nhắc ôn tập (quiz, widget, thông báo)
                            HStack(spacing: 2) { CozyIcon(icon: .kBookmark, size: 16); Text("Đã lưu") }
                                .modifier(TagStyle(fill: Cozy.Color.butter100))
                        }
                    }
                    .padding(.top, 2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                // .plain chỉ nhận chạm ở phần có nội dung — thiếu dòng này thì bấm
                // vào khoảng trống giữa dòng không có tác dụng.
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            CozyIconButton(.kSpeaker, label: "Phát âm \(entry.sourceText)") { tts.toggle(entry.sourceText, lang: entry.speakLang) }
                .speakLocked(tts, text: entry.sourceText, lang: entry.speakLang)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
        .contextMenu {
            if let onDelete {
                Button(role: .destructive, action: onDelete) {
                    Label("Xoá khỏi lịch sử", systemImage: "trash")
                }
            }
        }
    }

    private func tag(_ text: String, fill: Color) -> some View {
        Text(text).modifier(TagStyle(fill: fill))
    }

    private struct TagStyle: ViewModifier {
        let fill: Color
        func body(content: Content) -> some View {
            content
                .font(.cozy("nunito", weight: 800, size: 11.5, relativeTo: .caption2))
                .foregroundStyle(Cozy.Color.ink)
                .padding(.horizontal, 8)
                .padding(.vertical, 1)
                .background(Capsule().fill(fill))
        }
    }
}

// MARK: - Group Model
struct HistoryGroup: Equatable {
    let day: String
    let dateLabel: String
    var entries: [TranslateHistoryEntry]
}

// MARK: - ViewModel
@MainActor
final class HistoryViewModel: ObservableObject {
    @Published var groups: [HistoryGroup] = []
    @Published var isLoading = false
    @Published var isLoadingMore = false
    @Published var hasMore = false
    private var offset = 0
    private let pageSize = 20

    var totalCount: Int { groups.reduce(0) { $0 + $1.entries.count } }

    /// Giữ dữ liệu đang hiện trong lúc tải lại — chỉ lần đầu (chưa có gì) mới
    /// hiện vòng xoay.
    func fetchHistory() async {
        isLoading = true
        offset = 0
        do {
            let resp = try await APIClient.shared.fetchHistory(limit: pageSize, offset: 0)
            groups = group(resp.history)
            hasMore = resp.hasMore
            offset = pageSize
            // Sync widget data
            AppGroupStorage.shared.syncWidgetData(from: resp.history)
        } catch {}
        isLoading = false
    }

    func loadMore() async {
        guard hasMore, !isLoadingMore else { return }
        isLoadingMore = true
        do {
            let resp = try await APIClient.shared.fetchHistory(limit: pageSize, offset: offset)
            merge(resp.history)
            hasMore = resp.hasMore
            offset += pageSize
        } catch {}
        isLoadingMore = false
    }

    /// Thanh "Hoàn tác" sau khi xoá (xoá mềm trên server — khôi phục bằng id)
    struct Undo: Equatable {
        let label: String
        let ids: [String]
        let snapshot: [HistoryGroup]
    }
    @Published var undo: Undo?
    private var undoTask: Task<Void, Never>?

    var unsavedCount: Int { HistoryLogic.unsavedCount(groups) }

    func delete(id: String) {
        let snapshot = groups
        let wasSaved = groups.contains { $0.entries.contains { $0.id == id && $0.isSaved == true } }
        groups = groups.compactMap { g in
            var g = g
            g.entries.removeAll { $0.id == id }
            return g.entries.isEmpty ? nil : g
        }
        Task {
            let ids = (try? await APIClient.shared.deleteHistoryEntry(id: id)) ?? []
            if wasSaved { SavedWordsSignal.shared.changed() }   // tab Đã lưu bỏ từ này ngay
            showUndo("Đã xoá 1 mục", ids: ids, snapshot: snapshot)
        }
    }

    /// "Xoá hết" — chỉ mục CHƯA lưu; từ đã lưu ở lại (server cũng vậy).
    func clearUnsaved() {
        let snapshot = groups
        groups = HistoryLogic.removingUnsaved(groups)
        Task {
            let ids = (try? await APIClient.shared.clearAllHistory()) ?? []
            showUndo("Đã xoá \(ids.count) mục", ids: ids, snapshot: snapshot)
        }
    }

    func undoLast() {
        guard let undo else { return }
        undoTask?.cancel()
        groups = undo.snapshot
        self.undo = nil
        Task {
            do {
                try await APIClient.shared.restoreHistory(ids: undo.ids)
                SavedWordsSignal.shared.changed()
            } catch {
                // Đủ giới hạn từ đã lưu → server từ chối khôi phục: hiện đúng dữ liệu thật + paywall
                if ProStore.shared.handle(error) { await fetchHistory() }
            }
        }
    }

    /// Server cũ (xoá cứng) không trả id → không có gì để hoàn tác → không hiện nút.
    private func showUndo(_ label: String, ids: [String], snapshot: [HistoryGroup]) {
        guard !ids.isEmpty else { return }
        undoTask?.cancel()
        undo = Undo(label: label, ids: ids, snapshot: snapshot)
        undoTask = Task {
            try? await Task.sleep(nanoseconds: 6_000_000_000)
            if !Task.isCancelled { undo = nil }
        }
    }

    private func group(_ entries: [TranslateHistoryEntry]) -> [HistoryGroup] {
        var map: [(String, [TranslateHistoryEntry])] = []
        var keys: [String] = []
        var dict: [String: [TranslateHistoryEntry]] = [:]
        for entry in entries {
            let day = dayKey(for: entry)
            if dict[day] == nil { keys.append(day); dict[day] = [] }
            dict[day]!.append(entry)
        }
        for key in keys { map.append((key, dict[key]!)) }
        let today = isoDate(Date())
        let yesterday = isoDate(Date(timeIntervalSinceNow: -86400))
        return map.map { (day, entries) in
            let label: String
            if day == today { label = "Hôm nay" }
            else if day == yesterday { label = "Hôm qua" }
            else { label = formatDay(day) }
            return HistoryGroup(day: day, dateLabel: label, entries: entries)
        }
    }

    private func merge(_ entries: [TranslateHistoryEntry]) {
        for entry in entries {
            let day = dayKey(for: entry)
            if let idx = groups.firstIndex(where: { $0.day == day }) {
                groups[idx].entries.append(entry)
            } else {
                let today = isoDate(Date())
                let yesterday = isoDate(Date(timeIntervalSinceNow: -86400))
                let label = day == today ? "Hôm nay" : day == yesterday ? "Hôm qua" : formatDay(day)
                groups.append(HistoryGroup(day: day, dateLabel: label, entries: [entry]))
            }
        }
    }

    private func isoDate(_ d: Date) -> String { APIDate.dayKey(d) }
    // Ngày theo múi giờ máy, không cắt chuỗi UTC (lệch 7 tiếng ở VN)
    private func dayKey(for entry: TranslateHistoryEntry) -> String {
        APIDate.parse(entry.savedAt).map { APIDate.dayKey($0) } ?? String(entry.savedAt.prefix(10))
    }
    private func formatDay(_ iso: String) -> String {
        let df = DateFormatter()
        df.dateFormat = "yyyy-MM-dd"
        guard let d = df.date(from: iso) else { return iso }
        df.dateFormat = "EEEE, d/M"
        df.locale = Locale(identifier: "vi_VN")
        return df.string(from: d)
    }
}
