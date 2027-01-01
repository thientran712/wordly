import Foundation

/// Màn Tôi (spec §4.5). Trước phase 5/6, danh thiếp chỉ có tên, CEFR, mục tiêu.
/// Bảng ca chung với web: design/phase2-cases.json › me.
enum MeLogic {
    struct Card: Equatable {
        let name: String
        let named: Bool
        let initial: String
        let cefr: String?
        let goal: JourneyGoal
    }

    /// Mục tiêu đang dùng: đã chọn, hoặc suy từ learning_goal (như màn Chọn mục tiêu).
    static func currentGoal(journeyGoal: String?, learningGoal: String?) -> JourneyGoal {
        JourneyGoal(rawValue: journeyGoal ?? "") ?? JourneyGoal.infer(learningGoal: learningGoal)
    }

    static func idCard(name: String?, email: String?, skill: String?, journeyGoal: String?, learningGoal: String?) -> Card {
        let trimmed = (name ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let from = trimmed.isEmpty ? (email ?? "").trimmingCharacters(in: .whitespaces) : trimmed
        return Card(
            name: trimmed.isEmpty ? "Thêm tên của bạn" : trimmed,
            named: !trimmed.isEmpty,
            initial: from.first.map { String($0).uppercased() } ?? "?",
            cefr: TranslateCozy.cefr(fromLevel: skill),
            goal: currentGoal(journeyGoal: journeyGoal, learningGoal: learningGoal)
        )
    }

    /// Dòng phụ của mục "Mục tiêu": "Phỏng vấn & đi làm · Nói được chút".
    static func goalSummary(skill: String?, journeyGoal: String?, learningGoal: String?) -> String {
        let goal = currentGoal(journeyGoal: journeyGoal, learningGoal: learningGoal).title
        guard let comfort = ComfortLevel(skill: skill) else { return goal }
        return "\(goal) · \(comfort.label)"
    }
}
