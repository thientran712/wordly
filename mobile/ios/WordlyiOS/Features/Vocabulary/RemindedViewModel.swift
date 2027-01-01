import SwiftUI

/// Sổ từ → chip "Đã nhắc 7 ngày" (NotebookView): từ app đã nhắc 7 ngày qua — thông
/// báo đẩy, widget (và email cũ), gom theo ngày.
@MainActor
final class RemindedViewModel: ObservableObject {
    @Published var sections: [RemindedLogic.Section] = []
    @Published var state: Loadable<Void> = .idle
    private static let pageSize = 50

    func loadIfNeeded() async {
        if case .idle = state { await load() }
    }

    func load() async {
        if sections.isEmpty { state = .loading }
        var all: [RemindedItem] = []
        var offset = 0
        var pages = 0
        do {
            while true {
                let page = try await APIClient.shared.fetchReminded(limit: Self.pageSize, offset: offset)
                all += page.items
                pages += 1
                offset += Self.pageSize
                guard RemindedLogic.shouldLoadMore(lastPage: page.items, hasMore: page.hasMore,
                                                   pagesLoaded: pages, now: Date()) else { break }
            }
            sections = RemindedLogic.group(all, now: Date())
            state = .loaded(())
        } catch {
            if sections.isEmpty { state = .failed("Không tải được danh sách đã nhắc.") }
        }
    }
}
