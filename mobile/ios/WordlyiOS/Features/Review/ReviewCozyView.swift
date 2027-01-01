import SwiftUI

/// ⑦ Ôn tập (spec §4.4, plan Phase 2 lát C): đầu màn + nút Sổ từ, menu "Ôn nhanh 10 câu" /
/// "Ôn từ đã được nhắc", hộp thư trạng thái trống (tin nhắn ôn là Phase 3). Quiz: QuizView (logic giữ nguyên).
struct ReviewCozyView: View {
    @EnvironmentObject private var router: AppRouter
    @State private var quizOpen = false
    @State private var inSession = false
    @State private var savedCount: Int?
    @State private var remindedCount: Int?

    var body: some View {
        Group {
            if quizOpen {
                VStack(spacing: 0) {
                    if !inSession { quizHeader }
                    QuizView().frame(maxHeight: .infinity)
                }
                .onPreferenceChange(ReviewSessionActiveKey.self) { inSession = $0 }
            } else {
                home
            }
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
        .onChange(of: router.quizRequested, initial: true) { _, asked in
            guard asked else { return }
            router.quizRequested = false
            quizOpen = true
        }
        .task { await loadCounts() }
    }

    private var quizHeader: some View {
        HStack(spacing: 12) {
            CozyIconButton(.kBack, label: "Về Ôn tập") { quizOpen = false }
            Text("Ôn nhanh 10 câu").cozyText(.title2).accessibilityAddTraits(.isHeader)
            Spacer()
            notebookButton
        }
        .padding(.horizontal, 16)
        .padding(.top, 8)
    }

    private var notebookButton: some View {
        Button { router.openNotebook() } label: {
            HStack(spacing: 6) { CozyIcon(icon: .kBook, size: 24); Text("Sổ từ") }
        }
        .buttonStyle(CozyButtonStyle(tone: .white))
        .accessibilityLabel("Sổ từ")
    }

    private var home: some View {
        let canQuick = NotebookLogic.quickQuizEnabled(count: savedCount ?? 0)
        let canReminded = canQuick && (remindedCount ?? 0) > 0
        return ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("ÔN TẬP").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        Text("Tin nhắn").cozyText(.title1).accessibilityAddTraits(.isHeader)
                        Text("Chưa có tin mới").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    }
                    Spacer()
                    notebookButton
                }
                menuCard(icon: .kBolt, tint: Cozy.Color.leaf100, title: "Ôn nhanh 10 câu",
                         detail: savedCount != nil && !canQuick ? "Cần ít nhất \(NotebookLogic.quickQuizMin) từ đã lưu"
                             : "Anh → Việt hoặc Việt → Anh, chấm từng câu",
                         enabled: canQuick, id: "reviewQuickQuiz")
                menuCard(icon: .kBell, tint: Cozy.Color.sky100, title: "Ôn từ đã được nhắc",
                         detail: remindedCount.map { $0 > 0 ? "\($0) từ được nhắc 7 ngày qua" : "Chưa có từ nào được nhắc" } ?? "Đang đếm…",
                         enabled: canReminded, id: "reviewRemindedQuiz")
                CozyCard(padding: 20) {
                    VStack(spacing: 12) {
                        CozyIcon(icon: .kInbox, size: 48)
                        SpeechBubble(character: .cMochi, animate: true) {
                            Text("Chưa có ai nhắn. Lưu vài từ ở màn Dịch, vài ngày nữa sẽ có người nhắn bạn ôn.")
                        }
                        if savedCount == 0 {
                            Button { router.selectedTab = .translate } label: {
                                HStack(spacing: 6) { CozyIcon(icon: .kTranslate, size: 22); Text("Đi dịch ngay") }
                            }
                            .buttonStyle(CozyButtonStyle(tone: .primary))
                        }
                    }
                    .frame(maxWidth: .infinity)
                }
                .accessibilityIdentifier("reviewInboxEmpty")
            }
            .padding(16)
        }
    }

    private func menuCard(icon: WordlyIcon, tint: Color, title: String, detail: String, enabled: Bool, id: String) -> some View {
        Button { quizOpen = true } label: {
            CozyCard {
                HStack(spacing: 12) {
                    CozyIcon(icon: icon, size: 30)
                        .frame(width: 52, height: 52)
                        .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(tint))
                    VStack(alignment: .leading, spacing: 2) {
                        Text(title).cozyText(.title3)
                        Text(detail).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    }
                    Spacer(minLength: 0)
                    CozyIcon(icon: .kChevron, size: 22).foregroundStyle(Cozy.Color.inkSoft)
                }
            }
            .opacity(enabled ? 1 : 0.55)
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
        .accessibilityIdentifier(id)
    }

    private func loadCounts() async {
        if let saved = try? await APIClient.shared.fetchSavedHistory() {
            var seen = Set<String>()
            savedCount = saved.filter { $0.isSaved == true && seen.insert(WordMix.normalize($0.sourceText)).inserted }.count
        } else {
            savedCount = 0
        }
        var all: [RemindedItem] = []
        var pages = 0
        while let page = try? await APIClient.shared.fetchReminded(limit: 50, offset: all.count) {
            all += page.items
            pages += 1
            guard RemindedLogic.shouldLoadMore(lastPage: page.items, hasMore: page.hasMore, pagesLoaded: pages, now: Date()) else { break }
        }
        remindedCount = NotebookLogic.remindedWithin7Days(all, now: Date()).count
    }
}
