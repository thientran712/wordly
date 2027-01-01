import SwiftUI

/// Điều hướng giữa các tab — dùng cho lối tắt kiểu "Hỏi Alex về từ này" (từ
/// màn Dịch, Từ vựng theo chủ đề) giống web /practice?word=… .
@MainActor
final class AppRouter: ObservableObject {
    /// Tạm ẩn tính năng Luyện nói với Alex (quyết định 11/10/2026) — đổi lại
    /// `true` để mở lại, không xoá code. Ẩn mọi nút "Hỏi Alex"/"Học từ này
    /// với Alex" ở các màn xem chi tiết từ vựng, và ẩn luôn chế độ Alex
    /// trong tab Luyện nói (chỉ còn Vòng quay chủ đề).
    static let alexPracticeEnabled = false

    /// 5 tab UI Cozy (spec §4.0), giống TABS của web (web/src/lib/routes.js).
    /// Dịch là tab đầu — mở app là dịch ngay. Tab "Tôi" giữ tên case `.profile`.
    enum Tab: String, Hashable, CaseIterable {
        case translate, journey, review, arena, profile

        var label: String {
            switch self {
            case .translate: return "Dịch"
            case .journey: return "Hành trình"
            case .review: return "Ôn tập"
            case .arena: return "Thi đấu"
            case .profile: return "Tôi"
            }
        }

        var icon: WordlyIcon {
            switch self {
            case .translate: return .kTranslate
            case .journey: return .kPath
            case .review: return .kInbox
            case .arena: return .kDuel
            case .profile: return .kUser
            }
        }

        /// Tên tab trong `-WordlyUIPreview <tên>`, nhận cả tên tab cũ (vocab → Ôn tập, speak → Hành trình).
        init?(previewName: String) {
            switch previewName {
            case "vocab": self = .review
            case "speak": self = .journey
            default: self.init(rawValue: previewName)
            }
        }
    }

    /// Tab Ôn tập gồm hai phần: Ôn tập (hộp thư + Ôn nhanh) và Sổ từ (Từ của tôi · Kho từ · Câu hay).
    enum ReviewSection: String, Hashable, CaseIterable {
        case practice, notebook

        var title: String { self == .practice ? "Ôn tập" : "Sổ từ" }

        init?(previewName: String) {
            switch previewName {
            case "vocab": self = .notebook
            case "review": self = .practice
            default: return nil
            }
        }
    }
    @Published var reviewSection: ReviewSection = AppRouter.startReviewSection
    /// Màn đang trong phiên (quiz…) ẩn thanh tab Cozy — thay cho `.toolbar(.hidden, for: .tabBar)`.
    @Published var tabBarHidden = false

    /// Sổ từ "Ôn n từ này" → mở thẳng quiz (ReviewCozyView đọc rồi xoá).
    @Published var quizRequested = false

    func openPractice(quiz: Bool = false) {
        quizRequested = quiz
        reviewSection = .practice
        selectedTab = .review
    }
    func openNotebook() { reviewSection = .notebook; selectedTab = .review }

    /// Hai chế độ trong tab Luyện nói
    enum SpeakMode: String, Hashable, CaseIterable {
        case alex, spinner
        var title: String { self == .alex ? "Luyện với Alex" : "Vòng quay chủ đề" }
    }

    @Published var selectedTab: Tab = AppRouter.startTab

    /// Hai chế độ trong tab Từ vựng (đặt ở router để link từ widget chọn được)
    /// "Đã nhắc" đứng đầu (chủ dự án 13/10/2026); mặc định vẫn mở "Đã lưu".
    enum VocabMode: Hashable, CaseIterable { case reminded, saved, topics }
    @Published var vocabMode: VocabMode = .saved
    /// Từ vừa bấm trên widget — màn Đã lưu / Từ mới mở popup rồi xoá.
    @Published var widgetWord: WidgetDeepLink?

    /// `wordly://word?...` từ widget → tab Từ vựng, đúng chế độ, mở popup từ đó.
    /// `wordly://pro` (push nhắc gia hạn Pro) → tab Cá nhân.
    func open(_ url: URL) {
        if ProRenewal.isProLink(url) { selectedTab = .profile; return }
        guard let link = WidgetDeepLink(url: url) else { return }
        vocabMode = link.fromBank ? .topics : .saved
        openNotebook()
        widgetWord = link
    }
    @Published var speakMode: SpeakMode = alexPracticeEnabled ? .alex : .spinner

    private static var startTab: Tab {
        #if DEBUG
        if let name = PreviewMode.initialTab, let tab = Tab(previewName: name) { return tab }
        #endif
        return .translate
    }

    private static var startReviewSection: ReviewSection {
        #if DEBUG
        if let name = PreviewMode.initialTab, let section = ReviewSection(previewName: name) { return section }
        #endif
        return .practice
    }
    /// Từ cần luyện với Alex — tab Luyện nói đọc rồi xoá.
    @Published var practiceWord: PracticeWord?

    struct PracticeWord: Equatable {
        let word: String
        let wordId: String?
    }

    func practice(word: String, wordId: String? = nil) {
        practiceWord = PracticeWord(word: word, wordId: wordId)
        speakMode = .alex
        selectedTab = .journey
    }
}
