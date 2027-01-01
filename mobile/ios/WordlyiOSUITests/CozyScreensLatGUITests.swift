import XCTest

// Lát G UI Cozy: đi qua các màn vừa vẽ lại (Kho từ, Câu hay, Lịch sử, Luyện nói, cài đặt, widget,
// hồ sơ, đổi mật khẩu) — kiểm màn mở được và chụp ảnh duyệt (đính kèm xcresult, tên "g-…").
final class CozyScreensLatGUITests: XCTestCase {
    private func launch(_ tab: String, _ extra: [String] = []) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", tab] + extra
        app.launch()
        return app
    }

    private func shot(_ app: XCUIApplication, _ name: String) {
        sleep(1)
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = "g-\(name)"
        a.lifetime = .keepAlways
        add(a)
    }

    func testNotebookBankAndPhrases() {
        let app = launch("vocab")
        XCTAssertTrue(app.buttons["Kho từ"].waitForExistence(timeout: 10))
        app.buttons["Kho từ"].tap()
        XCTAssertTrue(app.buttons["vocabFilterOpen"].waitForExistence(timeout: 10))
        sleep(2)
        shot(app, "bank")
        app.buttons["vocabFilterOpen"].tap()
        XCTAssertTrue(app.buttons["vocabFilterApply"].waitForExistence(timeout: 5))
        shot(app, "bank-filter")
        app.buttons["vocabFilterApply"].tap()
        let first = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'optimise'")).firstMatch
        XCTAssertTrue(first.waitForExistence(timeout: 10))
        first.tap()
        XCTAssertTrue(app.buttons["bankWordSave"].waitForExistence(timeout: 5))
        shot(app, "bank-word")
        app.swipeDown(velocity: .fast)
        XCTAssertTrue(app.buttons["Câu hay"].waitForExistence(timeout: 5))
        app.buttons["Câu hay"].tap()
        XCTAssertTrue(app.buttons["Thêm vào Câu hay"].waitForExistence(timeout: 10))
        shot(app, "phrases")
    }

    func testHistorySheet() {
        let app = launch("translate")
        let seeAll = app.buttons["historySeeAll"]
        XCTAssertTrue(seeAll.waitForExistence(timeout: 10))
        seeAll.tap()
        XCTAssertTrue(app.scrollViews["historySheet"].waitForExistence(timeout: 10))
        shot(app, "history")
    }

    func testSpeakSpinnerAndTimer() {
        let app = launch("profile", ["-WordlyUIPreviewScreen", "spinner"])
        let spin = app.buttons["Quay"]
        XCTAssertTrue(spin.waitForExistence(timeout: 10))
        shot(app, "speak")
        spin.tap()
        let timer = app.buttons["Hẹn giờ"]
        XCTAssertTrue(timer.waitForExistence(timeout: 5))
        sleep(3)
        shot(app, "speak-landed")
        if timer.isEnabled {
            timer.tap()
            XCTAssertTrue(app.buttons["Bắt đầu"].waitForExistence(timeout: 5))
            shot(app, "speak-timer")
        }
    }

    func testSettingsScreens() {
        for (screen, name) in [("push", "push"), ("widget", "widget-lock"), ("homestyle", "homestyle"), ("widgetbg", "widget-bg")] {
            let app = launch("profile", ["-WordlyUIPreviewScreen", screen])
            sleep(3)
            shot(app, name)
            if screen == "widget" {
                app.buttons["Màn hình chính"].tap()
                shot(app, "widget-home")
            }
            app.terminate()
        }
    }

    func testProfileSubScreens() {
        let app = launch("profile")
        XCTAssertTrue(app.buttons["entryWordSource"].waitForExistence(timeout: 10))
        app.buttons["entryWordSource"].tap()
        XCTAssertTrue(app.switches["sourceSaved"].waitForExistence(timeout: 5))
        shot(app, "word-source")
        app.buttons["pinnedEntry"].tap()
        sleep(1)
        shot(app, "pinned")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.navigationBars.buttons.element(boundBy: 0).tap()

        let header = app.buttons.containing(NSPredicate(format: "label CONTAINS 'Thiên'")).firstMatch
        if header.waitForExistence(timeout: 5) {
            header.tap()
            if app.navigationBars["Hồ sơ học tập"].waitForExistence(timeout: 5) {
                shot(app, "edit-profile")
                app.navigationBars.buttons.element(boundBy: 0).tap()
            }
        }
        let change = app.buttons["Đổi mật khẩu"]
        for _ in 0..<6 where !(change.exists && change.isHittable) { app.swipeUp() }
        if change.exists {
            change.tap()
            XCTAssertTrue(app.buttons["Lưu mật khẩu"].waitForExistence(timeout: 5))
            shot(app, "change-password")
        }
    }
}
