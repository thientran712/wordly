import XCTest

// Màn xem thử UI Cozy (chỉ bản Debug): `-WordlyUIPreview design` mở thẳng, không cần đăng nhập.
// Kiểm thấy các phần chính và nút chỉ có icon có nhãn đọc màn hình; chụp ảnh cho chủ dự án duyệt.
final class DesignPreviewUITests: XCTestCase {
    func testDesignCatalogShowsTokensIconsComponents() {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "design"]
        app.launch()

        XCTAssertTrue(app.staticTexts["UI Cozy: xem thử"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.staticTexts["Màu"].exists)
        add(shot(app, "design-01"))

        for (i, heading) in ["Chữ", "Icon", "Nút", "Thẻ, chip, CEFR, tiến độ", "Linh vật, toast"].enumerated() {
            let el = app.staticTexts[heading]
            var tries = 0
            while !(el.exists && el.isHittable) && tries < 25 { app.swipeUp(velocity: .slow); tries += 1 }
            XCTAssertTrue(el.exists, "không thấy phần \(heading)")
            add(shot(app, "design-0\(i + 2)"))
        }

        // Nút chỉ có icon phải có nhãn (accessibilityLabel bắt buộc)
        XCTAssertTrue(app.buttons["Đóng"].firstMatch.exists)
        XCTAssertTrue(app.buttons["Hoàn tác"].firstMatch.exists)
    }

    /// Chụp lần lượt cả màn (cuộn chậm từng đoạn) để duyệt đủ 76 icon + component.
    func testCaptureFullCatalogPages() {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "design"]
        app.launch()
        XCTAssertTrue(app.staticTexts["UI Cozy: xem thử"].waitForExistence(timeout: 10))
        let end = app.staticTexts["sm 14"]
        let scroll = app.scrollViews.firstMatch
        for page in 1...20 {
            add(shot(app, String(format: "page-%02d", page)))
            if end.exists && end.isHittable { break }
            let from = scroll.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85))
            from.press(forDuration: 0.05, thenDragTo: scroll.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.15)))
            sleep(1)
        }
    }

    private func shot(_ app: XCUIApplication, _ name: String) -> XCTAttachment {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        return a
    }
}
