import XCTest

// Tab Từ vựng: "Đã nhắc" đứng đầu, liệt kê từ đã nhắc gom theo ngày, mỗi từ
// một dòng; bấm từ mở popup chi tiết.
final class RemindedTabUITests: XCTestCase {
    func testRemindedTabListsWordsByDay() {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "vocab"]
        app.launch()

        // Phase 2 UI Cozy: "Đã nhắc" thành chip "Đã nhắc 7 ngày" trong Sổ từ › Từ của tôi.
        // Thứ tự chip theo spec §4.4 ⑨ đã duyệt (Tất cả / Đến hạn / Mới lưu / Đã nhắc 7 ngày / Đã ghim),
        // thay cho "Đã nhắc đứng đầu" (13/10/2026) — chủ dự án duyệt đổi kỳ vọng này 01/01/2027.
        let tab = app.buttons["Đã nhắc 7 ngày"]
        XCTAssertTrue(tab.waitForExistence(timeout: 10))
        XCTAssertGreaterThan(tab.frame.minX, app.buttons["Tất cả"].frame.minX)
        tab.tap()

        XCTAssertTrue(app.staticTexts["Hôm nay"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["Hôm qua"].exists)
        // Băng "Tiếp theo trên widget: <từ>" đổi từ theo giờ (lịch xoay widget) — có lúc cũng là
        // "resilient", nên chỉ đếm trong danh sách, trừ phần nằm trong băng đó.
        let resilient = NSPredicate(format: "label == 'resilient'")
        let inBanner = app.buttons["savedWidgetCard"].staticTexts.matching(resilient).count
        XCTAssertEqual(app.staticTexts.matching(resilient).count - inBanner, 1, "trùng từ trong ngày gộp 1 dòng")
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = "reminded-tab"
        shot.lifetime = .keepAlways
        add(shot)
        if let dir = ProcessInfo.processInfo.environment["WORDLY_SHOT_DIR"] {
            try? app.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir).appendingPathComponent("reminded-tab.png"))
        }

        app.staticTexts["serendipity"].tap()
        XCTAssertTrue(app.staticTexts["serendipity"].waitForExistence(timeout: 5), "bấm từ mở popup chi tiết")
    }
}
