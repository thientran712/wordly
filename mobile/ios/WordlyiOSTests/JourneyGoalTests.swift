import XCTest
@testable import Wordly

// Mục tiêu Hành trình (spec §4.1, §7.1). Đọc chung bảng ca design/phase2-cases.json với
// web (journey-goal.test.mjs): suy mục tiêu, trình độ ↔ skill_level không thể lệch nhau.
final class JourneyGoalTests: XCTestCase {
    private struct Cases: Decodable {
        struct Infer: Decodable { let learningGoal: String?; let goal: String }
        struct Comfort: Decodable { let key: String; let label: String; let skill: String }
        struct FromSkill: Decodable { let skill: String?; let comfort: String? }
        struct Choice: Decodable {
            let journeyGoal: String?; let learningGoal: String?; let skill: String?
            let picked: String?; let guessed: Bool; let comfort: String?
        }
        struct Save: Decodable { let currentSkill: String?; let comfort: String?; let save: String? }
        struct Gate: Decodable {
            struct Profile: Decodable { let journey_goal: String? }
            let note: String; let profile: Profile?; let needed: Bool
            enum CodingKeys: String, CodingKey { case note = "$comment", profile, needed }
        }
        let journeyGoals: [String]
        let inferJourneyGoal: [Infer]
        let comfortLevels: [Comfort]
        let comfortFromSkill: [FromSkill]
        let goalChoice: [Choice]
        let skillToSave: [Save]
        let goalGate: [Gate]
    }

    private func cases() throws -> Cases {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "phase2-cases", withExtension: "json"),
                                "bundle test thiếu design/phase2-cases.json (project.yml)")
        return try JSONDecoder().decode(Cases.self, from: Data(contentsOf: url))
    }

    func testGoalsAndLevelsMatchSharedTable() throws {
        let c = try cases()
        XCTAssertEqual(JourneyGoal.allCases.map(\.rawValue), c.journeyGoals)
        XCTAssertEqual(ComfortLevel.allCases.map(\.rawValue), c.comfortLevels.map(\.key))
        XCTAssertEqual(ComfortLevel.allCases.map(\.label), c.comfortLevels.map(\.label))
        XCTAssertEqual(ComfortLevel.allCases.map(\.skill), c.comfortLevels.map(\.skill))
    }

    func testInferFromLearningGoal() throws {
        for c in try cases().inferJourneyGoal {
            XCTAssertEqual(JourneyGoal.infer(learningGoal: c.learningGoal).rawValue, c.goal, c.learningGoal ?? "nil")
        }
    }

    func testComfortFromSkill() throws {
        for c in try cases().comfortFromSkill {
            XCTAssertEqual(ComfortLevel(skill: c.skill)?.rawValue, c.comfort, c.skill ?? "nil")
        }
    }

    func testGoalChoice() throws {
        for c in try cases().goalChoice {
            let r = JourneyGoal.choice(journeyGoal: c.journeyGoal, learningGoal: c.learningGoal, skill: c.skill)
            XCTAssertEqual(r.picked?.rawValue, c.picked)
            XCTAssertEqual(r.guessed, c.guessed)
            XCTAssertEqual(r.comfort?.rawValue, c.comfort)
        }
    }

    func testSkillToSaveDoesNotOverwriteSameLevel() throws {
        for c in try cases().skillToSave {
            XCTAssertEqual(ComfortLevel.skillToSave(current: c.currentSkill, chosen: c.comfort.flatMap(ComfortLevel.init(rawValue:))),
                           c.save, "\(c.currentSkill ?? "nil") \(c.comfort ?? "nil")")
        }
    }

    func testGateNeededOnlyWhenProfileLoadedWithoutGoal() {
        XCTAssertTrue(JourneyGoal.gateNeeded(profileLoaded: true, journeyGoal: nil))
        XCTAssertTrue(JourneyGoal.gateNeeded(profileLoaded: true, journeyGoal: "lạ"))
        XCTAssertFalse(JourneyGoal.gateNeeded(profileLoaded: true, journeyGoal: "work"))
        XCTAssertFalse(JourneyGoal.gateNeeded(profileLoaded: false, journeyGoal: nil), "chưa tải được hồ sơ → không chặn")
    }

    /// Lát F: cổng Chọn mục tiêu theo bảng chung với web (goalGateNeeded).
    func testGoalGateSharedTable() throws {
        for c in try cases().goalGate {
            XCTAssertEqual(JourneyGoal.gateNeeded(profileLoaded: c.profile != nil, journeyGoal: c.profile?.journey_goal),
                           c.needed, c.note)
        }
    }

    func testProfileDecodesJourneyGoalAndOldServerWithout() throws {
        let new = try JSONDecoder().decode(UserProfile.self, from: Data(#"{"id":"u","journey_goal":"travel"}"#.utf8))
        XCTAssertEqual(new.journeyGoal, "travel")
        let old = try JSONDecoder().decode(UserProfile.self, from: Data(#"{"id":"u"}"#.utf8))
        XCTAssertNil(old.journeyGoal)
    }
}
