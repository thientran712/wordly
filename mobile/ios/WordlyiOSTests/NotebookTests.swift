import XCTest
@testable import Wordly

// Sổ từ Cozy (plan Phase 2 lát C). Đọc chung bảng ca design/phase2-cases.json > notebook với web
// (notebook.test.mjs): chip lọc, nhóm độ nhớ, lần ôn tới, đã nhắc 7 ngày, link cũ → đoạn mới.
final class NotebookTests: XCTestCase {
    private struct Root: Decodable { let notebook: Cases }
    private struct Cases: Decodable {
        struct Word: Decodable {
            let id: String; let source_text: String; let translated_text: String; let direction: String
            let saved_at: String; let is_saved: Bool; let due_at: String?; let state: String; let review_count: Int
        }
        struct KV: Decodable { let key: String; let label: String }
        struct Filter: Decodable { let chip: String; let query: String; let ids: [String] }
        struct Group: Decodable { let key: String; let title: String; let ids: [String] }
        struct OnlyMastered: Decodable { let ids: [String]; let groups: [Group] }
        struct Next: Decodable { let due_at: String?; let label: String?; let tone: String? }
        struct Reminded: Decodable { let items: [RemindedItem]; let words: [String] }
        struct Quick: Decodable { let count: Int; let enabled: Bool }
        struct ViewCase: Decodable {
            struct V: Decodable { let tab: String; let chip: String }
            let tab: String?; let chip: String?; let view: V
        }
        let now: String
        let words: [Word]
        let pinnedIds: [String]
        let chips: [KV]
        let tabs: [KV]
        let filter: [Filter]
        let dueCount: Int
        let groups: [Group]
        let groupsOnlyMastered: OnlyMastered
        let nextReview: [Next]
        let reminded: Reminded
        let quickQuiz: [Quick]
        let view: [ViewCase]
    }

    private func load() throws -> (Cases, [TranslateHistoryEntry], Date) {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "phase2-cases", withExtension: "json"))
        let c = try JSONDecoder().decode(Root.self, from: Data(contentsOf: url)).notebook
        let words = c.words.map {
            TranslateHistoryEntry(id: $0.id, sourceText: $0.source_text, translatedText: $0.translated_text,
                                  direction: $0.direction, savedAt: $0.saved_at, isSaved: $0.is_saved,
                                  dueAt: $0.due_at, state: $0.state, reviewCount: $0.review_count)
        }
        return (c, words, try XCTUnwrap(APIDate.parse(c.now)))
    }

    func testChipsAndTabs() throws {
        let (c, _, _) = try load()
        XCTAssertEqual(NotebookLogic.chips.map(\.rawValue), c.chips.map(\.key))
        XCTAssertEqual(NotebookLogic.chips.map(\.label), c.chips.map(\.label))
        XCTAssertEqual(NotebookLogic.Tab.allCases.map(\.rawValue), c.tabs.map(\.key))
        XCTAssertEqual(NotebookLogic.Tab.allCases.map(\.label), c.tabs.map(\.label))
    }

    func testFilterByChipAndQuery() throws {
        let (c, words, now) = try load()
        for f in c.filter {
            let got = NotebookLogic.filter(words, chip: NotebookLogic.Chip(key: f.chip), now: now,
                                           query: f.query, pinnedIds: c.pinnedIds)
            XCTAssertEqual(got.map(\.id), f.ids, "\(f)")
        }
        XCTAssertEqual(NotebookLogic.dueCount(words, now: now), c.dueCount)
    }

    func testGroupsByMemory() throws {
        let (c, words, _) = try load()
        let got = NotebookLogic.groups(words)
        XCTAssertEqual(got.map(\.key), c.groups.map(\.key))
        XCTAssertEqual(got.map(\.title), c.groups.map(\.title))
        XCTAssertEqual(got.map { $0.words.map(\.id) }, c.groups.map(\.ids))
        let only = NotebookLogic.groups(words.filter { c.groupsOnlyMastered.ids.contains($0.id) })
        XCTAssertEqual(only.map(\.key), c.groupsOnlyMastered.groups.map(\.key))
        XCTAssertEqual(only.map { $0.words.map(\.id) }, c.groupsOnlyMastered.groups.map(\.ids))
        XCTAssertTrue(NotebookLogic.groups([]).isEmpty)
    }

    func testNextReviewLabel() throws {
        let (c, _, now) = try load()
        for n in c.nextReview {
            let got = NotebookLogic.nextReview(dueAt: n.due_at, now: now)
            XCTAssertEqual(got?.label, n.label, "\(n)")
            XCTAssertEqual(got?.tone.rawValue, n.tone, "\(n)")
        }
    }

    func testRemindedWithin7Days() throws {
        let (c, _, now) = try load()
        XCTAssertEqual(NotebookLogic.remindedWithin7Days(c.reminded.items, now: now), c.reminded.words)
        XCTAssertEqual(NotebookLogic.remindedWithin7Days([], now: now), [])
    }

    func testQuickQuizNeedsFourWords() throws {
        for q in try load().0.quickQuiz {
            XCTAssertEqual(NotebookLogic.quickQuizEnabled(count: q.count), q.enabled, "\(q.count)")
        }
    }

    func testLegacyLinksOpenRightSection() throws {
        for v in try load().0.view {
            let got = NotebookLogic.view(tab: v.tab, chip: v.chip)
            XCTAssertEqual(got.tab.rawValue, v.view.tab, "\(v)")
            XCTAssertEqual(got.chip.rawValue, v.view.chip, "\(v)")
        }
    }

    func testHistoryEntryDecodesScheduleFields() throws {
        let json = #"{"id":"a","source_text":"x","translated_text":"y","direction":"EN→VI","saved_at":"2027-01-01T00:00:00Z","is_saved":true,"due_at":null,"state":"new","review_count":0}"#
        let e = try JSONDecoder().decode(TranslateHistoryEntry.self, from: Data(json.utf8))
        XCTAssertNil(e.dueAt); XCTAssertEqual(e.state, "new"); XCTAssertEqual(e.reviewCount, 0)
        // API cũ không có 3 trường → vẫn đọc được
        let old = #"{"id":"a","source_text":"x","translated_text":"y","direction":"EN→VI","saved_at":"2027-01-01T00:00:00Z"}"#
        XCTAssertNoThrow(try JSONDecoder().decode(TranslateHistoryEntry.self, from: Data(old.utf8)))
    }
}
