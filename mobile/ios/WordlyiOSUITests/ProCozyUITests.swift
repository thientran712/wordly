import XCTest

// Pro Cozy (plan Phase 2 lát E): paywall → so sánh → mua (xem trước: mua luôn thành công) → ăn mừng;
// thẻ Pro ở Tôi theo trạng thái (-WordlyProCard). Ảnh ghi vào WORDLY_SHOT_DIR nếu có.
final class ProCozyUITests: XCTestCase {
    private func launch(_ extra: [String] = []) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-WordlyUIPreview", "profile"] + extra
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

    func testPaywallCompareAndCelebrate() {
        let app = launch()
        let cta = app.buttons["Xem gói Pro"]
        XCTAssertTrue(cta.waitForExistence(timeout: 10))
        cta.tap()

        let headline = app.staticTexts["paywall.headline"]
        XCTAssertTrue(headline.waitForExistence(timeout: 5))
        XCTAssertEqual(headline.label, "Học thoải mái, không giới hạn với Wordly Pro")
        let yearly = app.buttons["paywall.plan.yearly"]
        XCTAssertTrue(yearly.waitForExistence(timeout: 5))
        XCTAssertTrue(yearly.isSelected, "gói năm chọn sẵn")
        XCTAssertTrue(yearly.label.contains("Tiết kiệm"), yearly.label)
        sleep(1)
        shot(app, "paywall-top")

        app.buttons["paywall.plan.monthly"].tap()
        XCTAssertTrue(app.buttons["paywall.plan.monthly"].isSelected)
        yearly.tap()

        let compare = app.buttons["paywall.compareLink"]
        if !compare.isHittable { app.swipeUp() }
        sleep(1)
        shot(app, "paywall-bottom")
        compare.tap()
        XCTAssertTrue(app.staticTexts["Theme widget"].waitForExistence(timeout: 5), "bảng so sánh có dòng widget")
        XCTAssertTrue(app.staticTexts["30 từ"].exists)
        sleep(1)
        shot(app, "paywall-compare")
        app.navigationBars.buttons.element(boundBy: 0).tap()

        let go = app.buttons["paywall.continue"]
        XCTAssertTrue(go.waitForExistence(timeout: 5))
        go.tap()
        XCTAssertTrue(app.staticTexts["pro.celebrate"].waitForExistence(timeout: 5), "mua xong → màn ăn mừng")
        sleep(3)
        shot(app, "pro-celebrate")
        app.buttons["Bắt đầu học"].tap()
        XCTAssertFalse(app.staticTexts["pro.celebrate"].waitForExistence(timeout: 2))
    }

    func testProCardStates() {
        let cases: [(String, String, String?)] = [
            ("grace", "Apple chưa trừ được tiền gia hạn", "Cập nhật thanh toán"),
            ("expired", "Pro đã hết hạn 20/12", "Gia hạn Pro"),
            ("expiring", "Đang dùng Pro đến", nil),
            ("gift", "Đang dùng Pro", nil),
        ]
        for (kind, line, button) in cases {
            let app = launch(["-WordlyProCard", kind])
            let text = app.staticTexts["profile.pro.line"]
            XCTAssertTrue(text.waitForExistence(timeout: 10), kind)
            XCTAssertTrue(text.label.hasPrefix(line), "\(kind): \(text.label)")
            if let button { XCTAssertTrue(app.buttons[button].exists, "\(kind): thiếu nút \(button)") }
            XCTAssertFalse(text.label.lowercased().contains("web"), kind)
            if kind == "expiring" {
                XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Pro hết hạn'")).count > 0, "cảnh báo sắp hết")
            }
            sleep(1)
            shot(app, "me-pro-\(kind)")
            app.terminate()
        }
    }
}
