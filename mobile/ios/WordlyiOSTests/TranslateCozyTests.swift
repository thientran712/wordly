import XCTest
@testable import Wordly

// Màn Dịch Cozy (plan Phase 2 lát B). Đọc chung bảng ca design/phase2-cases.json với web
// (translate-view.test.mjs): mục tiêu ngày, nhãn CEFR, trạng thái công cụ, chip Vừa tra.
final class TranslateCozyTests: XCTestCase {
    private struct Cases: Decodable {
        struct Goal: Decodable { let savedToday: Int?; let done: Int; let complete: Bool }
        struct Cefr: Decodable { let level: String?; let cefr: String? }
        struct Tool: Decodable { let enforced: Bool; let pro: Bool; let used: Int; let limit: Int?; let state: String; let left: Int? }
        struct Entry: Decodable {
            let source_text: String; let is_saved: Bool?; let saved_at: String?
            let direction: String?; let translated_text: String?
        }
        struct SavedToday: Decodable { let now: String; let entries: [Entry]; let count: Int }
        struct Recent: Decodable { let text: String; let direction: String; let translated: String }
        struct Recents: Decodable { let limit: Int; let entries: [Entry]; let result: [Recent] }
        let dailyGoalTarget: Int
        let dailyGoalProgress: [Goal]
        let cefrFromLevel: [Cefr]
        let toolState: [Tool]
        let savedTodayCount: SavedToday
        let recentLookups: Recents
    }

    private func cases() throws -> Cases {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "phase2-cases", withExtension: "json"))
        return try JSONDecoder().decode(Cases.self, from: Data(contentsOf: url))
    }

    private func entry(_ e: Cases.Entry, _ i: Int) -> TranslateHistoryEntry {
        TranslateHistoryEntry(id: "\(i)", sourceText: e.source_text, translatedText: e.translated_text ?? "",
                              direction: e.direction ?? "EN→VI", savedAt: e.saved_at ?? "", isSaved: e.is_saved)
    }

    func testDailyGoalProgress() throws {
        let c = try cases()
        XCTAssertEqual(TranslateCozy.dailyGoalTarget, c.dailyGoalTarget)
        for g in c.dailyGoalProgress {
            let got = TranslateCozy.dailyGoalProgress(savedToday: g.savedToday)
            XCTAssertEqual(got, .init(done: g.done, target: c.dailyGoalTarget, complete: g.complete), "\(String(describing: g.savedToday))")
        }
    }

    func testCefrFromLevel() throws {
        for c in try cases().cefrFromLevel {
            XCTAssertEqual(TranslateCozy.cefr(fromLevel: c.level), c.cefr, c.level ?? "nil")
        }
    }

    func testToolState() throws {
        for c in try cases().toolState {
            let got = TranslateCozy.toolState(BillingStatus.Counter(used: c.used, limit: c.limit),
                                              showsLimits: c.enforced && !c.pro)
            XCTAssertEqual(got.state.rawValue, c.state, "\(c)")
            XCTAssertEqual(got.left, c.left, "\(c)")
        }
    }

    func testSavedTodayCountUsesVietnamDay() throws {
        let c = try cases().savedTodayCount
        let now = try XCTUnwrap(APIDate.parse(c.now))
        XCTAssertEqual(TranslateCozy.savedTodayCount(c.entries.enumerated().map { entry($1, $0) }, now: now), c.count)
    }

    func testRecentLookupsDedupesAndCaps() throws {
        let c = try cases().recentLookups
        let got = TranslateCozy.recentLookups(c.entries.enumerated().map { entry($1, $0) }, limit: c.limit)
        XCTAssertEqual(got.map(\.text), c.result.map(\.text))
        XCTAssertEqual(got.map(\.direction), c.result.map(\.direction))
        XCTAssertEqual(got.map(\.translated), c.result.map(\.translated))
    }
}
