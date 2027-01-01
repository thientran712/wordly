import XCTest

// Từ vựng > Đã lưu: bấm 1 câu (không phải từ đơn) → popup thấp vừa nội dung,
// chữ căn trái; bấm 1 từ → popup từ điển.
final class SavedWordSheetUITests: XCTestCase {
    func testSentenceAndWordSheets() {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "vocab"]
        app.launch()

        // Phase 2 UI Cozy: thẻ widget đầu Sổ từ cũng có câu này → nhắm hàng trong danh sách (nhãn có "Độ nhớ")
        let sentence = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Practice makes perfect' AND label CONTAINS 'Độ nhớ'")).firstMatch
        let scroll = app.scrollViews.firstMatch
        XCTAssertTrue(scroll.waitForExistence(timeout: 10))
        for _ in 0..<3 where !sentence.isHittable { scroll.swipeUp() }
        XCTAssertTrue(sentence.waitForExistence(timeout: 5))
        sentence.tap()
        // Sổ từ Cozy viết hoa nhãn nhỏ ("NGHĨA") → khớp không phân biệt hoa thường
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label ==[c] %@", "Nghĩa")).firstMatch.waitForExistence(timeout: 5))
        sleep(1)
        add(shot(app, "sentence-sheet"))
        app.swipeDown(velocity: .fast)
        sleep(1)

        let word = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'resilient' AND label CONTAINS 'Độ nhớ'")).firstMatch
        for _ in 0..<3 where !word.isHittable { scroll.swipeDown() }
        word.tap()
        sleep(2)
        add(shot(app, "word-sheet"))
    }

    private func shot(_ app: XCUIApplication, _ name: String) -> XCTAttachment {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        return a
    }
}
