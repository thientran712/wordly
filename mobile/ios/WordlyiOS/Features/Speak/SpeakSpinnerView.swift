import SwiftUI

// Vòng quay luyện nói theo chủ đề — giống web /speak: IELTS Speaking (Part 1–3),
// Phỏng vấn, Deep Talk. Quay → nhận câu hỏi → hẹn giờ nói, có gợi ý từ vựng
// (AI) và khung trả lời. Câu đã quay vào lịch sử và bị loại khỏi vòng.
@MainActor
final class SpeakSpinnerViewModel: ObservableObject {
    @Published var mode: SpinnerMode = .ielts
    @Published var category: String?
    @Published private(set) var pool: [SpinnerItem] = []
    @Published private(set) var history: [SpinHistoryItem] = []
    @Published var landed: SpinnerItem?
    @Published var reelText = "Bấm Quay để nhận câu hỏi"
    @Published var isSpinning = false
    @Published var loadError: String?
    @Published var vocab: [SuggestedWord] = []
    @Published var vocabLoading = false

    private var cache: [String: [SpinnerItem]] = [:]
    private var vocabRequest = 0

    private var cacheKey: String { "\(mode.rawValue)::\(mode == .ielts ? "all" : category ?? "all")" }

    var wheel: [SpinnerItem] {
        let filtered = mode == .ielts ? SpinnerLogic.filter(pool, category: category) : pool
        return SpinnerLogic.excludeSpun(filtered, excluded: Set(history.map(\.id)).subtracting(landed.map { [$0.id] } ?? []))
    }

    func switchMode(_ newMode: SpinnerMode) async {
        mode = newMode
        category = newMode == .interview ? "behavioral" : nil
        landed = nil
        vocab = []
        reelText = "Bấm Quay để nhận câu hỏi"
        await load()
    }

    func selectCategory(_ code: String?) async {
        category = code
        landed = nil
        if mode != .ielts { await loadPool() }
    }

    func load() async {
        async let p: Void = loadPool()
        async let h: Void = loadHistory()
        _ = await (p, h)
    }

    private func loadPool() async {
        let key = cacheKey   // chụp lại: người dùng có thể đổi chế độ trong lúc chờ
        if let cached = cache[key] { pool = cached; return }
        loadError = nil
        do {
            let items: [SpinnerItem]
            switch mode {
            case .ielts: items = try await APIClient.shared.fetchSpinnerTopics()
            case .interview: items = try await APIClient.shared.fetchInterviewQuestions(category: category ?? "behavioral")
            case .deepTalk: items = try await APIClient.shared.fetchDeepTalkQuestions(category: category)
            }
            cache[key] = items
            guard key == cacheKey else { return }   // đã đổi chế độ → không hiện câu của chế độ cũ
            pool = items
        } catch {
            if key == cacheKey { loadError = "Không tải được câu hỏi. Kéo xuống để thử lại." }
        }
    }

    private func loadHistory() async {
        history = (try? await APIClient.shared.fetchSpinHistory(itemType: mode.itemType)) ?? []
    }

    /// Quay: chạy chữ nhanh rồi chậm dần (cảm giác máy quay số) rồi dừng ở một câu.
    func spin() async {
        let candidates = wheel
        guard !isSpinning, !candidates.isEmpty else { return }
        isSpinning = true
        landed = nil
        vocab = []
        let target = candidates.randomElement()!
        let haptic = UISelectionFeedbackGenerator()
        for step in 0..<18 {
            reelText = candidates.randomElement()!.text
            haptic.selectionChanged()
            try? await Task.sleep(for: .milliseconds(40 + step * step * 2))
        }
        reelText = target.text
        UINotificationFeedbackGenerator().notificationOccurred(.success)
        landed = target
        isSpinning = false
        history.insert(SpinHistoryItem(id: target.id, label: target.text, spunAt: nil), at: 0)
        Task { try? await APIClient.shared.logSpin(itemId: target.id, itemType: mode.itemType) }
        await loadVocab(for: target)
    }

    private func loadVocab(for item: SpinnerItem) async {
        vocabRequest += 1
        let request = vocabRequest
        vocabLoading = true
        let words = (try? await APIClient.shared.suggestVocab(question: item.text, kind: mode.vocabKind)) ?? []
        guard request == vocabRequest else { return }   // đã quay câu khác
        vocab = words
        vocabLoading = false
    }

    func removeFromHistory(_ item: SpinHistoryItem) {
        history.removeAll { $0.id == item.id }
        if landed?.id == item.id { landed = nil }
        Task { try? await APIClient.shared.logSpin(itemId: item.id, itemType: mode.itemType, remove: true) }
    }
}

/// Luyện nói theo chủ đề (spec §4.3 "Luyện nói tự do", §6.4). Lát G UI Cozy: giao diện Cozy,
/// SpeakSpinnerViewModel + API giữ nguyên.
struct SpeakSpinnerView: View {
    @StateObject private var vm = SpeakSpinnerViewModel()
    @State private var timerOpen = false

    private static let modeOptions: [(value: SpinnerMode, label: String)] = SpinnerMode.allCases.map { ($0, $0.chipLabel) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                CozyFilterChips(options: Self.modeOptions,
                                selection: Binding(get: { vm.mode }, set: { m in Task { await vm.switchMode(m) } }))
                SpeechBubble { Text(vm.mode.subtitle) }
                categoryChips
                reel
                if let error = vm.loadError {
                    HStack(spacing: 8) {
                        CozyIcon(icon: .kWarning, size: 24)
                        Text(error).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
                    }
                }
                historySection
            }
            .padding(16)
        }
        .screenBackground()
        .navigationTitle("Luyện nói theo chủ đề")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .task { if vm.pool.isEmpty { await vm.load() } }
        .refreshable { await vm.load() }
        .sheet(isPresented: $timerOpen) {
            SpeakTimerSheet(mode: vm.mode, item: vm.landed, vocab: vm.vocab, vocabLoading: vm.vocabLoading)
        }
    }

    private var categoryChips: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                if let all = vm.mode.allLabel {
                    FilterChip(label: all, isSelected: vm.category == nil) { Task { await vm.selectCategory(nil) } }
                }
                ForEach(vm.mode.categories, id: \.code) { c in
                    FilterChip(label: c.label, isSelected: vm.category == c.code) { Task { await vm.selectCategory(c.code) } }
                }
            }
            .padding(.vertical, 2)
        }
    }

    private var reel: some View {
        VStack(spacing: 14) {
            CozyCard(padding: 20) {
                VStack(spacing: 10) {
                    if let landed = vm.landed, let cat = vm.mode.categories.first(where: { $0.code == landed.category }) {
                        CozyPill(text: cat.label)
                    } else {
                        CozyIcon(icon: .kSpinner, size: 40)
                    }
                    Text(vm.reelText)
                        .cozyText(vm.landed != nil ? .title2 : .title3)
                        .foregroundStyle(vm.isSpinning ? Cozy.Color.inkSoft : Cozy.Color.ink)
                        .multilineTextAlignment(.center)
                        .frame(maxWidth: .infinity)
                        .contentTransition(.numericText())
                        .animation(.easeOut(duration: 0.12), value: vm.reelText)
                }
                .frame(minHeight: 140)
            }
            .overlay(
                RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
                    .stroke(Cozy.Color.leaf600, lineWidth: 2)
                    .padding(.bottom, Cozy.Shadow.cardY)
                    .opacity(vm.landed != nil ? 1 : 0)
            )

            HStack(spacing: 10) {
                Button {
                    Task { await vm.spin() }
                } label: {
                    HStack(spacing: 6) { CozyIcon(icon: .kSpinner, size: 26); Text(vm.isSpinning ? "Đang quay…" : "Quay") }
                }
                .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
                .disabled(vm.isSpinning || vm.wheel.isEmpty)

                Button { timerOpen = true } label: {
                    HStack(spacing: 6) { CozyIcon(icon: .kTimer, size: 26); Text("Hẹn giờ") }
                }
                .buttonStyle(CozyButtonStyle(tone: .white, size: .lg))
                .disabled(vm.landed == nil)
            }
        }
    }

    private var historySection: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Đã quay · \(vm.history.count)").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                .accessibilityAddTraits(.isHeader)
            if vm.history.isEmpty {
                Text("Câu đã quay sẽ hiện ở đây và không xuất hiện lại cho tới khi bạn xoá.")
                    .cozyText(.bodySoft)
                    .foregroundStyle(Cozy.Color.inkSoft)
            } else {
                CozyCard(padding: 0) {
                    VStack(spacing: 0) {
                        ForEach(Array(vm.history.enumerated()), id: \.element.id) { i, item in
                            if i > 0 { Rectangle().fill(Cozy.Color.line).frame(height: 2).padding(.horizontal, 14) }
                            HStack(alignment: .center, spacing: 10) {
                                CozyIcon(icon: .kCheck, size: 24)
                                Text(item.label ?? "Câu #\(item.id)")
                                    .cozyText(.body)
                                    .foregroundStyle(Cozy.Color.ink)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                Button { withAnimation { vm.removeFromHistory(item) } } label: {
                                    CozyIcon(icon: .kUndo, size: 22).foregroundStyle(Cozy.Color.inkSoft)
                                        .frame(width: 44, height: 44)
                                        .contentShape(Rectangle())
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel("Đưa lại vào vòng quay")
                            }
                            .padding(.leading, 14).padding(.trailing, 4).padding(.vertical, 4)
                        }
                    }
                }
            }
        }
    }
}

/// Màn hẹn giờ luyện nói — web TimerModal: đếm ngược, gợi ý từ, khung trả lời.
struct SpeakTimerSheet: View {
    let mode: SpinnerMode
    let item: SpinnerItem?
    let vocab: [SuggestedWord]
    let vocabLoading: Bool

    @State private var timer: CountdownTimer
    @State private var openFramework: String?
    @StateObject private var tts = TTSManager.shared
    private let ticker = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    init(mode: SpinnerMode, item: SpinnerItem?, vocab: [SuggestedWord], vocabLoading: Bool) {
        self.mode = mode
        self.item = item
        self.vocab = vocab
        self.vocabLoading = vocabLoading
        _timer = State(initialValue: CountdownTimer(total: SpinnerLogic.defaultSeconds(mode: mode, item: item)))
        _openFramework = State(initialValue: SpinnerLogic.recommendedFramework(mode: mode, item: item)?.id)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                if let item {
                    CozyCard(padding: 16) {
                        Text(item.text)
                            .cozyText(.title3)
                            .foregroundStyle(Cozy.Color.ink)
                            .multilineTextAlignment(.center)
                            .frame(maxWidth: .infinity)
                    }
                }
                clock
                controls
                if vocabLoading || !vocab.isEmpty { vocabSection }
                if !mode.frameworks.isEmpty { frameworksSection }
            }
            .padding(20)
            .padding(.top, 8)
        }
        .screenBackground()
        .presentationDragIndicator(.visible)
        .onReceive(ticker) { _ in
            let wasRunning = timer.running
            timer.tick()
            if wasRunning && timer.finished {
                UINotificationFeedbackGenerator().notificationOccurred(.warning)
            }
        }
    }

    private var clock: some View {
        ZStack {
            ProgressRing(progress: timer.progress, lineWidth: 16,
                         color: timer.remaining <= 10 && timer.running ? Cozy.Color.coral : Cozy.Color.leaf)
            VStack(spacing: 0) {
                Text(String(format: "%d:%02d", timer.remaining / 60, timer.remaining % 60))
                    .font(.cozy("baloo", weight: 800, size: 48, relativeTo: .largeTitle))
                    .foregroundStyle(Cozy.Color.ink)
                    .monospacedDigit()
                Text(timer.finished ? "Hết giờ!" : timer.running ? "Đang nói…" : "Sẵn sàng")
                    .cozyText(.bodySoft)
                    .foregroundStyle(timer.running ? Cozy.Color.leaf700 : Cozy.Color.inkSoft)
            }
        }
        .frame(width: 220, height: 220)
        .accessibilityElement(children: .combine)
    }

    private var controls: some View {
        HStack(spacing: 12) {
            roundButton(label: "Giảm 15 giây") { Text("−15") } action: { timer.adjust(by: -15) }
                .disabled(timer.running)
            Button {
                if timer.running { timer.pause() } else { timer.start() }
            } label: {
                PlayPauseGlyph(playing: timer.running)
                    .frame(width: 72, height: 72)
            }
            .buttonStyle(CozyRoundPrimaryStyle())
            .accessibilityLabel(timer.running ? "Tạm dừng" : "Bắt đầu")
            roundButton(label: "Thêm 15 giây") { Text("+15") } action: { timer.adjust(by: 15) }
                .disabled(timer.running)
            roundButton(label: "Đặt lại") { CozyIcon(icon: .kRefresh, size: 24) } action: { timer.reset() }
        }
    }

    private func roundButton<L: View>(label: String, @ViewBuilder content: () -> L, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            content()
                .font(.cozy("baloo", weight: 800, size: 16, relativeTo: .callout))
                .foregroundStyle(Cozy.Color.ink)
                .frame(width: 52, height: 52)
                .background(Circle().fill(Cozy.Color.card))
                .background(Circle().fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
                .padding(.bottom, Cozy.Shadow.chipY)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }

    private var vocabSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 6) {
                CozyIcon(icon: .kBulb, size: 26)
                Text("Từ vựng gợi ý").cozyText(.title3).accessibilityAddTraits(.isHeader)
            }
            if vocabLoading {
                LoadingStateView(label: "AI đang gợi ý từ…").frame(minHeight: 60)
            }
            ForEach(vocab) { w in
                CozyCard(padding: 14) {
                    VStack(alignment: .leading, spacing: 4) {
                        HStack(spacing: 8) {
                            Text(w.word).cozyText(.title3).foregroundStyle(Cozy.Color.ink)
                            if let ipa = w.ipa { Text(ipa).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft) }
                            Spacer()
                            CozyIconButton(.kSpeaker, label: "Phát âm \(w.word)") { tts.toggle(w.word) }
                                .speakLocked(tts, text: w.word, lang: "en")
                        }
                        if let vi = w.meaningVi { Text(vi).cozyText(.body).foregroundStyle(Cozy.Color.leaf700) }
                        Text("“\(w.example)”").cozyText(.bodySoft).italic().foregroundStyle(Cozy.Color.inkSoft)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var frameworksSection: some View {
        let recommended = SpinnerLogic.recommendedFramework(mode: mode, item: item)?.id
        return VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 6) {
                CozyIcon(icon: .kTarget, size: 26)
                Text("Khung trả lời").cozyText(.title3).accessibilityAddTraits(.isHeader)
            }
            ForEach(mode.frameworks) { fw in
                CozyCard(padding: 14) {
                    VStack(alignment: .leading, spacing: 8) {
                        Button {
                            withAnimation(.snappy) { openFramework = openFramework == fw.id ? nil : fw.id }
                        } label: {
                            HStack(spacing: 8) {
                                Text(fw.label).cozyText(.title3).foregroundStyle(Cozy.Color.ink)
                                if fw.id == recommended { Badge(text: "Gợi ý", color: Cozy.Color.butter) }
                                Spacer()
                                CozyIcon(icon: .kChevron, size: 20)
                                    .rotationEffect(.degrees(openFramework == fw.id ? -90 : 90))
                            }
                            .frame(minHeight: 32)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        if openFramework == fw.id {
                            ForEach(Array(fw.steps.enumerated()), id: \.offset) { i, step in
                                HStack(alignment: .top, spacing: 8) {
                                    Text("\(i + 1)")
                                        .font(.cozy("baloo", weight: 800, size: 13, relativeTo: .caption))
                                        .foregroundStyle(Cozy.Color.ink)
                                        .frame(width: 24, height: 24)
                                        .background(Circle().fill(Cozy.Color.leaf100))
                                    Text(step).cozyText(.body).foregroundStyle(Cozy.Color.ink)
                                }
                            }
                        }
                    }
                }
                .overlay(
                    RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
                        .stroke(Cozy.Color.leaf600, lineWidth: 2)
                        .padding(.bottom, Cozy.Shadow.cardY)
                        .opacity(fw.id == recommended ? 1 : 0)
                )
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Nút tròn chính (lá-600, bóng đặc lá-700, lún khi bấm).
private struct CozyRoundPrimaryStyle: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        let lift = CozyMotion.pressOffset(pressed: configuration.isPressed, reduceMotion: reduceMotion)
        configuration.label
            .foregroundStyle(Color.white)
            .background(Circle().fill(Cozy.Color.leaf600))
            .background(Circle().fill(Cozy.Color.leaf700).offset(y: Cozy.Shadow.buttonY - lift))
            .offset(y: lift)
            .padding(.bottom, Cozy.Shadow.buttonY)
    }
}

/// Tam giác phát / hai vạch tạm dừng (bộ icon Cozy chưa có play/pause).
private struct PlayPauseGlyph: View {
    let playing: Bool

    var body: some View {
        Group {
            if playing {
                HStack(spacing: 7) {
                    RoundedRectangle(cornerRadius: 3).frame(width: 8, height: 26)
                    RoundedRectangle(cornerRadius: 3).frame(width: 8, height: 26)
                }
            } else {
                PlayTriangle().frame(width: 24, height: 28).offset(x: 3)
            }
        }
        .foregroundStyle(Color.white)
    }

    private struct PlayTriangle: Shape {
        func path(in r: CGRect) -> Path {
            var p = Path()
            p.move(to: CGPoint(x: r.minX, y: r.minY))
            p.addLine(to: CGPoint(x: r.maxX, y: r.midY))
            p.addLine(to: CGPoint(x: r.minX, y: r.maxY))
            p.closeSubpath()
            return p
        }
    }
}
