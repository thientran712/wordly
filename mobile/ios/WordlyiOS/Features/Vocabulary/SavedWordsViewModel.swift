import SwiftUI
import Combine

// Dữ liệu Sổ từ → Từ của tôi (NotebookView): từ đã lưu + lượt widget sắp hiện.
// Màn cũ (VocabularyHubView, SavedWordsView, SavedWordDetailSheet) đã thay bằng NotebookView (Phase 2 lát C).

/// Báo "danh sách từ đã lưu vừa đổi" (lưu ở tab Dịch, xoá/hoàn tác ở lịch sử)
/// → tab Đã lưu tải lại ngay, không phải tắt mở app.
@MainActor
final class SavedWordsSignal: ObservableObject {
    static let shared = SavedWordsSignal()
    @Published private(set) var version = 0

    func changed() { version += 1 }
}

@MainActor
final class SavedWordsViewModel: ObservableObject {
    @Published var saved: [TranslateHistoryEntry] = []
    @Published var upcoming: [WidgetWordItem] = []
    @Published var isLoading = true
    /// `.task` chạy lại mỗi lần SavedWordsView được dựng lại (đổi qua "Kho
    /// theo chủ đề" rồi đổi lại) — chỉ tải thật khi chưa có dữ liệu, tránh
    /// gọi lại 4 trang API + refresh bank mỗi lần chuyển tab (cảm giác lag).
    /// Dữ liệu đổi thật thì `SavedWordsSignal` báo và tải lại ngầm.
    private var hasLoadedOnce = false
    private var signalCancellable: AnyCancellable?

    init(signal: SavedWordsSignal? = nil) {
        signalCancellable = (signal ?? .shared).$version
            .dropFirst()
            .sink { [weak self] _ in
                guard let self, self.hasLoadedOnce else { return }
                Task { await self.load() }
            }
    }

    func loadIfNeeded() async {
        guard !hasLoadedOnce else { return }
        await load()
    }

    func load() async {
        hasLoadedOnce = true
        isLoading = saved.isEmpty
        // Hiện ngay bằng dữ liệu đã đồng bộ cho widget từ trước (tức thì,
        // không chờ network) — tránh khoảng trống rồi bật ra đột ngột (giật).
        refreshUpcoming()
        // 1 lần gọi chỉ lấy từ đã lưu (trước đây lật tuần tự tới 4 trang lịch sử
        // rồi tự lọc → tab Đã lưu chờ cả giây mới hiện).
        if let all = try? await APIClient.shared.fetchSavedHistory() {
            // Một từ lưu nhiều lần chỉ hiện một dòng
            var seen = Set<String>()
            saved = all.filter { $0.isSaved == true && seen.insert(WordMix.normalize($0.sourceText)).inserted }
        }
        isLoading = false
        await WidgetSync.refreshBank()
        refreshUpcoming()
    }

    /// 4 lượt tiếp theo widget sẽ hiện — cho người dùng thấy cách trộn từ.
    func refreshUpcoming() {
        let store = AppGroupStorage.shared
        var settings = store.settings
        settings.activeStartMinutes = 0          // xem trước: bỏ qua khung giờ
        settings.activeEndMinutes = 0
        // Ít từ thì lịch quay vòng lại — chỉ lấy mỗi từ một lần
        var ids = Set<String>()
        // Từ kho hiện nghĩa Việt giống trên widget (WidgetMeaning)
        let meaningsVi = store.meaningsVi
        upcoming = Array(WidgetSchedule.entries(words: store.words, bank: store.bank, source: store.wordSource, settings: settings)
            .compactMap(\.word).filter { ids.insert($0.id).inserted }.prefix(4))
            .map { WidgetMeaning.localized($0, cache: meaningsVi) }
    }
}
