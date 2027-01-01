import XCTest

// Lát F UI Cozy (spec §4.1): cổng Chọn mục tiêu sau đăng nhập khi `journey_goal` trống.
// Thứ tự: Điều khoản (nếu lên bản mới) → Chọn mục tiêu → SetupFlow (tài khoản mới) → Dịch.
// Xem trước: cổng chỉ bật với `-WordlyGoalGate` (hồ sơ mẫu chưa có journey_goal, learning_goal "ielts" → đoán).
final class GoalGateUITests: XCTestCase {
    private func launch(_ extra: [String]) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "translate"] + extra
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

    func testUserWithGoalGoesStraightIn() {
        let app = launch([])
        XCTAssertTrue(app.buttons["tab.translate"].waitForExistence(timeout: 10))
        XCTAssertFalse(app.descendants(matching: .any)["goalGate"].exists, "đã có mục tiêu → không hỏi lại")
    }

    func testExistingUserSeesGuessOnceThenMain() {
        let app = launch(["-WordlyGoalGate"])
        XCTAssertTrue(app.descendants(matching: .any)["goalGate"].waitForExistence(timeout: 10), "chưa có journey_goal → cổng mục tiêu")
        XCTAssertFalse(app.buttons["tab.translate"].exists, "chưa chọn thì chưa vào app")
        XCTAssertTrue(app.staticTexts["Mình đoán bạn học để đi học, thi cử, đúng không?"].exists, "đoán từ learning_goal")
        XCTAssertTrue(app.buttons["goal.study"].isSelected, "chọn sẵn giá trị đoán")
        XCTAssertFalse(app.buttons["Bỏ qua"].exists, "không có đường bỏ qua")
        shot(app, "goal-gate-guess")
        app.buttons["goalGate.start"].tap()
        XCTAssertTrue(app.buttons["tab.translate"].waitForExistence(timeout: 5), "chọn xong vào Dịch")
        XCTAssertFalse(app.descendants(matching: .any)["goalGate"].exists)
    }

    func testTermsComeBeforeGoal() {
        let app = launch(["-WordlyTermsOutdated", "-WordlyGoalGate"])
        let accept = app.buttons["termsAccept"]
        XCTAssertTrue(accept.waitForExistence(timeout: 10), "Điều khoản trước")
        XCTAssertFalse(app.descendants(matching: .any)["goalGate"].exists)
        accept.tap()
        XCTAssertTrue(app.descendants(matching: .any)["goalGate"].waitForExistence(timeout: 5), "rồi tới mục tiêu")
    }

    func testNewAccountPicksGoalBeforeSetup() {
        let app = launch(["-WordlyOnboarding", "-WordlyNoSavedWords", "-WordlyWidgetInstalled", "-WordlyGoalGate", "-WordlyNewAccount"])
        XCTAssertTrue(app.descendants(matching: .any)["goalGate"].waitForExistence(timeout: 10), "tài khoản mới → chọn mục tiêu trước")
        XCTAssertFalse(app.otherElements["setupFlow"].exists, "SetupFlow chờ sau mục tiêu")
        XCTAssertTrue(app.staticTexts["Bạn học tiếng Anh để…?"].exists, "người mới: không có câu đoán")
        XCTAssertFalse(app.buttons["goalGate.start"].isEnabled, "chưa chọn thì chưa bắt đầu được")
        app.buttons["goal.travel"].tap()
        shot(app, "goal-gate-new")
        app.buttons["goalGate.start"].tap()
        XCTAssertTrue(app.otherElements["setupFlow"].waitForExistence(timeout: 10), "rồi tới thiết lập 3 bước")
    }
}
