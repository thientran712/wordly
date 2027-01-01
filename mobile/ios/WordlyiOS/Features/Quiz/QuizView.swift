import SwiftUI

// Quiz từ vựng — giống web /quiz: chọn chế độ → làm bài → xem kết quả.
// Câu hỏi sinh từ từ đã lưu (thiếu thì lấy kho từ chung).

enum QuizMode: String, CaseIterable, Identifiable {
    case enToVi = "en_to_vi"
    case viToEn = "vi_to_en"
    var id: String { rawValue }
    var title: String { self == .enToVi ? "Anh → Việt" : "Việt → Anh" }
    var subtitle: String { self == .enToVi ? "Xem từ tiếng Anh, chọn nghĩa đúng" : "Xem nghĩa, chọn từ tiếng Anh đúng" }
    var icon: String { self == .enToVi ? "character.book.closed" : "text.book.closed" }
}

@MainActor
final class QuizViewModel: ObservableObject {
    enum Phase { case setup, playing, submitting, done }

    private static let modeKey = "quiz.mode"
    private static let lastPercentKey = "quiz.lastPercent"

    @Published var phase: Phase = .setup
    /// Nhớ chế độ lần trước — khỏi chọn lại mỗi lần
    @Published var mode: QuizMode = QuizMode(rawValue: UserDefaults.standard.string(forKey: modeKey) ?? "") ?? .enToVi {
        didSet { UserDefaults.standard.set(mode.rawValue, forKey: Self.modeKey) }
    }
    @Published var session = QuizSession(questions: [])
    @Published var result: QuizResult?
    @Published var requeued = 0
    @Published var error: String?
    /// Server báo chưa đủ từ → hiện nút sang tab Dịch
    @Published var needsMoreWords = false
    @Published var isLoading = false
    @Published private(set) var lastPercent: Int? = UserDefaults.standard.object(forKey: lastPercentKey) as? Int

    private var startedAt: Date?
    /// Câu hỏi của lượt vừa nộp — dùng cho "Ôn lại các từ sai"
    private var finishedQuestions: [QuizQuestion] = []
    private var autoAdvanceTask: Task<Void, Never>?
    private var startThrottle = TapThrottle(interval: 0.8)

    var wrongCount: Int {
        guard let result else { return 0 }
        return finishedQuestions.filter { result.details[$0.id]?.correct != true }.count
    }

    func start() async {
        guard !isLoading, startThrottle.allow() else { return }
        isLoading = true
        error = nil
        needsMoreWords = false
        defer { isLoading = false }
        do {
            let r = try await APIClient.shared.fetchQuiz(mode: mode.rawValue)
            guard !r.questions.isEmpty else {
                error = r.error ?? "Chưa đủ từ vựng để tạo quiz. Hãy lưu thêm từ khi dịch."
                needsMoreWords = true
                phase = .setup
                return
            }
            begin(QuizSession(questions: r.questions))
        } catch {
            self.error = QuizCopy.errorMessage(error)
            needsMoreWords = QuizCopy.isNotEnoughWords(error)
            phase = .setup
        }
    }

    /// Lượt mới chỉ gồm các câu vừa trả lời sai.
    func retryWrong() {
        guard let result else { return }
        let retry = QuizSession.retryingWrong(finishedQuestions, result: result)
        guard !retry.questions.isEmpty else { return }
        begin(retry)
    }

    private func begin(_ newSession: QuizSession) {
        autoAdvanceTask?.cancel()
        session = newSession
        result = nil
        error = nil
        startedAt = Date()
        phase = .playing
    }

    func pick(_ option: String) {
        guard let q = session.current, session.picked == nil else { return }
        session.pick(option)
        Task {
            do {
                let r = try await APIClient.shared.checkQuizAnswer(
                    .init(wordId: q.wordId, mode: mode.rawValue, given: option))
                session.recordCheck(questionId: q.id, correct: r.correct, correctAnswer: r.correctAnswer)
                UINotificationFeedbackGenerator().notificationOccurred(r.correct ? .success : .error)
                if session.shouldAutoAdvance { scheduleAutoAdvance(from: q.id) }
            } catch {
                // Không chặn làm bài nếu chấm-ngay lỗi mạng — vẫn nộp được cả
                // bài ở cuối; chỉ thôi hiện vòng xoay.
                session.recordCheckFailed(questionId: q.id)
            }
        }
    }

    /// Đúng → tự sang câu sau 0,8 giây (đủ thấy ô xanh). Người dùng bấm "Tiếp"
    /// trước thì thôi.
    private func scheduleAutoAdvance(from questionId: String) {
        autoAdvanceTask?.cancel()
        autoAdvanceTask = Task {
            try? await Task.sleep(for: .milliseconds(800))
            guard !Task.isCancelled, session.current?.id == questionId, phase == .playing else { return }
            await next()
        }
    }

    func next() async {
        guard phase == .playing else { return }
        autoAdvanceTask?.cancel()
        // Lượt đã xong mà nộp lỗi trước đó → nộp lại thẳng (advance() không chạy lại được)
        guard session.isFinished || session.advance() else { return }
        // Xong câu cuối → tự nộp, không cần bấm "Nộp bài"
        phase = .submitting
        let ms = startedAt.map { Int(Date().timeIntervalSince($0) * 1000) }
        do {
            let r = try await APIClient.shared.submitQuiz(session.submitRequest(mode: mode.rawValue, durationMs: ms))
            result = r.result
            requeued = r.requeuedWords ?? 0
            finishedQuestions = session.questions
            lastPercent = r.result.percent
            UserDefaults.standard.set(r.result.percent, forKey: Self.lastPercentKey)
            phase = .done
        } catch {
            self.error = "Chưa nộp được bài — kiểm tra mạng rồi thử lại."
            phase = .playing
        }
    }

    func restart() {
        autoAdvanceTask?.cancel()
        phase = .setup
        result = nil
        error = nil
    }
}

/// true khi tab Ôn tập đang trong một phiên làm bài → ẩn nút chọn loại phía trên.
struct ReviewSessionActiveKey: PreferenceKey {
    static let defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

/// Quiz Cozy (plan Phase 2 lát C): vẽ lại, logic ở QuizViewModel (giữ nguyên).
/// Nằm trong ReviewCozyView (đầu màn "Ôn nhanh 10 câu" ẩn khi đang làm bài).
struct QuizView: View {
    @StateObject private var vm = QuizViewModel()
    @StateObject private var tts = TTSManager.shared
    @EnvironmentObject private var router: AppRouter

    private struct OptionLook { let bg: Color; let ring: Color; let icon: WordlyIcon? }

    private func look(isPicked: Bool, isCorrectAnswer: Bool, isWrongPick: Bool) -> OptionLook {
        if isCorrectAnswer { return OptionLook(bg: Cozy.Color.mint100, ring: Cozy.Color.mint600, icon: .kCheck) }
        if isWrongPick { return OptionLook(bg: Cozy.Color.coral100, ring: Cozy.Color.coral600, icon: .kCross) }
        if isPicked { return OptionLook(bg: Cozy.Color.leaf100, ring: Cozy.Color.leaf600, icon: nil) }
        return OptionLook(bg: Cozy.Color.card, ring: Cozy.Color.line, icon: nil)
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                switch vm.phase {
                case .setup: setup
                case .playing, .submitting: playing
                case .done: results
                }
            }
            .padding(16)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            // Nút chính ghim đáy trong phiên — không bị thanh tab hay nếp gập che
            if inSession { nextButton.padding(16).background(Cozy.Color.bg) }
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        // Đang làm bài: ẩn thanh tab Cozy + đầu màn (ReviewCozyView đọc preference)
        .onChange(of: inSession, initial: true) { _, hidden in router.tabBarHidden = hidden }
        .onDisappear { router.tabBarHidden = false }
        .preference(key: ReviewSessionActiveKey.self, value: inSession)
        .animation(.snappy, value: vm.phase)
    }

    private var inSession: Bool { vm.phase == .playing || vm.phase == .submitting }

    private var nextButton: some View {
        Button {
            Task { await vm.next() }
        } label: {
            Text(vm.session.isFinished ? "Thử nộp lại" : vm.session.isLastQuestion ? "Xem kết quả" : "Tiếp")
        }
        .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true, loading: vm.phase == .submitting))
        .disabled(!vm.session.canAdvance || vm.phase == .submitting)
    }

    // MARK: Chọn chế độ
    private var setup: some View {
        CozyCard(padding: 20) {
            VStack(alignment: .leading, spacing: 14) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Kiểm tra trí nhớ của bạn").cozyText(.title2)
                    Text("Tối đa 10 câu từ những từ bạn đã lưu. Từ trả lời sai được ưu tiên hỏi lại và nhắc qua thông báo ngày hôm sau.")
                        .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    if let last = vm.lastPercent {
                        CozyPill(text: "Lần trước đúng \(last)%", icon: .kTarget).padding(.top, 4)
                    }
                }
                ForEach(QuizMode.allCases) { mode in
                    let on = vm.mode == mode
                    Button { vm.mode = mode } label: {
                        HStack(spacing: 12) {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(mode.title).cozyText(.title3)
                                Text(mode.subtitle).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                            }
                            Spacer()
                            CozyIcon(icon: on ? .kCheck : .kCheckbox, size: 26)
                        }
                        .foregroundStyle(Cozy.Color.ink)
                        .padding(.horizontal, 14).padding(.vertical, 10)
                        .frame(minHeight: 64)
                        .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(on ? Cozy.Color.leaf100 : Cozy.Color.bg))
                        .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                            .strokeBorder(on ? Cozy.Color.leaf600 : Cozy.Color.line, lineWidth: 2))
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? .isSelected : [])
                }
                if let error = vm.error {
                    VStack(alignment: .leading, spacing: 10) {
                        Text(error).cozyText(.body)
                            .foregroundStyle(vm.needsMoreWords ? Cozy.Color.ink : Cozy.Color.coral600)
                        if vm.needsMoreWords {
                            Button { router.selectedTab = .translate } label: {
                                HStack(spacing: 6) { CozyIcon(icon: .kTranslate, size: 22); Text("Đi dịch & lưu từ") }
                            }
                            .buttonStyle(CozyButtonStyle(tone: .white))
                        }
                    }
                }
                Button {
                    Task { await vm.start() }
                } label: {
                    HStack(spacing: 6) { CozyIcon(icon: .kBolt, size: 24); Text("Bắt đầu") }
                }
                .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true, loading: vm.isLoading))
                .disabled(vm.isLoading)
                .accessibilityLabel("Bắt đầu")
            }
        }
    }

    // MARK: Làm bài
    private var playing: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(spacing: 12) {
                CozyIconButton(.kClose, label: "Thoát quiz") { vm.restart() }
                CozyProgressBar(value: vm.session.progress, max: 1,
                                label: "Câu \(min(vm.session.index + 1, vm.session.questions.count))/\(vm.session.questions.count)")
                Text("\(min(vm.session.index + 1, vm.session.questions.count))/\(vm.session.questions.count)")
                    .cozyText(.label).foregroundStyle(Cozy.Color.inkSoft).monospacedDigit()
            }
            if let q = vm.session.current {
                let checked = vm.session.checkedResult(for: q.id)
                CozyCard(padding: 20) {
                    VStack(spacing: 16) {
                        VStack(spacing: 6) {
                            Text(vm.mode == .enToVi ? "CHỌN NGHĨA ĐÚNG" : "CHỌN TỪ ĐÚNG")
                                .cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                            Text(q.prompt)
                                .cozyText(q.prompt.count > 40 ? .title2 : .display)
                                .multilineTextAlignment(.center)
                                .frame(maxWidth: .infinity)
                            // Nghe từ tiếng Anh (Anh → Việt) — nghe + nhìn nhớ lâu hơn
                            if vm.mode == .enToVi {
                                CozyIconButton(.kSpeaker, label: "Phát âm") { tts.toggle(q.prompt, lang: "en-US") }
                                    .speakLocked(tts, text: q.prompt, lang: "en-US")
                            }
                        }
                        // Chấm ngay khi chọn (POST /api/quiz/check)
                        VStack(spacing: 10) {
                            ForEach(q.options, id: \.self) { option in
                                let isPicked = vm.session.picked == option
                                let isCorrectAnswer = checked != nil && option == checked?.correctAnswer
                                let isWrongPick = isPicked && checked?.correct == false
                                let l = look(isPicked: isPicked, isCorrectAnswer: isCorrectAnswer, isWrongPick: isWrongPick)
                                Button { vm.pick(option) } label: {
                                    HStack {
                                        Text(option).cozyText(.body).multilineTextAlignment(.leading)
                                        Spacer()
                                        if checked != nil, let icon = l.icon {
                                            CozyIcon(icon: icon, size: 24)
                                        } else if isPicked && vm.session.isChecking {
                                            CozyPulse { CozyIcon(icon: .kSpinner, size: 22) }
                                        }
                                    }
                                    .foregroundStyle(Cozy.Color.ink)
                                    .padding(.horizontal, 14).padding(.vertical, 12)
                                    .frame(minHeight: 56)
                                    .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(l.bg))
                                    .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).strokeBorder(l.ring, lineWidth: 2))
                                    .contentShape(Rectangle())
                                }
                                .buttonStyle(.plain)
                                .disabled(vm.session.picked != nil && vm.session.picked != option)
                                .opacity(vm.session.picked != nil && !isPicked && !isCorrectAnswer ? 0.5 : 1)
                            }
                        }
                        if let checked {
                            HStack(spacing: 8) {
                                CozyIcon(icon: checked.correct ? .kCheck : .kCross, size: 24)
                                Text(checked.correct ? "Chuẩn!" : "Đáp án: \(checked.correctAnswer ?? "")").cozyText(.title3)
                                Spacer(minLength: 0)
                            }
                            .padding(.horizontal, 14).padding(.vertical, 8)
                            .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous)
                                .fill(checked.correct ? Cozy.Color.mint100 : Cozy.Color.coral100))
                        }
                    }
                }
            }
            if vm.session.isFinished && vm.phase == .playing {
                HStack(spacing: 6) {
                    CozyIcon(icon: .kCheck, size: 24)
                    Text("Đã trả lời hết \(vm.session.questions.count) câu").cozyText(.title3)
                }
            }
            if let error = vm.error {
                Text(error).cozyText(.body).foregroundStyle(Cozy.Color.coral600)
            }
        }
    }

    // MARK: Kết quả
    private var results: some View {
        VStack(spacing: 16) {
            if let r = vm.result {
                CozyCard(padding: 20) {
                    VStack(spacing: 8) {
                        Text("\(r.percent)%").cozyText(.display).monospacedDigit()
                        Text("\(r.correct)/\(r.total) ĐÚNG").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        SpeechBubble(character: r.percent >= 80 ? .cMochiCheer : .cMochi) {
                            Text(r.percent >= 80 ? "Xuất sắc! Nhớ chắc lắm rồi." : r.percent >= 50 ? "Khá lắm, tiếp tục nhé!"
                                 : "Ôn thêm chút nữa nhé, từ sai sẽ được hỏi lại.")
                        }
                        if vm.requeued > 0 {
                            Text("\(vm.requeued) từ trả lời sai sẽ được ưu tiên hỏi lại và nhắc qua thông báo từ ngày mai.")
                                .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).multilineTextAlignment(.center)
                        }
                    }
                    .frame(maxWidth: .infinity)
                }

                CozyCard(padding: 0) {
                    VStack(spacing: 0) {
                        ForEach(Array(vm.session.questions.enumerated()), id: \.element.id) { i, q in
                            let d = r.details[q.id]
                            if i > 0 { Rectangle().fill(Cozy.Color.line).frame(height: 2).padding(.horizontal, 14) }
                            HStack(alignment: .top, spacing: 12) {
                                CozyIcon(icon: d?.correct == true ? .kCheck : .kCross, size: 24)
                                    .accessibilityLabel(d?.correct == true ? "Đúng" : "Sai")
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(q.prompt).cozyText(.title3)
                                    if d?.correct != true, let answer = d?.correctAnswer {
                                        Text("Đáp án: \(answer)").cozyText(.body).foregroundStyle(Cozy.Color.leaf700)
                                    }
                                    if d?.correct != true, let given = d?.given {
                                        Text("Bạn chọn: \(given)").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                                    }
                                }
                                Spacer()
                            }
                            .padding(.horizontal, 14).padding(.vertical, 12)
                        }
                    }
                }

                if vm.wrongCount > 0 {
                    Button { vm.retryWrong() } label: {
                        HStack(spacing: 6) { CozyIcon(icon: .kRefresh, size: 24); Text("Ôn lại \(vm.wrongCount) từ sai") }
                    }
                    .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
                }
                Button("Lượt mới") { Task { await vm.start() } }
                    .buttonStyle(CozyButtonStyle(tone: vm.wrongCount > 0 ? .white : .primary, size: .lg, block: true, loading: vm.isLoading))
                    .disabled(vm.isLoading)
                Button("Đổi chế độ") { vm.restart() }
                    .buttonStyle(CozyButtonStyle(tone: .ghost, block: true))
            }
        }
    }
}
