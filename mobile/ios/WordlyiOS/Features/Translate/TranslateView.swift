import SwiftUI

// Tab đầu tiên — dịch kiểu Google Dịch: thanh ngôn ngữ, ô nhập lớn, thẻ kết quả,
// rồi từ điển AI + lịch sử (giống web /: InlineTranslate + TranslateHistory).
struct TranslateView: View {
    @StateObject private var vm = TranslateViewModel()
    @StateObject private var tts = TTSManager.shared
    @EnvironmentObject private var router: AppRouter
    @FocusState private var inputFocused: Bool
    @State private var showCamera = false
    @State private var showImageSourceDialog = false
    @State private var imageSourceType: UIImagePickerController.SourceType = .camera
    @State private var micPulse = false

    @ObservedObject private var onboarding = OnboardingCenter.shared
    @ObservedObject private var pro = ProStore.shared

    @State private var showHistory = false
    @State private var recent: [TranslateCozy.Recent] = []
    @State private var savedToday = 0

    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in
            ScrollView {
                VStack(spacing: 14) {
                    TranslateHeader().id("translateTop")
                    inputCard
                    if pro.showsLimits, let line = ProCopy.advanced(pro.status.limits.advancedTranslate) {
                        ProCounterLine(text: line) { pro.present(.limit(.advancedTranslate, pro.status.limits.advancedTranslate.limit)) }
                    }
                    if !vm.suggestions.isEmpty, inputFocused { suggestionBar }
                    if vm.isTranslating || !vm.translatedText.isEmpty { resultCard }
                    dictionarySection
                    DailyGoalCard(savedToday: savedToday)
                    RecentLookupsCard(items: recent, onPick: { r in
                        open(TranslateHistoryEntry(id: "recent", sourceText: r.text, translatedText: r.translated,
                                                   direction: r.direction, savedAt: "", isSaved: nil), proxy: proxy)
                    }, onSeeAll: { showHistory = true })
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
            }
            .sheet(isPresented: $showHistory) {
                TranslateHistorySheet(reloadToken: vm.historyVersion) { entry in
                    showHistory = false
                    open(entry, proxy: proxy)
                }
            }
            }
            .scrollDismissesKeyboard(.interactively)
            .background(Cozy.Color.bg.ignoresSafeArea())
            .toolbar(.hidden, for: .navigationBar)
            .task(id: vm.historyVersion) { await loadRecent() }
            .toast($vm.toast)
            .toast($vm.imageError, systemImage: "exclamationmark.triangle.fill", color: WordlyColors.error, duration: 5)
            .toast(Binding(get: { vm.dictation.error }, set: { vm.dictation.error = $0 }),
                   systemImage: "exclamationmark.triangle.fill", color: WordlyColors.error, duration: 5)
            .onChange(of: vm.inputText) { _, text in vm.onInputChanged(text) }
            .sheet(isPresented: $vm.offerPushReminder) { PushReminderOfferSheet(isPresented: $vm.offerPushReminder) }
            .sheet(item: $onboarding.nudgeWord) { WidgetNudgeSheet(word: $0) }
            .sheet(isPresented: $showCamera) {
                CameraPicker(
                    sourceType: imageSourceType,
                    onPick: { image in
                        showCamera = false
                        vm.handleImagePicked(image)
                    },
                    onCancel: { showCamera = false }
                )
                .ignoresSafeArea()
            }
            .confirmationDialog("Dịch bằng ảnh", isPresented: $showImageSourceDialog, titleVisibility: .visible) {
                Button("Chụp ảnh") { imageSourceType = .camera; showCamera = true }
                Button("Chọn từ thư viện") { imageSourceType = .photoLibrary; showCamera = true }
            }
        }
    }

    /// Mở lại một mục lịch sử / chip Vừa tra: nạp vào ô nhập, cuộn lên đầu (không tự tra từ điển).
    private func open(_ entry: TranslateHistoryEntry, proxy: ScrollViewProxy) {
        vm.load(entry: entry)
        inputFocused = false
        withAnimation(.easeInOut(duration: 0.35)) { proxy.scrollTo("translateTop", anchor: .top) }
    }

    /// Chip Vừa tra + thẻ mục tiêu ngày lấy từ API lịch sử có sẵn (giống web).
    private func loadRecent() async {
        if let page = try? await APIClient.shared.fetchHistory(limit: 20) {
            recent = TranslateCozy.recentLookups(page.history)
        }
        if let saved = try? await APIClient.shared.fetchSavedHistory() {
            savedToday = TranslateCozy.savedTodayCount(saved)
        }
    }

    private var directionCodes: (String, String) { vm.direction == .enToVi ? ("EN", "VI") : ("VI", "EN") }

    // MARK: ① Ô nhập + công cụ
    private var inputCard: some View {
        CozyCard(padding: 0) {
            VStack(alignment: .leading, spacing: 0) {
                CozyLangSwitch(source: vm.direction.sourceName, target: vm.direction.targetName,
                               sourceCode: directionCodes.0, targetCode: directionCodes.1) {
                    withAnimation(.spring(response: 0.3)) { vm.flipDirection() }
                }
                .padding(10)
                Rectangle().fill(Cozy.Color.line).frame(height: 2)
                ZStack(alignment: .topLeading) {
                    if vm.inputText.isEmpty {
                        Text(vm.direction == .enToVi ? "Nhập từ hoặc câu tiếng Anh" : "Nhập văn bản tiếng Việt")
                            .font(.cozy("baloo", weight: 700, size: 22, relativeTo: .title2))
                            .foregroundStyle(Cozy.Color.inkGhost)
                            .padding(.top, 8)
                            .padding(.leading, 5)
                    }
                    TextEditor(text: $vm.inputText)
                        .font(.cozy("baloo", weight: 700, size: 22, relativeTo: .title2))
                        .foregroundStyle(vm.isOverLimit ? Cozy.Color.coral600 : Cozy.Color.ink)
                        .tint(Cozy.Color.leaf600)
                        .scrollContentBackground(.hidden)
                        // Trong ScrollView TextEditor tự giãn theo nội dung: tối thiểu ~3 dòng
                        .frame(minHeight: 96, maxHeight: 220)
                        .focused($inputFocused)
                        .padding(.trailing, vm.inputText.isEmpty ? 0 : 40)
                    if !vm.inputText.isEmpty {
                        HStack {
                            Spacer()
                            CozyIconButton(.kClose, label: "Xoá", size: 36, iconSize: 18) { vm.clear() }
                        }
                    }
                }
                .padding(12)
                if vm.isDictating {
                    recordingPill.padding([.horizontal, .bottom], 12)
                } else {
                    toolRow.padding([.horizontal, .bottom], 12)
                }
            }
        }
        .overlay(
            RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
                .stroke(inputFocused ? Cozy.Color.leaf600 : .clear, lineWidth: 3)
                .padding(.bottom, Cozy.Shadow.cardY)
        )
    }

    private var toolRow: some View {
        let image = TranslateCozy.toolState(pro.status.limits.image, showsLimits: pro.showsLimits)
        let voice = TranslateCozy.toolState(pro.status.limits.voice, showsLimits: pro.showsLimits)
        return HStack(spacing: 8) {
            if !vm.inputText.isEmpty {
                if vm.direction == .enToVi {
                    speakChip("US", lang: "en-US", text: vm.inputText)
                    speakChip("UK", lang: "en-GB", text: vm.inputText)
                } else {
                    speakChip("VI", lang: "vi-VN", text: vm.inputText)
                }
            } else {
                CozyToolButton(icon: .kPaste, title: "Dán", accessibility: "Dán") {
                    vm.inputText = UIPasteboard.general.string ?? ""
                }
                CozyToolButton(icon: .kMic, title: "Nói", accessibility: "Ghi âm để dịch",
                               locked: voice.state == .locked) {
                    Task { await vm.toggleDictation() }
                }
                // Hết lượt dịch ảnh hôm nay (bản miễn phí) → paywall, không mở camera
                CozyToolButton(icon: .kCamera, title: "Ảnh", accessibility: "Chụp hoặc chọn ảnh để dịch",
                               locked: image.state == .locked, busy: vm.isReadingImage) {
                    if !pro.gate(.image) { showImageSourceDialog = true }
                }
            }
            Spacer(minLength: 0)
            if vm.inputText.count > vm.charLimit * 8 / 10 {
                Text("\(vm.inputText.count)/\(vm.charLimit)")
                    .cozyText(.label)
                    .foregroundStyle(vm.isOverLimit ? Cozy.Color.coral600 : Cozy.Color.inkSoft)
                    .monospacedDigit()
            }
        }
    }

    // MARK: ②③ Kết quả
    private var resultCard: some View {
        CozyCard(padding: 0) {
            VStack(alignment: .leading, spacing: 0) {
                VStack(alignment: .leading, spacing: 10) {
                    Text(vm.direction.targetName).cozyText(.label).foregroundStyle(Cozy.Color.leaf700)
                    if vm.isTranslating && vm.translatedText.isEmpty {
                        ProgressView().tint(Cozy.Color.leaf600).frame(maxWidth: .infinity, minHeight: 44)
                    } else {
                        HStack(alignment: .top, spacing: 8) {
                            Text(vm.translatedText)
                                .cozyText(.title2)
                                .foregroundStyle(Cozy.Color.ink)
                                .textSelection(.enabled)
                                .frame(maxWidth: .infinity, alignment: .leading)
                            speakChip("", lang: vm.direction == .enToVi ? "vi-VN" : "en-US", text: vm.translatedText)
                        }
                        if vm.canLookUp && !vm.dictionaryLocked {
                            Button { vm.retryLookup() } label: {
                                Label { Text("Tra nghĩa") } icon: { CozyIcon(icon: .kBook, size: 22) }
                            }
                            .buttonStyle(CozyButtonStyle(tone: .sky))
                        }
                    }
                }
                .padding(16)
                if !(vm.isTranslating && vm.translatedText.isEmpty) {
                    Rectangle().fill(Cozy.Color.line).frame(height: 2)
                    actionBar.padding(12)
                }
            }
        }
    }

    /// Thanh hành động: Lưu từ / Đã lưu ✓ · Sao chép · Chia sẻ (ShareLink).
    private var actionBar: some View {
        HStack(spacing: 8) {
            if vm.isTooLongToSave {
                // Câu dài chỉ vào lịch sử — widget/quiz/nhắc ôn dành cho từ, cụm ngắn
                Text("Câu dài chỉ lưu trong lịch sử")
                    .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                Button {
                    Task { await vm.save() }
                } label: {
                    Label { Text(vm.saved ? "Đã lưu ✓" : "Lưu từ") } icon: {
                        CozyIcon(icon: vm.saved ? .kCheck : .kBookmark, size: 22)
                    }
                    .accessibilityLabel(vm.saved ? "Đã lưu" : "Lưu")
                }
                .buttonStyle(CozyButtonStyle(tone: vm.saved ? .mint : .primary, block: true))
                // Đã lưu: giữ màu (không mờ như nút tắt), chỉ chặn bấm — chưa có bỏ lưu (giữ hành vi cũ)
                .disabled(!vm.canSave && !vm.saved)
                .allowsHitTesting(!vm.saved)
            }
            CozyIconButton(.kCopy, label: "Sao chép") {
                UIPasteboard.general.string = vm.translatedText
                vm.toast = "Đã sao chép"
            }
            ShareLink(item: "\(vm.inputText.trimmingCharacters(in: .whitespacesAndNewlines))\n→ \(vm.translatedText)") {
                CozyIcon(icon: .kShare, size: 22)
                    .foregroundStyle(Cozy.Color.inkSoft)
                    .frame(width: 44, height: 44)
                    .background(RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous).fill(Cozy.Color.card))
                    .background(RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous)
                        .fill(Cozy.Shadow.chipColor).offset(y: Cozy.Shadow.chipY))
            }
            .accessibilityLabel("Chia sẻ bản dịch")
        }
    }

    // MARK: Ghi âm đang chạy — sóng âm động theo dictationLevel, thay cho
    // icon mic tĩnh đổi màu, dịch ngay khi đang nói (xem TranslateViewModel.observeDictation).
    private var recordingPill: some View {
        HStack(spacing: 10) {
            Circle()
                .fill(Cozy.Color.coral600)
                .frame(width: 9, height: 9)
                .scaleEffect(micPulse ? 1.25 : 0.8)
                .animation(.easeInOut(duration: 0.7).repeatForever(autoreverses: true), value: micPulse)
            HStack(spacing: 3) {
                ForEach(0..<5, id: \.self) { i in
                    Capsule()
                        .fill(Cozy.Color.coral600)
                        .frame(width: 3, height: barHeight(i))
                }
            }
            .frame(height: 22)
            .animation(.easeOut(duration: 0.1), value: vm.dictationLevel)
            Text("Đang nghe…")
                .font(WordlyFonts.body(13, weight: .semibold))
                .foregroundStyle(Cozy.Color.coral600)
            Spacer()
            // Tối đa 30 giây rồi tự dừng
            Text(DictationLimit.label(remaining: vm.dictationRemaining))
                .font(WordlyFonts.body(13, weight: .bold))
                .foregroundStyle(Cozy.Color.coral600)
                .monospacedDigit()
                .accessibilityLabel("Còn \(vm.dictationRemaining) giây")
            Button {
                Task { await vm.toggleDictation() }
            } label: {
                Image(systemName: "stop.fill")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(.white)
                    .frame(width: 30, height: 30)
                    .background(Cozy.Color.coral600)
                    .clipShape(Circle())
            }
            .accessibilityLabel("Dừng ghi âm")
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
        .background(Cozy.Color.coral600.opacity(0.08))
        .clipShape(Capsule())
        .onAppear { micPulse = true }
        .onDisappear { micPulse = false }
    }

    private func barHeight(_ index: Int) -> CGFloat {
        let base: [CGFloat] = [7, 13, 20, 13, 7]
        let level = CGFloat(vm.dictationLevel)
        return max(4, base[index] * (0.35 + level * 1.1))
    }

    private func speakChip(_ label: String, lang: String, text: String) -> some View {
        Button {
            tts.toggle(text, lang: lang)
        } label: {
            HStack(spacing: 4) {
                CozyIcon(icon: .kSpeaker, size: 22)
                if !label.isEmpty { Text(label).cozyText(.label) }
            }
            .foregroundStyle(Cozy.Color.leaf700)
            .padding(.horizontal, label.isEmpty ? 0 : 10)
            .frame(minWidth: 44, minHeight: 44)
            .background(Capsule().fill(Cozy.Color.leaf100))
        }
        .buttonStyle(.plain)
        .speakLocked(tts, text: text, lang: lang)
        .accessibilityLabel("Phát âm \(label)")
    }

    // MARK: Gợi ý
    private var suggestionBar: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(vm.suggestions, id: \.self) { word in
                    Button { vm.pickSuggestion(word) } label: {
                        HStack(spacing: 4) {
                            CozyIcon(icon: .kSearch, size: 18)
                            Text(word).font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
                        }
                        .foregroundStyle(Cozy.Color.ink)
                        .padding(.horizontal, 12)
                        .frame(minHeight: 44)
                        .background(Capsule().fill(Cozy.Color.card))
                        .overlay(Capsule().stroke(Cozy.Color.line, lineWidth: 2))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(word)
                }
            }
        }
    }

    // MARK: ② Từ điển AI
    @ViewBuilder
    private var dictionarySection: some View {
        switch vm.dictionary {
        case .hidden:
            if vm.dictionaryLocked {
                LockedWordCard { pro.present(.limit(.dictionary, pro.status.limits.dictionary.limit)) }
            }
        case .loading:
            CozyCard {
                HStack(spacing: 10) {
                    ProgressView().tint(Cozy.Color.leaf600)
                    Text("Đang tra từ điển…").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }
            }
        case .notFound:
            CozyCard {
                Text("Không tìm thấy từ này trong từ điển").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
            }
        case .failed(let message):
            CozyCard {
                HStack {
                    Text(message).cozyText(.bodySoft).foregroundStyle(Cozy.Color.coral600)
                    Spacer()
                    Button("Thử lại") { vm.retryLookup() }
                        .buttonStyle(CozyButtonStyle(tone: .white))
                }
            }
        case .loaded(let detail):
            CozyWordCard(detail: detail, meaning: detail.shortMeaningVi, tts: tts)
        }
    }
}

/// Thẻ nghĩa từ (từ điển AI) — giống WordDefinitions trên web.
struct DictionaryCard: View {
    let detail: DictionaryDetail
    @ObservedObject var tts: TTSManager
    var onAskAlex: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .firstTextBaseline) {
                Text(detail.word)
                    .font(WordlyFonts.display(26))
                    .foregroundStyle(WordlyColors.ink)
                Spacer()
                if AppRouter.alexPracticeEnabled {
                Button(action: onAskAlex) {
                    Label("Hỏi Alex", systemImage: "bubble.left.and.text.bubble.right.fill")
                        .font(WordlyFonts.body(12, weight: .bold))
                        .padding(.horizontal, 12)
                        .padding(.vertical, 7)
                        .background(WordlyColors.duoBlue.opacity(0.14))
                        .foregroundStyle(WordlyColors.duoBlue)
                        .clipShape(Capsule())
                }
                }
            }
            HStack(spacing: 10) {
                phonetic("🇺🇸", detail.phoneticUs, lang: "en-US")
                phonetic("🇬🇧", detail.phoneticUk, lang: "en-GB")
            }
            ForEach(detail.meanings) { meaning in
                VStack(alignment: .leading, spacing: 10) {
                    PosBadge(pos: meaning.pos)
                    ForEach(Array(meaning.defs.enumerated()), id: \.offset) { index, sense in
                        HStack(alignment: .top, spacing: 10) {
                            Text("\(index + 1)")
                                .font(WordlyFonts.body(12, weight: .bold))
                                .foregroundStyle(WordlyColors.onElectric)
                                .frame(width: 20, height: 20)
                                .background(WordlyColors.electric)
                                .clipShape(Circle())
                            VStack(alignment: .leading, spacing: 4) {
                                Text(sense.defVi)
                                    .font(WordlyFonts.body(15, weight: .bold))
                                    .foregroundStyle(WordlyColors.ink)
                                Text(sense.def)
                                    .font(WordlyFonts.body(13))
                                    .foregroundStyle(WordlyColors.inkSoft)
                                if !sense.example.isEmpty {
                                    Text("“\(sense.example)”")
                                        .font(WordlyFonts.body(13).italic())
                                        .foregroundStyle(WordlyColors.duoBlue)
                                }
                            }
                        }
                    }
                }
                if meaning.id != detail.meanings.last?.id { Divider() }
            }
        }
        .wordlyCard(padding: 16)
    }

    @ViewBuilder
    private func phonetic(_ flag: String, _ ipa: String, lang: String) -> some View {
        if !ipa.isEmpty {
            Button {
                tts.toggle(detail.word, lang: lang)
            } label: {
                HStack(spacing: 6) {
                    Text(flag)
                    Text(ipa).font(WordlyFonts.body(13, weight: .medium))
                    Image(systemName: "speaker.wave.2.fill").scaledSystemFont(size: 11)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(WordlyColors.hoverBG)
                .foregroundStyle(WordlyColors.ink)
                .clipShape(Capsule())
            }
            .speakLocked(tts, text: detail.word, lang: lang)
        }
    }
}

/// Nhãn từ loại — màu giống web (InlineTranslate.js).
struct PosBadge: View {
    let pos: String
    private var style: (bg: Color, border: Color, text: Color) {
        switch pos {
        case "noun":      return (Color(hex: "#60A5FA").opacity(0.12), Color(hex: "#60A5FA").opacity(0.3), Color(hex: "#60A5FA"))
        case "verb":      return (WordlyColors.electricSubtle, WordlyColors.electricBorder, WordlyColors.electric)
        case "adjective": return (Color(hex: "#FBBF24").opacity(0.12), Color(hex: "#FBBF24").opacity(0.3), Color(hex: "#FBBF24"))
        case "adverb":    return (Color(hex: "#E879F9").opacity(0.12), Color(hex: "#E879F9").opacity(0.3), Color(hex: "#E879F9"))
        default:          return (Color.gray.opacity(0.1), Color.gray.opacity(0.2), Color.gray)
        }
    }
    private var label: String {
        switch pos {
        case "noun": return "Danh từ"
        case "verb": return "Động từ"
        case "adjective": return "Tính từ"
        case "adverb": return "Trạng từ"
        case "pronoun": return "Đại từ"
        case "preposition": return "Giới từ"
        case "conjunction": return "Liên từ"
        case "interjection": return "Thán từ"
        default: return pos
        }
    }
    var body: some View {
        Text(label)
            .font(WordlyFonts.body(11, weight: .bold))
            .foregroundStyle(style.text)
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(style.bg)
            .clipShape(Capsule())
            .overlay(Capsule().stroke(style.border, lineWidth: 1))
    }
}

/// Hỏi một lần sau khi lưu từ đầu tiên: bật nhắc ôn 20:00 mỗi ngày qua thông báo.
private struct PushReminderOfferSheet: View {
    @Binding var isPresented: Bool

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "bell.badge.fill").font(.system(size: 40)).foregroundStyle(WordlyColors.electric)
            Text("Nhắc bạn ôn từ này?").font(WordlyFonts.body(18, weight: .bold))
            Text("Wordly gửi một thông báo lúc 20:00 mỗi ngày với một từ cần ôn. Đổi giờ hoặc tắt trong Cá nhân → Thông báo nhắc ôn.")
                .font(WordlyFonts.body(14)).foregroundStyle(WordlyColors.inkSoft).multilineTextAlignment(.center)
            Button {
                Task { _ = await PushManager.shared.enableDailyDefault(); isPresented = false }
            } label: {
                Text("Bật").font(WordlyFonts.body(15, weight: .bold)).frame(maxWidth: .infinity).padding(.vertical, 12)
            }
            .background(WordlyColors.electric)
            .foregroundStyle(WordlyColors.onElectric)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            Button("Để sau") { isPresented = false }.foregroundStyle(WordlyColors.inkSoft)
        }
        .padding(24)
        .presentationDetents([.medium])
    }
}
