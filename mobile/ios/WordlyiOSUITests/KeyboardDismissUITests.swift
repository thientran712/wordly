import XCTest

// Bàn phím phải đóng khi chạm ra ngoài ô nhập (chạy ở chế độ xem trước, không cần đăng nhập).
final class KeyboardDismissUITests: XCTestCase {
    private func launch(tab: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", tab]
        app.launch()
        return app
    }

    func testTapOutsideClosesKeyboardOnTranslate() {
        let app = launch(tab: "translate")
        let input = app.textViews.firstMatch
        XCTAssertTrue(input.waitForExistence(timeout: 10))
        input.tap()
        input.typeText("hello")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 5), "bàn phím phải hiện khi gõ")

        // Chạm vào thanh ngôn ngữ (không phải ô nhập)
        app.staticTexts["English"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 5), "chạm ngoài ô nhập phải đóng bàn phím")
        // Nút vẫn bấm được bình thường: tab khác vẫn chuyển được
        // Phase 2 UI Cozy: "Từ vựng" thành phần Sổ từ trong tab Ôn tập
        app.buttons["tab.review"].tap()
        app.buttons["Sổ từ"].tap()
        // Chỉ khớp phần đầu: số từ đã lưu đổi theo dữ liệu mẫu PreviewMode.history; Sổ từ Cozy viết hoa nhãn nhóm → khớp không phân biệt hoa thường
        let savedHeader = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Từ đã lưu (")).firstMatch
        XCTAssertTrue(savedHeader.waitForExistence(timeout: 10))
    }

    func testTapInsideInputKeepsKeyboard() {
        let app = launch(tab: "translate")
        let input = app.textViews.firstMatch
        XCTAssertTrue(input.waitForExistence(timeout: 10))
        input.tap()
        input.typeText("hello")
        input.tap()
        XCTAssertTrue(app.keyboards.firstMatch.exists, "chạm vào chính ô nhập không được đóng bàn phím")
    }

    func testTapOutsideClosesKeyboardOnJournal() {
        let app = launch(tab: "review")
        // Phase 2 UI Cozy: Sổ tay câu hay thành Sổ từ › Câu hay (chỉ đổi đường đi)
        app.buttons["Sổ từ"].tap()
        app.buttons["Câu hay"].tap()
        let field = app.textFields.firstMatch.exists ? app.textFields.firstMatch : app.textViews.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10))
        field.tap()
        field.typeText("note")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 5))
        app.navigationBars.firstMatch.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 5))
    }
}
