import XCTest

// Tôi Cozy (plan Phase 2 lát D). Xem trước: hồ sơ "Thiên", B1, learning_goal ielts, chưa chọn journey_goal
// → mục tiêu suy ra "Đi học, thi cử". Ảnh ghi vào WORDLY_SHOT_DIR nếu có (TEST_RUNNER_WORDLY_SHOT_DIR).
final class MeCozyUITests: XCTestCase {
    private func launch() -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "profile"]
        app.launch()
        return app
    }

    private func shot(_ app: XCUIApplication, _ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
        if let dir = ProcessInfo.processInfo.environment["WORDLY_SHOT_DIR"] {
            try? app.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir).appendingPathComponent("\(name).png"))
        }
    }

    func testIdCardAndGroups() {
        let app = launch()
        XCTAssertTrue(app.staticTexts["Thiên"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.staticTexts["Đi học, thi cử"].exists, "danh thiếp: mục tiêu suy từ ielts")
        XCTAssertTrue(app.staticTexts["B1"].exists, "danh thiếp: CEFR")
        let goal = app.buttons["entryGoal"]
        XCTAssertTrue(goal.exists)
        XCTAssertTrue(goal.label.contains("Đi học, thi cử · Nói được chút"), goal.label)
        for id in ["entryPush", "entryWordSource", "entryWidget", "entryExportData"] {
            XCTAssertTrue(app.buttons[id].exists, id)
        }
        sleep(1)
        shot(app, "me-top")
        app.swipeUp()
        sleep(1)
        shot(app, "me-bottom")
        XCTAssertTrue(app.buttons["Xoá tài khoản"].exists)
    }

    func testGoalPickerSavesGoalAndLevel() {
        let app = launch()
        let goal = app.buttons["entryGoal"]
        XCTAssertTrue(goal.waitForExistence(timeout: 10))
        goal.tap()
        XCTAssertTrue(app.staticTexts["Mình đoán bạn học để đi học, thi cử, đúng không?"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["goal.study"].isSelected, "chọn sẵn mục tiêu đoán được")
        sleep(1)
        shot(app, "me-goal")
        app.buttons["goal.work"].tap()
        app.buttons["Khá tự tin"].tap()
        app.buttons["Lưu mục tiêu"].tap()
        let updated = app.buttons.matching(NSPredicate(format: "identifier == 'entryGoal' AND label CONTAINS 'Phỏng vấn & đi làm · Khá tự tin'")).firstMatch
        XCTAssertTrue(updated.waitForExistence(timeout: 5), "lưu xong: dòng Mục tiêu đổi theo")
        XCTAssertTrue(app.staticTexts["B2"].exists, "Khá tự tin → skill_level B2 trên danh thiếp")
    }

    func testVoicePreferenceToggles() {
        let app = launch()
        let uk = app.buttons["voice.UK"]
        let us = app.buttons["voice.US"]
        XCTAssertTrue(uk.waitForExistence(timeout: 10))
        uk.tap()
        XCTAssertTrue(uk.isSelected)
        XCTAssertFalse(us.isSelected)
        shot(app, "me-voice-uk")
        us.tap()   // trả về mặc định cho các test khác
        XCTAssertTrue(us.isSelected)
    }
}
