import Foundation

/// Giọng đọc mặc định US/UK (spec §4.5 ★), lưu ở máy (UserDefaults). Bảng ca chung với web:
/// design/phase2-cases.json › voice. `lang` "en" = tiếng Anh chưa chỉ định giọng → theo tuỳ chọn;
/// mã ghi rõ (en-US, en-GB của nút US/UK, vi-VN) giữ nguyên.
enum TTSVoice: String, CaseIterable, Identifiable {
    case us = "US", uk = "UK"

    static let storageKey = "wordly.ttsVoice"

    var id: String { rawValue }

    var label: String {
        switch self {
        case .us: return "Giọng Mỹ"
        case .uk: return "Giọng Anh"
        }
    }

    var lang: String {
        switch self {
        case .us: return "en-US"
        case .uk: return "en-GB"
        }
    }

    /// Giá trị đã lưu → giọng; trống/lạ → US.
    init(stored: String?) {
        self = TTSVoice(rawValue: (stored ?? "").trimmingCharacters(in: .whitespaces).uppercased()) ?? .us
    }

    static func current(_ defaults: UserDefaults = .standard) -> TTSVoice {
        TTSVoice(stored: defaults.string(forKey: storageKey))
    }

    static func resolve(_ lang: String, preference: TTSVoice) -> String {
        lang == "en" ? preference.lang : lang
    }

    static func resolve(_ lang: String, defaults: UserDefaults = .standard) -> String {
        resolve(lang, preference: current(defaults))
    }
}
