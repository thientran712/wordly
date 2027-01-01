import XCTest
@testable import Wordly

// Màn Tôi + giọng đọc mặc định (plan Phase 2 lát D). Bảng ca chung với web:
// design/phase2-cases.json › voice (voice-preference.test.mjs) và › me (me-screen.test.mjs).
final class MeScreenTests: XCTestCase {
    private struct Root: Decodable { let voice: Voice; let me: Me }
    private struct Voice: Decodable {
        struct Option: Decodable { let key: String; let label: String; let lang: String }
        struct Pref: Decodable { let raw: String?; let pref: String }
        struct Resolve: Decodable { let lang: String; let pref: String; let out: String }
        let storageKey: String
        let options: [Option]
        let preference: [Pref]
        let resolve: [Resolve]
    }
    private struct Profile: Decodable {
        let name: String?; let skill_level: String?; let journey_goal: String?; let learning_goal: String?
    }
    private struct Me: Decodable {
        struct Card: Decodable { let name: String; let named: Bool; let initial: String; let cefr: String?; let goal: String }
        struct CardCase: Decodable { let profile: Profile?; let email: String?; let out: Card }
        struct Summary: Decodable { let profile: Profile?; let out: String }
        let goalLabels: [String: String]
        let idCard: [CardCase]
        let goalSummary: [Summary]
    }

    private func load() throws -> Root {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "phase2-cases", withExtension: "json"))
        return try JSONDecoder().decode(Root.self, from: Data(contentsOf: url))
    }

    func testVoiceOptionsMatchSharedTable() throws {
        let v = try load().voice
        XCTAssertEqual(TTSVoice.storageKey, v.storageKey)
        XCTAssertEqual(TTSVoice.allCases.map(\.rawValue), v.options.map(\.key))
        XCTAssertEqual(TTSVoice.allCases.map(\.label), v.options.map(\.label))
        XCTAssertEqual(TTSVoice.allCases.map(\.lang), v.options.map(\.lang))
    }

    func testVoicePreferenceDefaultsToUS() throws {
        for c in try load().voice.preference {
            XCTAssertEqual(TTSVoice(stored: c.raw).rawValue, c.pref, "\(String(describing: c.raw))")
        }
    }

    func testResolveSpeakLang() throws {
        for c in try load().voice.resolve {
            XCTAssertEqual(TTSVoice.resolve(c.lang, preference: TTSVoice(stored: c.pref)), c.out, "\(c.lang) \(c.pref)")
        }
    }

    func testStoredVoiceIsReadFromUserDefaults() {
        let d = UserDefaults(suiteName: "MeScreenTests")!
        d.removePersistentDomain(forName: "MeScreenTests")
        XCTAssertEqual(TTSVoice.current(d), .us)
        d.set("UK", forKey: TTSVoice.storageKey)
        XCTAssertEqual(TTSVoice.current(d), .uk)
        XCTAssertEqual(TTSVoice.resolve("en", defaults: d), "en-GB")
    }

    func testEntrySpeakLangUsesPreferredVoice() {
        let en = TranslateHistoryEntry(id: "1", sourceText: "hi", translatedText: "chào", direction: "EN→VI", savedAt: "", isSaved: true)
        let vi = TranslateHistoryEntry(id: "2", sourceText: "chào", translatedText: "hi", direction: "VI→EN", savedAt: "", isSaved: true)
        XCTAssertEqual(en.speakLang, "en")
        XCTAssertEqual(vi.speakLang, "vi-VN")
    }

    func testGoalLabels() throws {
        let labels = try load().me.goalLabels
        for g in JourneyGoal.allCases { XCTAssertEqual(g.title, labels[g.rawValue], g.rawValue) }
    }

    func testIdCard() throws {
        for c in try load().me.idCard {
            let card = MeLogic.idCard(name: c.profile?.name, email: c.email, skill: c.profile?.skill_level,
                                      journeyGoal: c.profile?.journey_goal, learningGoal: c.profile?.learning_goal)
            XCTAssertEqual(card.name, c.out.name)
            XCTAssertEqual(card.named, c.out.named)
            XCTAssertEqual(card.initial, c.out.initial)
            XCTAssertEqual(card.cefr, c.out.cefr)
            XCTAssertEqual(card.goal.rawValue, c.out.goal)
        }
    }

    func testGoalSummary() throws {
        for c in try load().me.goalSummary {
            let s = MeLogic.goalSummary(skill: c.profile?.skill_level, journeyGoal: c.profile?.journey_goal,
                                        learningGoal: c.profile?.learning_goal)
            XCTAssertEqual(s, c.out)
        }
    }
}
