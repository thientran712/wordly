import XCTest

// Màn Dịch Cozy (plan Phase 2 lát B): Free còn lượt, Free hết lượt ảnh/giọng (k-lock), Pro, sheet Lịch sử.
// Ảnh chụp để chủ dự án duyệt (WORDLY_SHOT_DIR).
final class TranslateCozyUITests: XCTestCase {
    private func launch(_ extra: [String] = []) -> XCUIApplication {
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

    func testFreeWithQuotaShowsToolsGoalAndRecent() {
        let app = launch()
        let mic = app.buttons["Ghi âm để dịch"]
        XCTAssertTrue(mic.waitForExistence(timeout: 10))
        XCTAssertEqual(mic.value as? String ?? "", "", "còn lượt → không khoá")
        XCTAssertTrue(app.buttons["Dán"].exists)
        XCTAssertTrue(app.descendants(matching: .any)["dailyGoal"].exists, "thẻ mục tiêu ngày")
        XCTAssertTrue(app.buttons["historySeeAll"].waitForExistence(timeout: 5), "chip Vừa tra + Xem hết")
        shot(app, "translate-free")
    }

    func testFreeOutOfImageVoiceShowsLock() {
        let app = launch(["-WordlyImageVoiceUsed"])
        let mic = app.buttons["Ghi âm để dịch"]
        XCTAssertTrue(mic.waitForExistence(timeout: 10))
        XCTAssertEqual(mic.value as? String, "Hết lượt hôm nay, mở khoá với Pro")
        XCTAssertEqual(app.buttons["Chụp hoặc chọn ảnh để dịch"].value as? String, "Hết lượt hôm nay, mở khoá với Pro")
        shot(app, "translate-free-locked")
    }

    func testProHasNoLocks() {
        let app = launch(["-WordlyProPlan", "-WordlyImageVoiceUsed"])
        let mic = app.buttons["Ghi âm để dịch"]
        XCTAssertTrue(mic.waitForExistence(timeout: 10))
        XCTAssertEqual(mic.value as? String ?? "", "")
        shot(app, "translate-pro")
    }

    func testHistorySheetAndReopenWord() {
        let app = launch()
        let seeAll = app.buttons["historySeeAll"]
        XCTAssertTrue(seeAll.waitForExistence(timeout: 10))
        seeAll.tap()
        XCTAssertTrue(app.scrollViews["historySheet"].waitForExistence(timeout: 5))
        shot(app, "translate-history-sheet")
        let row = app.buttons.containing(NSPredicate(format: "label BEGINSWITH 'meticulous'")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 5))
        row.tap()
        XCTAssertEqual(app.textViews.firstMatch.value as? String, "meticulous")
        let lookUp = app.buttons["Tra nghĩa"]
        XCTAssertTrue(lookUp.waitForExistence(timeout: 5))
        lookUp.tap()
        XCTAssertTrue(app.descendants(matching: .any)["wordCard"].waitForExistence(timeout: 10), "thẻ từ Cozy")
        shot(app, "translate-word")
    }
}
