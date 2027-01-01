import Foundation

// MARK: - Profile
struct UserProfile: Codable, Identifiable {
    let id: String
    var name: String?
    var skillLevel: String?
    var learningGoal: String?
    var timezone: String?
    /// Phiên bản Điều khoản đã đồng ý (nil = chưa)
    var termsVersion: Int?
    /// Mục tiêu Hành trình (study|work|travel|daily), nil = chưa chọn / server cũ chưa có cột
    var journeyGoal: String?

    enum CodingKeys: String, CodingKey {
        case id
        case name
        case skillLevel = "skill_level"
        case learningGoal = "learning_goal"
        case timezone
        case termsVersion = "terms_version"
        case journeyGoal = "journey_goal"
    }
}

struct ProfileResponse: Codable {
    let profile: UserProfile?
    let email: String?
    let authProvider: String?
    /// Phiên bản Điều khoản người dùng phải đồng ý (server cũ không có → nil)
    let termsCurrentVersion: Int?

    enum CodingKeys: String, CodingKey {
        case profile
        case email
        case authProvider = "auth_provider"
        case termsCurrentVersion = "terms_current_version"
    }
}

// MARK: - Translation
struct TranslateRequest: Codable {
    let text: String
    let source: String
    let target: String
    /// "voice" khi chữ đến từ ghi âm → server tính lượt dịch nâng cao (spec Pro §3)
    var input: String? = nil
    /// Mã một lần nhập — server tính tối đa 1 lượt cho mỗi mã trong ngày (gõ / nói dần gửi nhiều request)
    var quotaKey: String? = nil

    enum CodingKeys: String, CodingKey { case text, source, target, input, quotaKey = "quota_key" }
}

/// POST /api/dictionary — `purpose: "widget"` = tra ngầm cho widget, server chỉ trả cache, không tính lượt.
struct DictionaryRequest: Encodable {
    let word: String
    var purpose: String? = nil
}

struct TranslateResponse: Codable {
    let translated: String?
    let detectedLang: String?
    let error: String?

    enum CodingKeys: String, CodingKey {
        case translated
        case detectedLang
        case error
    }
}

// Dịch bằng ảnh (OCR + dịch trong 1 lần gọi vision AI) — khớp
// web/src/app/api/translate/image/route.js. Ảnh gửi dạng data URL base64,
// không multipart (route web nhận JSON {image: "data:image/...;base64,..."}).
struct TranslateImageRequest: Encodable {
    let image: String
}

struct TranslateImageResponse: Decodable {
    let sourceText: String?
    let translatedText: String?
    let error: String?

    enum CodingKeys: String, CodingKey {
        case sourceText = "source_text"
        case translatedText = "translated_text"
        case error
    }
}

struct TranslateHistoryEntry: Codable, Identifiable, Equatable {
    let id: String
    let sourceText: String
    let translatedText: String
    let direction: String
    let savedAt: String
    var isSaved: Bool?
    /// Lịch ôn (Sổ từ Cozy, Phase 2 lát C) — API cũ không có thì nil.
    var dueAt: String? = nil
    var state: String? = nil
    var reviewCount: Int? = nil

    enum CodingKeys: String, CodingKey {
        case id
        case sourceText = "source_text"
        case translatedText = "translated_text"
        case direction
        case savedAt = "saved_at"
        case isSaved = "is_saved"
        case dueAt = "due_at"
        case state
        case reviewCount = "review_count"
    }

    var savedDate: Date {
        APIDate.parse(savedAt) ?? Date()
    }

    /// Giọng đọc câu gốc theo chiều dịch.
    /// "en" = tiếng Anh theo giọng mặc định (TTSVoice); VI→EN đọc tiếng Việt.
    var speakLang: String { direction == "EN→VI" ? "en" : "vi-VN" }
}

struct TranslateHistoryResponse: Codable {
    let history: [TranslateHistoryEntry]
    let hasMore: Bool
}

struct SaveTranslationRequest: Codable {
    let sourceText: String
    let translatedText: String
    let direction: String

    enum CodingKeys: String, CodingKey {
        case sourceText = "source_text"
        case translatedText = "translated_text"
        case direction
    }
}

// MARK: - Journal
struct JournalEntry: Codable, Identifiable {
    let id: String
    let content: String
    let createdAt: String

    enum CodingKeys: String, CodingKey {
        case id, content
        case createdAt = "created_at"
    }

    var createdDate: Date {
        APIDate.parse(createdAt) ?? Date()
    }
}

struct JournalResponse: Codable {
    let entries: [JournalEntry]
}

struct AddJournalRequest: Codable {
    let content: String
}

// MARK: - Practice
struct ChatMessage: Codable, Identifiable, Equatable {
    var id = UUID()
    let role: String  // "user" | "assistant"
    let content: String

    enum CodingKeys: String, CodingKey {
        case role, content
    }
}

struct PracticeRequest: Codable {
    let messages: [ChatMessage]
    let vocabularyContext: Bool?
    /// Luyện theo một từ (web: /practice?word=…) — Alex dạy đúng từ này.
    var word: String? = nil
}

struct PracticeSession: Codable, Identifiable {
    let id: String
    var title: String
    var messages: [ChatMessage]?
    let createdAt: String
    var updatedAt: String

    enum CodingKeys: String, CodingKey {
        case id, title, messages
        case createdAt = "created_at"
        case updatedAt = "updated_at"
    }

    var updatedDate: Date {
        APIDate.parse(updatedAt) ?? Date()
    }
}

struct PracticeSessionsResponse: Codable {
    let sessions: [PracticeSession]
}

struct PracticeSessionResponse: Codable {
    let session: PracticeSession?
}

struct CreateSessionRequest: Codable {
    let title: String
    let messages: [ChatMessage]
    var wordId: String? = nil

    enum CodingKeys: String, CodingKey {
        case title, messages
        case wordId = "word_id"
    }
}

struct PatchSessionRequest: Codable {
    let title: String?
    let messages: [ChatMessage]?
}

// MARK: - Word Suggestions (Datamuse)
struct DatamuseWord: Codable {
    let word: String
    let score: Int?
    let tags: [String]?
}
