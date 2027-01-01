import Foundation

/// Logic thuần của màn Dịch Cozy (plan Phase 2 lát B) — khớp web `lib/ui/translate-view.js`
/// qua bảng ca chung `design/phase2-cases.json` (TranslateCozyTests).
enum TranslateCozy {
    /// Thẻ mục tiêu ngày "Lưu 3 từ mới hôm nay".
    static let dailyGoalTarget = 3

    struct GoalProgress: Equatable {
        let done: Int
        let target: Int
        let complete: Bool
    }

    static func dailyGoalProgress(savedToday: Int?) -> GoalProgress {
        let done = min(max(0, savedToday ?? 0), dailyGoalTarget)
        return GoalProgress(done: done, target: dailyGoalTarget, complete: done >= dailyGoalTarget)
    }

    private static let cefrLevels: Set<String> = ["A1", "A2", "B1", "B2", "C1", "C2"]

    /// `words.level` → nhãn CEFR; giá trị lạ → nil (không hiện nhãn).
    static func cefr(fromLevel level: String?) -> String? {
        guard let v = level?.trimmingCharacters(in: .whitespaces).uppercased(), cefrLevels.contains(v) else { return nil }
        return v
    }

    /// Ngưỡng hiện dòng "còn n lượt" (ProCounterLine).
    static let lowLeft = 2

    struct ToolState: Equatable {
        enum Kind: String { case open, low, locked }
        let state: Kind
        let left: Int?
    }

    /// Công cụ (Ảnh / Nói / Từ điển…): open | low (còn ≤ 2) | locked (hết lượt) — chỉ khi server đang chặn và chưa Pro.
    static func toolState(_ counter: BillingStatus.Counter, showsLimits: Bool) -> ToolState {
        guard showsLimits, let left = counter.remaining else { return ToolState(state: .open, left: nil) }
        if left == 0 { return ToolState(state: .locked, left: 0) }
        return ToolState(state: left <= lowLeft ? .low : .open, left: left)
    }

    private static let vietnam = TimeZone(identifier: "Asia/Ho_Chi_Minh")!

    /// Số mục lịch sử đã Lưu trong hôm nay (giờ VN).
    static func savedTodayCount(_ entries: [TranslateHistoryEntry], now: Date = Date()) -> Int {
        let today = APIDate.dayKey(now, timeZone: vietnam)
        return entries.filter { e in
            guard e.isSaved == true, let d = APIDate.parse(e.savedAt) else { return false }
            return APIDate.dayKey(d, timeZone: vietnam) == today
        }.count
    }

    struct Recent: Equatable, Hashable {
        let text: String
        let direction: String
        let translated: String
    }

    /// Chip "Vừa tra": mới nhất trước, bỏ trùng theo (chiều dịch, chữ thường đã trim), tối đa `limit`.
    static func recentLookups(_ entries: [TranslateHistoryEntry], limit: Int = 5) -> [Recent] {
        var seen = Set<String>()
        var out: [Recent] = []
        for e in entries {
            let text = e.sourceText.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !text.isEmpty, seen.insert("\(e.direction)|\(text.lowercased())").inserted else { continue }
            out.append(Recent(text: text, direction: e.direction, translated: e.translatedText))
            if out.count == limit { break }
        }
        return out
    }
}
