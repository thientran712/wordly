import Foundation

/// Mục tiêu Hành trình (spec §4.1, §7.1). Logic thuần, bảng ca chung với web: design/phase2-cases.json.
/// `learning_goal` cũ vẫn giữ (kho từ theo kỳ thi dùng); `journey_goal` là cột mới.
enum JourneyGoal: String, CaseIterable, Identifiable {
    case study, work, travel, daily

    var id: String { rawValue }

    var title: String {
        switch self {
        case .study: return "Đi học, thi cử"
        case .work: return "Phỏng vấn & đi làm"
        case .travel: return "Du lịch"
        case .daily: return "Giao tiếp hằng ngày"
        }
    }

    var icon: WordlyIcon {
        switch self {
        case .study: return .pClass
        case .work: return .pInterview
        case .travel: return .pPlane
        case .daily: return .pHello
        }
    }

    static func infer(learningGoal: String?) -> JourneyGoal {
        switch (learningGoal ?? "").lowercased() {
        case "business": return .work
        case "travel": return .travel
        case "toeic", "ielts": return .study
        default: return .daily
        }
    }

    struct Choice: Equatable {
        let picked: JourneyGoal?
        /// Hiện câu "Mình đoán bạn học để… đúng không?"
        let guessed: Bool
        let comfort: ComfortLevel?
    }

    static func choice(journeyGoal: String?, learningGoal: String?, skill: String?) -> Choice {
        let comfort = ComfortLevel(skill: skill)
        if let g = journeyGoal.flatMap(JourneyGoal.init(rawValue:)) {
            return Choice(picked: g, guessed: false, comfort: comfort)
        }
        if let lg = learningGoal, !lg.isEmpty {
            return Choice(picked: infer(learningGoal: lg), guessed: true, comfort: comfort)
        }
        return Choice(picked: nil, guessed: false, comfort: comfort)
    }

    /// Có phải đưa người dùng qua màn Chọn mục tiêu không (chưa tải được hồ sơ → không chặn).
    static func gateNeeded(profileLoaded: Bool, journeyGoal: String?) -> Bool {
        guard profileLoaded else { return false }
        return journeyGoal.flatMap(JourneyGoal.init(rawValue:)) == nil
    }
}

/// 3 mức trình độ ở màn Chọn mục tiêu ↔ `skill_level`.
enum ComfortLevel: String, CaseIterable, Identifiable {
    case beginner, some, confident

    var id: String { rawValue }

    var label: String {
        switch self {
        case .beginner: return "Mới bắt đầu"
        case .some: return "Nói được chút"
        case .confident: return "Khá tự tin"
        }
    }

    var skill: String {
        switch self {
        case .beginner: return "A2"
        case .some: return "B1"
        case .confident: return "B2"
        }
    }

    init?(skill: String?) {
        switch skill {
        case "A1", "A2": self = .beginner
        case "B1": self = .some
        case "B2", "C1", "C2": self = .confident
        default: return nil
        }
    }

    /// `skill_level` cần ghi; nil = không ghi (không đổi mức thì không ghi đè, vd. C1 giữ C1).
    static func skillToSave(current: String?, chosen: ComfortLevel?) -> String? {
        guard let chosen else { return nil }
        if ComfortLevel(skill: current) == chosen { return nil }
        return chosen.skill
    }
}
