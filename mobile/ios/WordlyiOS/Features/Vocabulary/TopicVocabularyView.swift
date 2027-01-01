import SwiftUI

// Kho từ theo chủ đề: lọc theo kỳ thi, chủ đề, trình độ, tìm kiếm; bấm vào từ để xem
// chi tiết, nghe phát âm, lưu, học với Alex.
@MainActor
final class TopicVocabularyViewModel: ObservableObject {
    @Published var exam: String?
    @Published var topic: String?
    @Published var level: String?
    @Published var query = ""
    @Published private(set) var pager = WordPager<TopicWord>()
    @Published var examCounts: [String: Int] = [:]
    @Published var topicCounts: [String: Int] = [:]
    @Published var state: Loadable<Void> = .idle
    @Published var isLoadingMore = false

    private var searchTask: Task<Void, Never>?

    func reload() async {
        state = .loading
        do {
            let r = try await APIClient.shared.fetchWordsByTopic(
                exam: exam, topic: topic, level: level, query: query, offset: 0,
                withCounts: examCounts.isEmpty)
            pager.reset(with: r.words, total: r.total)
            if let c = r.examCounts { examCounts = c }
            if let c = r.topicCounts { topicCounts = c }
            state = .loaded(())
        } catch {
            state = .failed("Không tải được từ vựng. Kiểm tra mạng rồi thử lại nhé.")
        }
    }

    func loadMore() async {
        guard pager.hasMore, !isLoadingMore else { return }
        isLoadingMore = true
        defer { isLoadingMore = false }
        if let r = try? await APIClient.shared.fetchWordsByTopic(
            exam: exam, topic: topic, level: level, query: query, offset: pager.nextOffset, withCounts: false) {
            pager.append(r.words)
        }
    }

    func searchChanged() {
        searchTask?.cancel()
        searchTask = Task {
            try? await Task.sleep(for: .milliseconds(400))
            guard !Task.isCancelled else { return }
            await reload()
        }
    }
}

/// Kho từ (Sổ từ › Kho từ, spec §4.4 ⑨): tìm + lọc theo kỳ thi/chủ đề/trình độ, bấm từ để xem và lưu.
/// Lát G UI Cozy: giao diện Cozy; view model, API và id cho UI test giữ nguyên.
struct TopicVocabularyView: View {
    @StateObject private var vm = TopicVocabularyViewModel()
    @EnvironmentObject private var router: AppRouter
    @State private var selected: TopicWord?
    @State private var showFilters = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                CozySearchField(prompt: "Tìm từ trong kho…", text: $vm.query, accessibilityLabel: "Tìm trong Kho từ")
                filters
                LoadableView(state: vm.state, retry: { Task { await vm.reload() } }) { _ in
                    if vm.pager.items.isEmpty {
                        EmptyStateView(icon: .cBun, title: "Không có từ phù hợp",
                                       message: "Thử bỏ bớt bộ lọc hoặc đổi từ khoá.")
                    } else {
                        list
                    }
                }
            }
            .padding(16)
        }
        .screenBackground()
        .onChange(of: vm.query) { _, _ in vm.searchChanged() }
        .task { if case .idle = vm.state { await vm.reload() } }
        .sheet(item: $selected) { word in
            TopicWordDetailSheet(word: word)
        }
        .sheet(isPresented: $showFilters) { filterSheet }
        // Bấm widget (từ mới trong kho) → mở popup ngay bằng từ + nghĩa trong
        // link, rồi tải đủ chi tiết (ví dụ, cụm từ…) thay vào cùng popup.
        .onChange(of: router.widgetWord, initial: true) { _, link in
            guard let link, link.fromBank else { return }
            router.widgetWord = nil
            let id = link.bankWordId ?? link.id
            selected = TopicWord(id: id, word: link.word, pos: nil, level: nil, defEn: link.meaning, exEn: nil,
                                 phonetic: nil, topic: nil, topicLabel: nil, collocations: nil, usageNotes: nil)
            Task {
                let found = try? await APIClient.shared.fetchWordsByTopic(exam: nil, topic: nil, level: nil,
                                                                          query: link.word, offset: 0, withCounts: false)
                    .words.first { $0.id == id }
                if let found, selected?.id == id { selected = found }
            }
        }
    }

    private var list: some View {
        VStack(alignment: .leading, spacing: 6) {
            if let total = vm.pager.total {
                Text("\(total) từ").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
            }
            CozyCard(padding: 0) {
                LazyVStack(spacing: 0) {
                    ForEach(Array(vm.pager.items.enumerated()), id: \.element.id) { i, word in
                        if i > 0 { Rectangle().fill(Cozy.Color.line).frame(height: 2).padding(.horizontal, 14) }
                        Button { selected = word } label: { TopicWordRow(word: word) }
                            .buttonStyle(.plain)
                            .onAppear {
                                if word.id == vm.pager.items.last?.id { Task { await vm.loadMore() } }
                            }
                    }
                    if vm.isLoadingMore {
                        CozyPulse { CozyIcon(icon: .kSpinner, size: 24) }.padding(12)
                    }
                }
            }
        }
    }

    /// 1 dòng: tóm tắt bộ lọc + nút "Lọc" (trước là 3 hàng chip cuộn ngang chiếm 1/3 màn — N1)
    private var filters: some View {
        let n = VocabCatalog.activeFilterCount(exam: vm.exam, topic: vm.topic, level: vm.level)
        return HStack(spacing: 10) {
            Text(VocabCatalog.filterSummary(exam: vm.exam, topic: vm.topic, level: vm.level))
                .cozyText(.bodySoft)
                .foregroundStyle(Cozy.Color.ink)
                .lineLimit(1)
            Spacer(minLength: 8)
            Button { showFilters = true } label: {
                HStack(spacing: 4) {
                    CozyIcon(icon: .kTarget, size: 22)
                    Text(n > 0 ? "Lọc (\(n))" : "Lọc")
                }
                .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
                .foregroundStyle(Cozy.Color.ink)
                .padding(.leading, 6).padding(.trailing, 14)
                .frame(minHeight: 40)
                .background(Capsule().fill(n > 0 ? Cozy.Color.leaf100 : Cozy.Color.card))
                .background(Capsule().fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
                .padding(.bottom, Cozy.Shadow.chipY)
                .frame(minHeight: 44)
                .contentShape(Capsule())
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("vocabFilterOpen")
        }
    }

    /// Sheet 3 nhóm lọc; chọn là áp ngay, nút đáy ghi số từ để biết trước khi đóng.
    private var filterSheet: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    filterGroup("Kỳ thi", VocabCatalog.exams, selection: \.exam) { vm.examCounts[$0.key] }
                    filterGroup("Chủ đề", VocabCatalog.topics, selection: \.topic) { vm.topicCounts[$0.key] }
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Trình độ").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        FlowLayout(spacing: 8) {
                            ForEach(VocabCatalog.levels, id: \.self) { lv in
                                FilterChip(label: lv, isSelected: vm.level == lv) { set(\.level, vm.level == lv ? nil : lv) }
                            }
                        }
                    }
                }
                .padding(20)
            }
            .safeAreaInset(edge: .bottom) {
                Button { showFilters = false } label: {
                    Text(vm.pager.total.map { "Xem \($0) từ" } ?? "Xem kết quả")
                }
                .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true, loading: vm.state.isLoading))
                .padding(16)
                .background(Cozy.Color.bg)
                .accessibilityIdentifier("vocabFilterApply")
            }
            .screenBackground()
            .navigationTitle("Lọc từ")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
            .toolbar {
                if VocabCatalog.activeFilterCount(exam: vm.exam, topic: vm.topic, level: vm.level) > 0 {
                    ToolbarItem(placement: .topBarLeading) {
                        Button("Bỏ lọc") {
                            vm.exam = nil; vm.topic = nil; vm.level = nil
                            Task { await vm.reload() }
                        }
                        .font(.cozy("nunito", weight: 800, size: 15, relativeTo: .subheadline))
                        .foregroundStyle(Cozy.Color.leaf700)
                    }
                }
            }
        }
        .presentationDetents([.large])
    }

    private func filterGroup(_ title: String, _ options: [VocabCatalog.Option],
                             selection: ReferenceWritableKeyPath<TopicVocabularyViewModel, String?>,
                             count: @escaping (VocabCatalog.Option) -> Int?) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
            FlowLayout(spacing: 8) {
                ForEach(options) { option in
                    let on = vm[keyPath: selection] == option.key
                    FilterChip(label: option.label(count: count(option)), isSelected: on) {
                        set(selection, on ? nil : option.key)
                    }
                }
            }
        }
    }

    private func set(_ keyPath: ReferenceWritableKeyPath<TopicVocabularyViewModel, String?>, _ value: String?) {
        vm[keyPath: keyPath] = value
        Task { await vm.reload() }
    }
}

/// Một hàng trong Kho từ: từ (Baloo) + từ loại + CEFR, nghĩa Việt trước, định nghĩa Anh sau.
struct TopicWordRow: View {
    let word: TopicWord

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 8) {
                Text(word.word).cozyText(.title3).foregroundStyle(Cozy.Color.ink)
                if let pos = word.pos { PosBadge(pos: pos) }
                Spacer(minLength: 4)
                CefrTag(level: word.level)
            }
            // Nghĩa Việt (nếu đã có trong bảng của widget) trước, định nghĩa Anh sau (N2)
            let m = BankWordLogic.meanings(vi: BankWordLogic.cachedVi(word.word), en: word.defEn)
            if !m.main.isEmpty {
                Text(m.main).cozyText(.body).foregroundStyle(Cozy.Color.ink).lineLimit(2)
            }
            if let en = m.secondary {
                Text(en).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).lineLimit(1)
            }
            if let topic = word.topicLabel {
                Text(topic.uppercased()).cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 14).padding(.vertical, 12)
        .contentShape(Rectangle())
    }
}

struct TopicWordDetailSheet: View {
    let word: TopicWord
    @StateObject private var tts = TTSManager.shared
    @EnvironmentObject private var router: AppRouter
    @Environment(\.dismiss) private var dismiss
    @State private var vi: String?
    @State private var saving = false
    @State private var saved = false
    @State private var toast: String?

    private var meanings: (main: String, secondary: String?) { BankWordLogic.meanings(vi: vi, en: word.defEn) }

    var body: some View {
        FitContentSheet {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 8) {
                        if let pos = word.pos { PosBadge(pos: pos) }
                        CefrTag(level: word.level, showName: true)
                    }
                    Text(word.word).cozyText(.display).foregroundStyle(Cozy.Color.ink)
                        .lineLimit(2).minimumScaleFactor(0.6)
                }
                HStack(spacing: 10) {
                    accentButton(.fUs, "US", lang: "en-US")
                    accentButton(.fUk, "UK", lang: "en-GB")
                }
                if !meanings.main.isEmpty {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Nghĩa").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        Text(meanings.main).cozyText(.title2).foregroundStyle(Cozy.Color.ink)
                        if let en = meanings.secondary {
                            Text(en).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                        }
                    }
                }
                if let ex = word.exEn, !ex.isEmpty {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Ví dụ").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        Text("“\(ex)”").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(Cozy.Color.sky100))
                    }
                }
                if let col = word.collocations, !col.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Cụm từ hay đi kèm").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        FlowChips(items: col)
                    }
                }
                if let notes = word.usageNotes, !notes.isEmpty {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Lưu ý khi dùng").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        HStack(alignment: .top, spacing: 8) {
                            CozyIcon(icon: .kBulb, size: 24)
                            Text(notes).cozyText(.body).foregroundStyle(Cozy.Color.ink)
                        }
                    }
                }
                // Lưu từ là bước kích hoạt (từ đã lưu mới vào quiz + widget) → nút chính (N3)
                Button { Task { await save() } } label: {
                    HStack(spacing: 6) {
                        CozyIcon(icon: saved ? .kCheck : .kBookmark, size: 24)
                        Text(saved ? "Đã lưu" : "Lưu từ này")
                    }
                }
                .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true, loading: saving))
                .disabled(saved || saving || BankWordLogic.meaningToSave(vi: vi) == nil)
                .accessibilityIdentifier("bankWordSave")
                if AppRouter.alexPracticeEnabled {
                    Button {
                        dismiss()
                        router.practice(word: word.word, wordId: word.id)
                    } label: {
                        HStack(spacing: 6) { CozyIcon(icon: .kChat, size: 24); Text("Học từ này với Alex") }
                    }
                    .buttonStyle(CozyButtonStyle(tone: .white, block: true))
                }
            }
            .padding(20)
        }
        .screenBackground()
        .toast($toast, icon: .kWarning)
        .task {
            vi = BankWordLogic.cachedVi(word.word)
            // Từ trong kho tra miễn phí (không trừ lượt tra từ mới)
            if let d = try? await APIClient.shared.lookupWord(word.word), !d.shortMeaningVi.isEmpty {
                vi = d.shortMeaningVi
            }
        }
    }

    private func save() async {
        guard let meaning = BankWordLogic.meaningToSave(vi: vi), !saved else { return }
        saving = true
        defer { saving = false }
        do {
            try await APIClient.shared.markSaved(sourceText: word.word, translatedText: meaning, direction: "EN→VI")
            saved = true
            SavedWordsSignal.shared.changed()
            Task {
                await WidgetSync.refresh()
                await ProStore.shared.noteSaved()
            }
        } catch {
            // Hết chỗ lưu (bản miễn phí) → paywall; lỗi khác → báo nhẹ
            if !ProStore.shared.handle(error) { toast = "Không lưu được, thử lại nhé" }
        }
    }

    /// Nút giọng US/UK: cờ luôn đi kèm chữ (spec §3.6).
    private func accentButton(_ flag: WordlyIcon, _ label: String, lang: String) -> some View {
        Button { tts.toggle(word.word, lang: lang) } label: {
            HStack(spacing: 6) {
                CozyIcon(icon: flag, size: 22)
                Text(label)
                CozyIcon(icon: .kSpeaker, size: 22)
            }
        }
        .buttonStyle(CozyButtonStyle(tone: .sky))
        .accessibilityLabel("Phát âm giọng \(label == "US" ? "Mỹ" : "Anh")")
        .speakLocked(tts, text: word.word, lang: lang)
    }
}

/// Các chip xuống dòng tự động.
struct FlowChips: View {
    let items: [String]

    var body: some View {
        FlowLayout(spacing: 8) {
            ForEach(items, id: \.self) { item in
                CozyPill(text: item)
            }
        }
    }
}

/// Layout xếp phần tử theo hàng, tự xuống dòng khi hết chỗ.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowHeight: CGFloat = 0
        for s in subviews {
            let size = s.sizeThatFits(.unspecified)
            if x + size.width > width, x > 0 { x = 0; y += rowHeight + spacing; rowHeight = 0 }
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
        return CGSize(width: width == .infinity ? x : width, height: y + rowHeight)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowHeight: CGFloat = 0
        for s in subviews {
            let size = s.sizeThatFits(.unspecified)
            if x + size.width > bounds.maxX, x > bounds.minX { x = bounds.minX; y += rowHeight + spacing; rowHeight = 0 }
            s.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
    }
}
