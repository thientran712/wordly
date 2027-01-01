import Foundation

/// Sổ từ → "Từ của tôi" (UI Cozy Phase 2 lát C, spec §4.4 ⑨) — logic thuần.
/// Bảng ca chung với web: design/phase2-cases.json > notebook (web/src/lib/learning/notebook.js).
/// Ngày theo giờ Việt Nam; lịch ôn = due_at/state/review_count của translate_history (thang không đổi).
enum NotebookLogic {
    enum Tab: String, CaseIterable, Hashable {
        case mine, bank, phrases
        var label: String {
            switch self {
            case .mine: return "Từ của tôi"
            case .bank: return "Kho từ"
            case .phrases: return "Câu hay"
            }
        }
    }

    enum Chip: String, CaseIterable, Hashable {
        case all, due, recent, reminded, pinned
        /// Khoá lạ → Tất cả.
        init(key: String?) { self = Chip(rawValue: key ?? "") ?? .all }
        var label: String {
            switch self {
            case .all: return "Tất cả"
            case .due: return "Đến hạn"
            case .recent: return "Mới lưu"
            case .reminded: return "Đã nhắc 7 ngày"
            case .pinned: return "Đã ghim"
            }
        }
    }

    static let chips = Chip.allCases
    static let recentDays = 7
    static let masteredReviews = 4
    static let quickQuizMin = 4

    static let vietnam: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "Asia/Ho_Chi_Minh")!
        return c
    }()

    // MARK: Link cũ

    /// (?tab, ?chip) → đoạn + chip. Tên cũ: saved / reminded / new (Từ vựng), journal (Sổ tay câu hay).
    static func view(tab: String?, chip: String?) -> (tab: Tab, chip: Chip) {
        switch tab {
        case "saved": return (.mine, .all)
        case "reminded": return (.mine, .reminded)
        case "new": return (.bank, .all)
        case "journal": return (.phrases, .all)
        default:
            let t = Tab(rawValue: tab ?? "") ?? .mine
            return (t, t == .mine ? Chip(key: chip) : .all)
        }
    }

    // MARK: Lọc

    /// Tìm không dấu, không phân biệt hoa thường: "Cầu" ~ "cau", "đ" ~ "d".
    static func fold(_ s: String) -> String {
        s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil)
            .replacingOccurrences(of: "đ", with: "d")
            .replacingOccurrences(of: "Đ", with: "d")
            .lowercased()
            .split(whereSeparator: \.isWhitespace).joined(separator: " ")
    }

    private static func daysBetween(_ from: Date, _ to: Date) -> Int {
        let a = vietnam.startOfDay(for: from), b = vietnam.startOfDay(for: to)
        return vietnam.dateComponents([.day], from: a, to: b).day ?? 0
    }

    /// Đến hạn: chưa có lịch (mới lưu) hoặc due_at rơi vào hôm nay / trước đó (giờ VN).
    static func isDue(_ w: TranslateHistoryEntry, now: Date) -> Bool {
        guard let raw = w.dueAt else { return true }
        guard let due = APIDate.parse(raw) else { return false }
        return daysBetween(now, due) <= 0
    }

    static func isMastered(_ w: TranslateHistoryEntry) -> Bool {
        (w.reviewCount ?? 0) >= masteredReviews && w.state != "relearning"
    }

    private static func isRecent(_ w: TranslateHistoryEntry, now: Date) -> Bool {
        guard let saved = APIDate.parse(w.savedAt) else { return false }
        return daysBetween(saved, now) < recentDays
    }

    /// Chip "Đã nhắc 7 ngày" là danh sách riêng theo ngày (gồm cả từ kho) → ở đây như "Tất cả".
    static func filter(_ words: [TranslateHistoryEntry], chip: Chip, now: Date, query: String = "",
                       pinnedIds: [String] = []) -> [TranslateHistoryEntry] {
        var list = words
        switch chip {
        case .due: list = list.filter { isDue($0, now: now) }
        case .recent: list = list.filter { isRecent($0, now: now) }
        case .pinned:
            let pinned = Set(pinnedIds)
            list = list.filter { pinned.contains($0.id) }
        case .all, .reminded: break
        }
        let q = fold(query)
        guard !q.isEmpty else { return list }
        return list.filter { fold($0.sourceText).contains(q) || fold($0.translatedText).contains(q) }
    }

    static func dueCount(_ words: [TranslateHistoryEntry], now: Date) -> Int {
        words.filter { isDue($0, now: now) }.count
    }

    // MARK: Nhóm

    struct Group: Identifiable, Equatable {
        let key: String
        let title: String
        let words: [TranslateHistoryEntry]
        var id: String { key }
    }

    /// "Sắp được nhắn để ôn" / "Đã nhớ chắc"; trong nhóm: lịch gần nhất trước (chưa có lịch đứng đầu), bỏ nhóm trống.
    static func groups(_ words: [TranslateHistoryEntry]) -> [Group] {
        func key(_ w: TranslateHistoryEntry) -> Double {
            guard let raw = w.dueAt, let d = APIDate.parse(raw) else { return -.infinity }
            return d.timeIntervalSince1970
        }
        func byDue(_ arr: [TranslateHistoryEntry]) -> [TranslateHistoryEntry] {
            arr.enumerated().sorted { a, b in
                let ka = key(a.element), kb = key(b.element)
                return ka == kb ? a.offset < b.offset : ka < kb
            }.map(\.element)
        }
        return [
            Group(key: "upcoming", title: "Sắp được nhắn để ôn", words: byDue(words.filter { !isMastered($0) })),
            Group(key: "mastered", title: "Đã nhớ chắc", words: byDue(words.filter(isMastered))),
        ].filter { !$0.words.isEmpty }
    }

    // MARK: Lần ôn tới

    struct NextReview: Equatable {
        enum Tone: String { case due, later }
        let label: String
        let tone: Tone
    }

    /// "hôm nay" (coral) khi đến hạn, "sau n ngày" (mint); ngày hỏng → nil.
    static func nextReview(dueAt: String?, now: Date) -> NextReview? {
        guard let raw = dueAt else { return NextReview(label: "hôm nay", tone: .due) }
        guard let due = APIDate.parse(raw) else { return nil }
        let n = daysBetween(now, due)
        return n <= 0 ? NextReview(label: "hôm nay", tone: .due) : NextReview(label: "sau \(n) ngày", tone: .later)
    }

    // MARK: Đã nhắc

    /// Từ đã nhắc qua thông báo / widget trong 7 ngày VN — mỗi từ một lần, gần nhất trước.
    static func remindedWithin7Days(_ items: [RemindedItem], now: Date) -> [String] {
        let kept = items.filter { $0.source == "push" || $0.source == "widget" }
        var seen = Set<String>()
        var out: [String] = []
        for section in RemindedLogic.group(kept, now: now, calendar: vietnam) {
            for row in section.rows where seen.insert(WordMix.normalize(row.word)).inserted {
                out.append(row.word)
            }
        }
        return out
    }

    static func quickQuizEnabled(count: Int) -> Bool { count >= quickQuizMin }
}
