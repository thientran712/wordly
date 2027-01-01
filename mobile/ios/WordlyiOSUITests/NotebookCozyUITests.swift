import XCTest

// Ôn tập + Sổ từ Cozy (plan Phase 2 lát C). Chế độ xem trước: dữ liệu mẫu PreviewMode (4 từ đã lưu,
// lịch ôn tính theo giờ chạy). Ảnh ghi vào WORDLY_SHOT_DIR nếu có (TEST_RUNNER_WORDLY_SHOT_DIR).
final class NotebookCozyUITests: XCTestCase {
    private func launch(_ tab: String, _ extra: [String] = []) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", tab] + extra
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

    func testReviewHomeMenuAndEmptyInbox() {
        let app = launch("review")
        XCTAssertTrue(app.staticTexts["Tin nhắn"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.buttons["Sổ từ"].exists)
        XCTAssertTrue(app.descendants(matching: .any)["reviewInboxEmpty"].exists, "hộp thư trống có linh vật")
        let quick = app.buttons["reviewQuickQuiz"]
        XCTAssertTrue(quick.waitForExistence(timeout: 5))
        let enabled = NSPredicate(format: "isEnabled == true")
        expectation(for: enabled, evaluatedWith: quick)
        waitForExpectations(timeout: 5)
        sleep(1)
        shot(app, "review-home")
        quick.tap()
        XCTAssertTrue(app.buttons["Bắt đầu"].waitForExistence(timeout: 5), "Ôn nhanh mở quiz")
        shot(app, "quiz-setup")
        app.buttons["Bắt đầu"].tap()
        let answer = app.buttons.containing(NSPredicate(format: "label BEGINSWITH 'văn học'")).firstMatch
        XCTAssertTrue(answer.waitForExistence(timeout: 10))
        shot(app, "quiz-playing")
        answer.tap()
        // Đúng thì tự sang câu 2 sau 0,8 giây (dải "Chuẩn!" chỉ thoáng qua, XCUITest chờ idle lâu hơn thế)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "2/")).firstMatch.waitForExistence(timeout: 5) || app.staticTexts["Chuẩn!"].exists,
                      "chấm đúng rồi sang câu tiếp")
    }

    func testNotebookGroupsChipsAndDetailActions() {
        let app = launch("vocab")
        XCTAssertTrue(app.buttons["Từ của tôi"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.staticTexts["SẮP ĐƯỢC NHẮN ĐỂ ÔN · 3"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["ĐÃ NHỚ CHẮC · 1"].exists, "meticulous: review_count 4 → nhớ chắc")
        sleep(1)
        shot(app, "notebook-mine")

        // Chip Đến hạn: ephemeral (chưa có lịch) + resilient (hôm nay)
        let due = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Đến hạn · '")).firstMatch
        XCTAssertEqual(due.label, "Đến hạn · 2")
        due.tap()
        XCTAssertTrue(app.staticTexts["SẮP ĐƯỢC NHẮN ĐỂ ÔN · 2"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.staticTexts["ĐÃ NHỚ CHẮC · 1"].exists)
        shot(app, "notebook-due")

        // Tìm không dấu: "ky luong" → meticulous (tỉ mỉ, kỹ lưỡng)
        app.buttons["Tất cả"].tap()
        let search = app.textFields["Tìm trong Sổ từ"]
        search.tap()
        search.typeText("ky luong")
        XCTAssertTrue(app.staticTexts["ĐÃ NHỚ CHẮC · 1"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.staticTexts["ephemeral"].exists)
        search.tap()
        search.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 8))

        // Chi tiết: đánh giá → lịch mới từ server
        let word = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'resilient,'")).firstMatch
        XCTAssertTrue(word.waitForExistence(timeout: 5))
        word.tap()
        let easy = app.buttons["Nhớ rồi"]
        XCTAssertTrue(easy.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["quickPin"].exists, "từ đã lưu EN→VI có nút ghim")
        easy.tap()
        XCTAssertTrue(app.staticTexts["Hẹn ôn lại sau 14 ngày"].waitForExistence(timeout: 5))
        shot(app, "notebook-detail")

        // Xoá có hoàn tác
        app.buttons["Xoá khỏi Sổ từ"].tap()
        let undo = app.buttons["Hoàn tác"]
        XCTAssertTrue(undo.waitForExistence(timeout: 5))
        shot(app, "notebook-delete-undo")
        undo.tap()
        XCTAssertTrue(word.waitForExistence(timeout: 5), "hoàn tác → từ quay lại")
    }

    func testRemindedChipAndQuizShortcut() {
        let app = launch("vocab")
        let chip = app.buttons["Đã nhắc 7 ngày"]
        XCTAssertTrue(chip.waitForExistence(timeout: 10))
        chip.tap()
        XCTAssertTrue(app.staticTexts["Hôm nay"].waitForExistence(timeout: 5))
        shot(app, "notebook-reminded")
        app.buttons["Tất cả"].tap()
        let quiz = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Ôn ' AND label ENDSWITH ' từ này'")).firstMatch
        XCTAssertTrue(quiz.waitForExistence(timeout: 5))
        quiz.tap()
        XCTAssertTrue(app.buttons["Bắt đầu"].waitForExistence(timeout: 5), "Ôn n từ này → mở thẳng quiz")
    }

    func testBankAndPhrasesSections() {
        let app = launch("vocab")
        XCTAssertTrue(app.buttons["Kho từ"].waitForExistence(timeout: 10))
        app.buttons["Kho từ"].tap()
        XCTAssertTrue(app.buttons["vocabFilterOpen"].waitForExistence(timeout: 10))
        sleep(2)
        shot(app, "notebook-bank")
        app.buttons["Câu hay"].tap()
        XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'ephemeral'")).firstMatch.waitForExistence(timeout: 10))
        shot(app, "notebook-phrases")
        app.buttons["Về Ôn tập"].tap()
        XCTAssertTrue(app.staticTexts["Tin nhắn"].waitForExistence(timeout: 5), "nút quay lại về màn Ôn tập")
    }

    func testEmptyNotebookAndDisabledQuickQuiz() {
        let app = launch("review", ["-WordlyNoSavedWords"])
        let quick = app.buttons["reviewQuickQuiz"]
        XCTAssertTrue(quick.waitForExistence(timeout: 10))
        XCTAssertTrue(app.staticTexts["Cần ít nhất 4 từ đã lưu"].waitForExistence(timeout: 5))
        XCTAssertFalse(quick.isEnabled, "chưa đủ 4 từ → Ôn nhanh tắt")
        shot(app, "review-empty")
        app.buttons["Sổ từ"].tap()
        XCTAssertTrue(app.staticTexts["Sổ từ còn trống"].waitForExistence(timeout: 5))
        shot(app, "notebook-empty")
    }
}
