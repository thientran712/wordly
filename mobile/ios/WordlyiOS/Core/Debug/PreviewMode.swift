#if DEBUG
import Foundation
import SwiftUI

// Chế độ xem trước giao diện — CHỈ có trong bản Debug (không vào TestFlight).
// Chạy app với launch argument `-WordlyUIPreview <tab>` (translate | vocab |
// review | speak | profile): bỏ qua đăng nhập, mọi lời gọi web API trả dữ liệu mẫu.
// Dùng để chụp màn hình kiểm giao diện mà không cần tài khoản thật.
enum PreviewMode {
    static let flag = "-WordlyUIPreview"

    static var isOn: Bool { isEnabled(in: CommandLine.arguments) }
    static var initialTab: String? { initialTab(from: CommandLine.arguments) }
    /// `-WordlyUIPreviewScreen <tên>` → mở thẳng một màn bị push sâu (quiz, vocab…)
    static var screen: String? {
        let args = CommandLine.arguments
        guard let i = args.firstIndex(of: "-WordlyUIPreviewScreen"), i + 1 < args.count else { return nil }
        return args[i + 1]
    }

    static func isEnabled(in arguments: [String]) -> Bool { arguments.contains(flag) }

    /// `-WordlyUIPreview design` → màn xem thử token/icon/component UI Cozy (CozyDesignCatalogView).
    static var showsDesignCatalog: Bool { showsDesignCatalog(in: CommandLine.arguments) }
    static func showsDesignCatalog(in arguments: [String]) -> Bool { initialTab(from: arguments) == "design" }

    /// `-WordlyNeedsConsent` → hồ sơ mẫu chưa đồng ý Điều khoản (thấy màn đồng ý)
    static var needsConsent: Bool { CommandLine.arguments.contains("-WordlyNeedsConsent") }
    /// `-WordlyTermsOutdated` → đã đồng ý bản cũ, Điều khoản vừa lên bản mới (thấy màn đồng ý lại)
    /// Cổng Chọn mục tiêu (lát F) chỉ bật khi có cờ này — UI test khác vào thẳng app như trước.
    static var goalGate: Bool { CommandLine.arguments.contains("-WordlyGoalGate") }
    static var termsOutdated: Bool { CommandLine.arguments.contains("-WordlyTermsOutdated") }

    static func initialTab(from arguments: [String]) -> String? {
        guard let i = arguments.firstIndex(of: flag), i + 1 < arguments.count else { return nil }
        return arguments[i + 1]
    }

    /// Dữ liệu mẫu cho một lời gọi web API; nil nếu không có.
    static func fixture(path: String, method: String) -> Data? {
        let route = path.split(separator: "?", maxSplits: 1).first.map(String.init) ?? path
        let parts = route.split(separator: "/").map(String.init)   // ["api", "classes", "<id>", "sessions"]
        let json: String?
        switch (method, route) {
        case ("GET", "/api/translate-history"):
            json = CommandLine.arguments.contains("-WordlyNoSavedWords") ? #"{"hasMore": false, "history": []}"# : history
        case ("GET", "/api/journal"): json = journal
        case ("GET", "/api/practice/sessions"): json = sessions
        case ("GET", "/api/profile"): json = termsOutdated ? profileOutdatedTerms : needsConsent ? profileNoConsent : profile
        case ("PUT", "/api/widget/schedule"): json = #"{"saved": 0, "dropped": 0}"#
        case ("GET", "/api/word-source"), ("PUT", "/api/word-source"):
            json = #"{"settings": {"include_saved": true, "include_bank": true, "pinned_ids": [], "pinned_only": false}, "updated_at": null}"#
        case ("POST", "/api/consent"): json = #"{"success": true, "terms_version": 1}"#
        case ("POST", "/api/translate"): json = #"{"translated": "kiên cường, mau phục hồi", "detectedLang": "EN"}"#
        case ("POST", "/api/practice"):
            return Data("Great job! Tell me more about your weekend — what did you do?".utf8)
        case ("POST", "/api/dictionary"): json = PreviewFixtures.dictionary
        case ("GET", "/api/quiz"): json = PreviewFixtures.quiz
        case ("POST", "/api/quiz"): json = PreviewFixtures.quizResult
        case ("POST", "/api/quiz/check"):
            json = #"{"correct": true, "correct_answer": "văn học, tác phẩm văn chương"}"#
        case ("GET", "/api/spinner/topics"): json = PreviewFixtures.topics
        case ("GET", "/api/spinner/interview"): json = PreviewFixtures.interview
        case ("GET", "/api/spinner/deep-talk"): json = PreviewFixtures.deepTalk
        case ("GET", "/api/spinner/history"): json = PreviewFixtures.spinHistory
        case ("POST", "/api/spinner/vocab-suggest"): json = PreviewFixtures.vocabSuggest
        case ("GET", "/api/words/by-topic"): json = PreviewFixtures.wordsByTopic
        case ("GET", "/api/push/preferences"), ("PUT", "/api/push/preferences"): json = PreviewFixtures.pushPrefs
        case ("GET", "/api/push/slots"): json = PreviewFixtures.pushSlots
        case ("PUT", "/api/push/slots"): json = #"{"success": true}"#
        case ("GET", "/api/suggestion-log"): json = PreviewFixtures.reminded
        // `-WordlyAds` → bật quảng cáo mở app (ID test của Google) để thử trên simulator
        case ("GET", "/api/app-config") where CommandLine.arguments.contains("-WordlyAds"):
            json = #"{"min_build": 0, "ads": {"enabled": true, "app_open_per_day": 1}}"#
        case ("POST", "/api/journal"):
            json = #"{"entry": {"id": "j-new", "content": "New entry", "created_at": "2026-10-06T09:00:00.000000+00:00"}}"#
        case ("PUT", "/api/profile"): json = #"{"success": true, "profile": {"id": "u1", "name": "Thiên"}}"#
        // Route có id động: /api/practice/sessions/<id>/title
        case ("POST", _) where parts.count == 5 && parts[1] == "practice" && parts[4] == "title":
            json = #"{"session": {"id": "s1", "title": "Ordering coffee", "created_at": "2026-10-06T07:00:00.000000+00:00", "updated_at": "2026-10-06T07:12:00.000000+00:00"}}"#
        // Xoá mềm: "Xoá hết" trả id mục chưa lưu (h3) để hiện "Hoàn tác"
        case ("DELETE", "/api/translate-history"): json = #"{"success": true, "ids": ["h3"]}"#
        case ("POST", "/api/translate-history/restore"): json = #"{"success": true, "restored": 1}"#
        case ("PATCH", "/api/learning/schedule"):
            let due = ISO8601DateFormatter().string(from: Date().addingTimeInterval(14 * 86_400))
            json = #"{"success": true, "state": "review", "review_count": 3, "due_at": "\#(due)", "scheduled_days": 14}"#
        case ("POST", "/api/translate-history"), ("PATCH", _), ("DELETE", _), ("PUT", _), ("POST", "/api/spinner/history"):
            json = #"{"success": true}"#
        default: json = nil
        }
        return json.map { Data($0.utf8) }
    }

    /// Lịch ôn tính theo giờ chạy (nhãn "hôm nay / sau n ngày" của Sổ từ Cozy có ý nghĩa khi chụp ảnh).
    private static var history: String {
        func due(_ days: Double) -> String { "\"\(ISO8601DateFormatter().string(from: Date().addingTimeInterval(days * 86_400)))\"" }
        return #"""
    {"hasMore": false, "history": [
      {"id": "h1", "is_saved": true, "source_text": "ephemeral", "translated_text": "thoáng qua, không bền", "direction": "EN→VI", "saved_at": "2026-10-06T08:15:02.123456+00:00", "due_at": null, "state": "new", "review_count": 0},
      {"id": "h2", "is_saved": true, "source_text": "resilient", "translated_text": "kiên cường, mau phục hồi", "direction": "EN→VI", "saved_at": "2026-10-06T02:40:10.5+00:00", "due_at": \#(due(-0.5)), "state": "relearning", "review_count": 2},
      {"id": "h3", "source_text": "cơ hội", "translated_text": "opportunity", "direction": "VI→EN", "saved_at": "2026-10-05T14:05:00+00:00"},
      {"id": "h4", "is_saved": true, "source_text": "meticulous", "translated_text": "tỉ mỉ, kỹ lưỡng", "direction": "EN→VI", "saved_at": "2026-10-03T11:30:00.000001+00:00", "due_at": \#(due(12)), "state": "review", "review_count": 4},
      {"id": "h5", "is_saved": true, "source_text": "Practice makes perfect, so keep going every day.", "translated_text": "Có công mài sắt có ngày nên kim, nên hãy tiếp tục mỗi ngày.", "direction": "EN→VI", "saved_at": "2026-10-02T09:00:00+00:00", "due_at": \#(due(3)), "state": "review", "review_count": 2}
    ]}
    """#
    }

    private static let journal = #"""
    {"entries": [
      {"id": "j1", "content": "Today I learned the word 'ephemeral'. Beautiful moments are often ephemeral.", "created_at": "2026-10-06T08:20:00.000000+00:00"},
      {"id": "j2", "content": "Practiced ordering coffee with Alex. I need to work on my pronunciation.", "created_at": "2026-10-05T13:00:00.000000+00:00"}
    ]}
    """#

    private static let sessions = #"""
    {"sessions": [
      {"id": "s1", "title": "Weekend plans", "created_at": "2026-10-06T07:00:00.000000+00:00", "updated_at": "2026-10-06T07:12:00.000000+00:00"},
      {"id": "s2", "title": "Job interview practice", "created_at": "2026-10-04T10:00:00.000000+00:00", "updated_at": "2026-10-04T10:25:00.000000+00:00"}
    ]}
    """#

    /// Hồ sơ xem trước: chưa có `journey_goal` (Tôi đoán "Đi học, thi cử" từ learning_goal "ielts").
    /// `-WordlyNewAccount` = tài khoản mới (chưa có learning_goal/skill_level).
    private static func profileJSON(termsVersion: Int?, current: Int) -> String {
        let args = CommandLine.arguments
        let newAccount = args.contains("-WordlyNewAccount")
        var fields = [#""id": "u1""#, #""name": "Thiên""#, #""timezone": "Asia/Ho_Chi_Minh""#]
        if !newAccount { fields += [#""skill_level": "B1""#, #""learning_goal": "ielts""#] }
        if let termsVersion { fields.append(#""terms_version": \#(termsVersion)"#) }
        return #"{"profile": {\#(fields.joined(separator: ", "))}, "email": "preview@wordly.app", "auth_provider": "email", "terms_current_version": \#(current)}"#
    }

    private static var profile: String { profileJSON(termsVersion: 1, current: 1) }
    private static var profileOutdatedTerms: String { profileJSON(termsVersion: 1, current: 2) }
    private static var profileNoConsent: String { profileJSON(termsVersion: nil, current: 1) }
}

/// Khung cho màn mở thẳng: thay MainTabView nên phải tự hiện paywall như app thật.
/// Chỉ modifier theo dõi ProStore — màn bên trong không bị dựng lại mỗi lần trạng thái Pro đổi.
struct PreviewScreenHost: View {
    let screen: String

    var body: some View {
        NavigationStack { PreviewScreens.view(for: screen) }
            .task { await ProStore.shared.refreshStatus() }
            .modifier(PreviewPaywallPresenter())
    }
}

private struct PreviewPaywallPresenter: ViewModifier {
    @ObservedObject private var pro = ProStore.shared
    func body(content: Content) -> some View {
        content.sheet(item: $pro.paywall) { reason in PaywallView(reason: reason) }
    }
}

/// Màn mở thẳng khi chụp ảnh kiểm giao diện (chỉ bản Debug).
enum PreviewScreens {
    /// Ảnh mẫu 3000×2000 dựng bằng code cho màn chỉnh khung ảnh nền widget.
    static let sampleBackground: CGImage = {
        let ctx = CGContext(data: nil, width: 3000, height: 2000, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
        let colors = [UIColor.systemTeal.cgColor, UIColor.systemIndigo.cgColor, UIColor.systemOrange.cgColor] as CFArray
        let g = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: nil)!
        ctx.drawLinearGradient(g, start: .zero, end: CGPoint(x: 3000, y: 2000), options: [])
        return ctx.makeImage()!
    }()

    @MainActor @ViewBuilder
    static func view(for name: String) -> some View {
        switch name {
        case "quiz": QuizView()
        case "vocab": TopicVocabularyView()
        case "spinner": SpeakSpinnerView()
        case "journal": JournalView()
        case "push": PushSettingsView()
        case "widget": WidgetSettingsView()
        case "login": LoginView()
        case "homestyle": NavigationStack { HomeStyleView(vm: WidgetSettingsViewModel()) }.task { await AdsCenter.shared.refresh() }
        case "paywall": PaywallView(reason: .limit(.savedWords, 30))
        case "forceupdate": ForceUpdateView()
        case "nudge": WidgetNudgeSheet(word: WidgetWordItem(id: "w1", word: "resilient", meaning: "kiên cường", isSaved: true))
        case "pushoffer": PushReminderOfferSheet(isPresented: .constant(true))
        case "widgetbg": WidgetBackgroundEditorView(source: sampleBackground, vm: WidgetSettingsViewModel(), onDone: {})
        default: Text("Không có màn \(name)")
        }
    }
}
#endif
