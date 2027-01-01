import SwiftUI

/// ⑨ Sổ từ (spec §4.4, plan Phase 2 lát C): Từ của tôi · Kho từ · Câu hay.
/// Kho từ (TopicVocabularyView) và Câu hay (JournalView) giữ màn + logic có sẵn.
/// Nằm trong NavigationStack của tab Ôn tập (ReviewTabView).
struct NotebookView: View {
    @EnvironmentObject private var router: AppRouter
    @StateObject private var savedVM = SavedWordsViewModel()
    @StateObject private var remindedVM = RemindedViewModel()
    @State private var tab: NotebookLogic.Tab = .mine
    @State private var chip: NotebookLogic.Chip = .all

    var body: some View {
        VStack(spacing: 0) {
            segments
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
                .background(Cozy.Color.bg)
            Group {
                switch tab {
                case .mine: MyWordsCozyView(vm: savedVM, remindedVM: remindedVM, chip: $chip)
                case .bank: TopicVocabularyView()
                case .phrases: JournalView()
                }
            }
            .frame(maxHeight: .infinity)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        .navigationTitle("Sổ từ")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button { router.openPractice() } label: { CozyIcon(icon: .kBack, size: 22) }
                    .accessibilityLabel("Về Ôn tập")
            }
        }
        // Link widget / deep link chọn đúng đoạn (Đã lưu → Từ của tôi, Từ mới → Kho từ)
        .onChange(of: router.vocabMode, initial: true) { _, mode in
            switch mode {
            case .saved: tab = .mine
            case .reminded: tab = .mine; chip = .reminded
            case .topics: tab = .bank
            }
        }
    }

    private var segments: some View {
        HStack(spacing: 4) {
            ForEach(NotebookLogic.Tab.allCases, id: \.self) { t in
                let on = t == tab
                Button { tab = t } label: {
                    Text(t.label)
                        .font(.cozy("baloo", weight: 800, size: 16, relativeTo: .headline))
                        .foregroundStyle(on ? Cozy.Color.ink : Cozy.Color.inkSoft)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(Capsule().fill(on ? Cozy.Color.card : .clear))
                        .contentShape(Capsule())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(on ? [.isSelected, .isButton] : .isButton)
            }
        }
        .padding(4)
        .background(Capsule().fill(Cozy.Color.line))
    }
}

/// Sổ từ → Từ của tôi: thẻ widget, n/30, tìm, chip lọc, nhóm theo độ nhớ, sheet chi tiết.
struct MyWordsCozyView: View {
    @ObservedObject var vm: SavedWordsViewModel
    @ObservedObject var remindedVM: RemindedViewModel
    @Binding var chip: NotebookLogic.Chip
    @EnvironmentObject private var router: AppRouter
    @ObservedObject private var pro = ProStore.shared
    @ObservedObject private var wordSource = WordSourceStore.shared
    @StateObject private var tts = TTSManager.shared
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var query = ""
    @State private var selected: Selection?
    @State private var widgetExpanded = false
    @State private var undo: (label: String, ids: [String])?
    @State private var notice: String?

    struct Selection: Identifiable {
        let entry: TranslateHistoryEntry
        let personal: Bool
        var id: String { entry.id }
    }

    var body: some View {
        let now = Date()
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                widgetCard
                if pro.showsLimits { savedQuota }
                searchField
                CozyFilterChips(options: NotebookLogic.chips.map { c in
                    (value: c, label: c == .due && !vm.isLoading ? "\(c.label) · \(NotebookLogic.dueCount(vm.saved, now: now))" : c.label)
                }, selection: $chip)
                .accessibilityIdentifier("notebookChips")
                if chip == .reminded {
                    remindedList
                } else {
                    wordsList(now: now)
                }
                if let notice {
                    Text(notice).cozyText(.bodySoft).foregroundStyle(Cozy.Color.coral600)
                }
            }
            .padding(16)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        .task { await vm.loadIfNeeded() }
        .refreshable { await vm.load() }
        .onChange(of: chip, initial: true) { _, c in
            if c == .reminded { Task { await remindedVM.loadIfNeeded() } }
        }
        .sheet(item: $selected) { s in
            NotebookWordSheet(entry: s.entry, personal: s.personal,
                              onRated: { updated in replace(updated) },
                              onDelete: { entry in Task { await delete(entry) } })
        }
        // Bấm widget (từ của bạn) → mở sheet chi tiết từ đó
        .onChange(of: router.widgetWord, initial: true) { _, link in
            guard let link, !link.fromBank else { return }
            router.widgetWord = nil
            let entry = vm.saved.first { $0.id == link.id }
                ?? TranslateHistoryEntry(id: link.id, sourceText: link.word, translatedText: link.meaning,
                                         direction: "EN→VI", savedAt: "", isSaved: true)
            selected = Selection(entry: entry, personal: true)
        }
        .overlay(alignment: .bottom) {
            if let undo {
                CozyToast(icon: .kTrash, message: undo.label, actionLabel: "Hoàn tác") { Task { await restore() } }
                    .padding(.bottom, router.tabBarHidden ? 12 : CozyTabBar.height + 12)
                    .transition(.cozyToast(reduceMotion: reduceMotion))
            }
        }
        .animation(.snappy, value: undo?.label)
    }

    // MARK: Danh sách

    @ViewBuilder
    private func wordsList(now: Date) -> some View {
        if vm.isLoading {
            CozyPulse { CozyIcon(icon: .cMochi, size: 88) }.frame(maxWidth: .infinity).padding(24)
        } else if vm.saved.isEmpty {
            emptyNotebook
        } else {
            Text("Từ đã lưu (\(vm.saved.count))").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
            Button { router.openPractice(quiz: true) } label: {
                HStack(spacing: 6) { CozyIcon(icon: .kBolt, size: 24); Text("Ôn \(min(vm.saved.count, 10)) từ này") }
            }
            .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
            let groups = NotebookLogic.groups(NotebookLogic.filter(vm.saved, chip: chip, now: now, query: query,
                                                                   pinnedIds: wordSource.settings.pinnedIds))
            if groups.isEmpty {
                VStack(spacing: 8) {
                    CozyIcon(icon: .cBun, size: 72)
                    Text("Không có từ nào khớp").cozyText(.title3)
                    Text("Thử chip khác hoặc từ khoá khác nhé.").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }
                .frame(maxWidth: .infinity).padding(.vertical, 16)
            }
            ForEach(groups) { g in
                VStack(alignment: .leading, spacing: 6) {
                    Text("\(g.title.uppercased()) · \(g.words.count)").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                    CozyCard(padding: 0) {
                        LazyVStack(spacing: 0) {
                            ForEach(Array(g.words.enumerated()), id: \.element.id) { i, w in
                                if i > 0 { Rectangle().fill(Cozy.Color.line).frame(height: 2).padding(.horizontal, 14) }
                                NotebookWordRow(entry: w, now: now, tts: tts) { selected = Selection(entry: w, personal: true) }
                            }
                        }
                    }
                }
            }
        }
    }

    private var emptyNotebook: some View {
        VStack(spacing: 10) {
            CozyIcon(icon: .cBun, size: 88)
            Text("Sổ từ còn trống").cozyText(.title3)
            Text("Dịch một từ rồi bấm Lưu — từ sẽ vào đây, vào quiz, widget và thông báo nhắc ôn.")
                .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).multilineTextAlignment(.center)
            Button { router.selectedTab = .translate } label: {
                HStack(spacing: 6) { CozyIcon(icon: .kTranslate, size: 22); Text("Đi dịch ngay") }
            }
            .buttonStyle(CozyButtonStyle(tone: .primary))
        }
        .frame(maxWidth: .infinity).padding(.vertical, 20)
    }

    @ViewBuilder
    private var remindedList: some View {
        switch remindedVM.state {
        case .failed(let message):
            VStack(spacing: 10) {
                CozyIcon(icon: .cCat, size: 72)
                Text(message).cozyText(.body)
                Button("Thử lại") { Task { await remindedVM.load() } }.buttonStyle(CozyButtonStyle(tone: .white))
            }
            .frame(maxWidth: .infinity).padding(.vertical, 16)
        case .loaded where remindedVM.sections.isEmpty:
            VStack(spacing: 8) {
                CozyIcon(icon: .cBun, size: 72)
                Text("Chưa nhắc từ nào").cozyText(.title3)
                Text("Bật thông báo nhắc ôn hoặc thêm widget.").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
            }
            .frame(maxWidth: .infinity).padding(.vertical, 16)
        case .loaded:
            Button { router.openPractice(quiz: true) } label: {
                HStack(spacing: 6) { CozyIcon(icon: .kBolt, size: 24); Text("Ôn bằng quiz") }
            }
            .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
            ForEach(remindedVM.sections) { section in
                VStack(alignment: .leading, spacing: 6) {
                    Text(section.title).cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                    CozyCard(padding: 0) {
                        VStack(spacing: 0) {
                            ForEach(Array(section.rows.enumerated()), id: \.element.id) { i, row in
                                if i > 0 { Rectangle().fill(Cozy.Color.line).frame(height: 2).padding(.horizontal, 14) }
                                remindedRow(row)
                            }
                        }
                    }
                }
            }
        default:
            CozyPulse { CozyIcon(icon: .cMochi, size: 88) }.frame(maxWidth: .infinity).padding(24)
        }
    }

    private func remindedRow(_ row: RemindedLogic.Row) -> some View {
        Button {
            if let mine = row.entryId.flatMap({ id in vm.saved.first { $0.id == id } }) {
                selected = Selection(entry: mine, personal: true)
            } else {
                selected = Selection(entry: row.detailEntry, personal: false)
            }
        } label: {
            HStack(spacing: 10) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(row.word).cozyText(.title3)
                    if !row.meaning.isEmpty {
                        Text(row.meaning).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).lineLimit(2)
                    }
                }
                Spacer(minLength: 8)
                VStack(alignment: .trailing, spacing: 2) {
                    Text(RemindedLogic.sourcesLabel(row.sources)).cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                    Text(row.latest, format: .dateTime.hour().minute()).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }
            }
            .padding(.horizontal, 14).padding(.vertical, 10)
            .frame(minHeight: 56)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    // MARK: Đầu màn

    private var searchField: some View {
        HStack(spacing: 8) {
            CozyIcon(icon: .kSearch, size: 22).foregroundStyle(Cozy.Color.inkSoft)
            TextField("Tìm từ hoặc nghĩa…", text: $query)
                .cozyText(.body)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .accessibilityLabel("Tìm trong Sổ từ")
        }
        .padding(.horizontal, 14)
        .frame(minHeight: 48)
        .background(Capsule().fill(Cozy.Color.card))
        .background(Capsule().fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
        .padding(.bottom, Cozy.Shadow.chipY)
    }

    /// Đã lưu x/30 + thanh tiến độ; ≥ 80% mời nâng cấp.
    @ViewBuilder
    private var savedQuota: some View {
        let c = pro.status.limits.savedWords
        if let line = ProCopy.saved(c), let progress = ProCopy.savedProgress(c) {
            CozyCard(padding: 14) {
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Text(line).cozyText(.label)
                        Spacer()
                        if let nudge = ProCopy.savedNudge(c) {
                            Button { pro.present(.limit(.savedWords, c.limit)) } label: {
                                HStack(spacing: 4) { CozyIcon(icon: .kPro, size: 20); Text(nudge) }
                                    .cozyText(.label).foregroundStyle(Cozy.Color.ink)
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel(nudge)
                        }
                    }
                    ProgressView(value: progress)
                        .tint(progress >= 0.8 ? Cozy.Color.coral : Cozy.Color.leaf)
                        .accessibilityIdentifier("savedProgress")
                }
            }
        }
    }

    /// Thẻ "sắp lên widget" gọn một dòng, chạm để xem các từ sắp hiện (giữ từ màn Đã lưu cũ).
    private var widgetCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button { withAnimation(.snappy) { widgetExpanded.toggle() } } label: {
                HStack(spacing: 8) {
                    CozyIcon(icon: .kWidget, size: 26)
                    if let next = vm.upcoming.first {
                        HStack(spacing: 4) {
                            Text("Tiếp theo trên widget:").cozyText(.bodySoft).lineLimit(1)
                            Text(next.word).cozyText(.title3).lineLimit(1)
                        }
                    } else {
                        Text("Widget xen kẽ từ của bạn với từ mới").cozyText(.bodySoft).lineLimit(1)
                    }
                    Spacer(minLength: 4)
                    CozyIcon(icon: .kChevron, size: 20).rotationEffect(.degrees(widgetExpanded ? -90 : 90))
                }
                .foregroundStyle(Cozy.Color.ink)
                .frame(minHeight: 44)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("savedWidgetCard")

            if widgetExpanded {
                if vm.upcoming.isEmpty {
                    Text("Lưu từ khi dịch — widget sẽ xen kẽ từ của bạn với từ mới trong kho theo trình độ.")
                        .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                } else {
                    ForEach(Array(vm.upcoming.enumerated()), id: \.offset) { _, w in
                        HStack(spacing: 10) {
                            CozyIcon(icon: w.fromBank ? .kSparkle : .kBookmark, size: 22)
                            VStack(alignment: .leading, spacing: 1) {
                                Text(w.word).cozyText(.title3)
                                Text(w.meaning).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).lineLimit(1)
                            }
                            Spacer()
                            CozyPill(text: w.fromBank ? "Từ mới" : "Của bạn")
                        }
                    }
                }
                NavigationLink { WidgetSettingsView() } label: { Text("Tuỳ chỉnh widget") }
                    .buttonStyle(CozyButtonStyle(tone: .white, block: true))
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 6)
        .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Color.sky100))
    }

    // MARK: Hành động

    private func replace(_ updated: TranslateHistoryEntry) {
        if let i = vm.saved.firstIndex(where: { $0.id == updated.id }) { vm.saved[i] = updated }
    }

    private func delete(_ entry: TranslateHistoryEntry) async {
        do {
            let ids = try await APIClient.shared.deleteHistoryEntry(id: entry.id)
            selected = nil
            vm.saved.removeAll { $0.id == entry.id }
            let label = "Đã xoá “\(entry.sourceText)”"
            undo = (label, ids.isEmpty ? [entry.id] : ids)
            try? await Task.sleep(for: .seconds(6))
            if undo?.label == label { undo = nil }
        } catch {
            notice = "Chưa xoá được, thử lại nhé."
        }
    }

    private func restore() async {
        guard let u = undo else { return }
        undo = nil
        do {
            try await APIClient.shared.restoreHistory(ids: u.ids)
        } catch {
            notice = "Chưa hoàn tác được, thử lại nhé."
        }
        await vm.load()
    }
}

/// Hàng từ (mockup .wr): từ, nghĩa, MemoryBar, nhãn lần ôn tới, nút phát.
struct NotebookWordRow: View {
    let entry: TranslateHistoryEntry
    let now: Date
    @ObservedObject var tts: TTSManager
    let onOpen: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            Button(action: onOpen) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(entry.sourceText).cozyText(.title3).lineLimit(2)
                    Text(entry.translatedText).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).lineLimit(2)
                    HStack(spacing: 8) {
                        MemoryBar(reviewCount: entry.reviewCount.map(Double.init) ?? 0, state: entry.state)
                        ReviewTag(dueAt: entry.dueAt, now: now)
                    }
                    .padding(.top, 2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            CozyIconButton(.kSpeaker, label: "Phát âm \(entry.sourceText)") { tts.toggle(entry.sourceText, lang: entry.speakLang) }
                .speakLocked(tts, text: entry.sourceText, lang: entry.speakLang)
        }
        .padding(.horizontal, 14).padding(.vertical, 10)
    }
}

/// "hôm nay" (coral) / "sau n ngày" (mint).
struct ReviewTag: View {
    let dueAt: String?
    let now: Date

    var body: some View {
        if let next = NotebookLogic.nextReview(dueAt: dueAt, now: now) {
            Text(next.label.uppercased())
                .cozyText(.label)
                .foregroundStyle(Cozy.Color.ink)
                .padding(.horizontal, 10)
                .background(Capsule().fill(next.tone == .due ? Cozy.Color.coral100 : Cozy.Color.mint100))
                .accessibilityLabel("Lần ôn tới: \(next.label)")
        }
    }
}

/// Chi tiết từ (spec §4.4 ⑨): phát âm, sao chép, ghim, Nhớ rồi / Còn khó / Nhắc thưa hơn, xoá (có hoàn tác).
/// `personal` = từ của chính mình; từ kho trong "Đã nhắc" chỉ xem được.
struct NotebookWordSheet: View {
    let entry: TranslateHistoryEntry
    let personal: Bool
    let onRated: (TranslateHistoryEntry) -> Void
    let onDelete: (TranslateHistoryEntry) -> Void
    @StateObject private var tts = TTSManager.shared
    @State private var current: TranslateHistoryEntry
    @State private var dictionary: TranslateViewModel.DictionaryState = .hidden
    @State private var busy: String?
    @State private var note: String?
    @State private var pinToast: String?

    private static let ratings: [(key: String, label: String, tone: CozyButtonTone)] = [
        ("easy", "Nhớ rồi", .mint), ("hard", "Còn khó", .coral), ("skip_longer", "Nhắc thưa hơn", .white),
    ]

    init(entry: TranslateHistoryEntry, personal: Bool,
         onRated: @escaping (TranslateHistoryEntry) -> Void, onDelete: @escaping (TranslateHistoryEntry) -> Void) {
        self.entry = entry
        self.personal = personal
        self.onRated = onRated
        self.onDelete = onDelete
        _current = State(initialValue: entry)
    }

    private var canLookUp: Bool { entry.direction == "EN→VI" && TranslateLogic.isSingleWord(entry.sourceText) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack(spacing: 8) {
                    CozyIconButton(.kSpeaker, label: "Phát âm") { tts.toggle(entry.sourceText, lang: entry.speakLang) }
                        .speakLocked(tts, text: entry.sourceText, lang: entry.speakLang)
                    CozyIconButton(.kCopy, label: "Sao chép") {
                        UIPasteboard.general.string = entry.sourceText
                        note = "Đã sao chép"
                    }
                    if personal && entry.isSaved == true && entry.direction == "EN→VI" {
                        QuickPinButton(id: entry.id, toast: $pinToast)
                    }
                    Spacer()
                }
                // Hàng riêng: chung hàng với 3 nút thì chật, "Ghim" và nhãn lịch ôn bị gãy chữ
                if personal {
                    HStack(spacing: 8) {
                        MemoryBar(reviewCount: current.reviewCount.map(Double.init) ?? 0, state: current.state)
                        ReviewTag(dueAt: current.dueAt, now: Date())
                    }
                }

                switch dictionary {
                case .loaded(let detail):
                    CozyWordCard(detail: detail, meaning: entry.translatedText, tts: tts)
                case .loading:
                    HStack(spacing: 8) {
                        CozyPulse { CozyIcon(icon: .kSpinner, size: 20) }
                        Text("Đang tra từ điển…").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    }
                default:
                    VStack(alignment: .leading, spacing: 6) {
                        Text(entry.sourceText)
                            .cozyText(TranslateLogic.isSingleWord(entry.sourceText) ? .display : .title2)
                        Text("Nghĩa").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        Text(entry.translatedText).cozyText(.body)
                    }
                }

                if personal {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Bạn nhớ từ này thế nào?").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        HStack(spacing: 8) {
                            ForEach(Self.ratings, id: \.key) { r in
                                Button { Task { await rate(r.key) } } label: {
                                    Text(r.label).lineLimit(2).minimumScaleFactor(0.85).multilineTextAlignment(.center)
                                }
                                .buttonStyle(CozyButtonStyle(tone: r.tone, block: true, loading: busy == r.key))
                                .disabled(busy != nil)
                            }
                        }
                    }
                }

                if let note {
                    Text(note).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }

                if personal {
                    Button { onDelete(entry) } label: {
                        HStack(spacing: 6) { CozyIcon(icon: .kTrash, size: 22); Text("Xoá khỏi Sổ từ") }
                    }
                    .buttonStyle(CozyButtonStyle(tone: .ghost, block: true))
                }
            }
            .padding(20)
            .padding(.top, 8)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .toast($pinToast, systemImage: "pin.fill")
        .task {
            guard canLookUp else { return }
            dictionary = .loading
            if let detail = try? await APIClient.shared.lookupWord(entry.sourceText) {
                dictionary = .loaded(detail)
            } else {
                dictionary = .notFound
            }
        }
    }

    private func rate(_ key: String) async {
        busy = key
        defer { busy = nil }
        do {
            let u = try await APIClient.shared.rateWord(entryId: entry.id, rating: key)
            current.dueAt = u.dueAt
            current.state = u.state
            current.reviewCount = u.reviewCount
            onRated(current)
            note = "Hẹn ôn lại sau \(u.scheduledDays) ngày"
        } catch {
            note = "Chưa lưu được, thử lại nhé."
        }
    }
}
