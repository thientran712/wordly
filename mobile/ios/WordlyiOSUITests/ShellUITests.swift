import XCTest

// Vỏ 5 tab UI Cozy (spec §4.0, plan Phase 2 lát A): đủ 5 tab có nhãn VoiceOver, bấm là chuyển,
// tab Hành trình có lối vào Luyện nói tự do. Máy đặt chế độ tối thì app vẫn sáng (spec §9-D3).
final class ShellUITests: XCTestCase {
    private func launch(dark: Bool = false) -> XCUIApplication {
        let app = XCUIApplication()
        XCUIDevice.shared.appearance = dark ? .dark : .light
        app.launchArguments = ["-WordlyUIPreview", "translate"]
        app.launch()
        return app
    }

    override func tearDown() {
        XCUIDevice.shared.appearance = .light
        super.tearDown()
    }

    private func shot(_ app: XCUIApplication, _ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    func testFiveTabsWithLabelsAndSwitching() {
        let app = launch()
        XCTAssertTrue(app.descendants(matching: .any)["cozyTabBar"].waitForExistence(timeout: 10))
        let tabs = ["translate": "Dịch", "journey": "Hành trình", "review": "Ôn tập", "arena": "Thi đấu", "profile": "Tôi"]
        for (key, label) in tabs {
            let b = app.buttons["tab.\(key)"]
            XCTAssertTrue(b.exists, key)
            XCTAssertEqual(b.label, label)
        }
        XCTAssertTrue(app.buttons["tab.translate"].isSelected)
        shot(app, "shell-translate")

        app.buttons["tab.journey"].tap()
        XCTAssertTrue(app.buttons["tab.journey"].isSelected)
        let freeSpeak = app.buttons["journeyFreeSpeak"]
        XCTAssertTrue(freeSpeak.waitForExistence(timeout: 5), "Hành trình có Luyện nói tự do")
        shot(app, "shell-journey")

        app.buttons["tab.arena"].tap()
        XCTAssertTrue(app.staticTexts["Thi đấu"].waitForExistence(timeout: 5))
        shot(app, "shell-arena")

        app.buttons["tab.review"].tap()
        XCTAssertTrue(app.buttons["Sổ từ"].waitForExistence(timeout: 5))
        shot(app, "shell-review")
    }

    func testDarkDeviceStillLight() {
        let app = launch(dark: true)
        XCTAssertTrue(app.descendants(matching: .any)["cozyTabBar"].waitForExistence(timeout: 10))
        // Mép trái màn Dịch (nền, không có chữ): phải sáng, không phải nền tối của chế độ tối
        let shotImage = app.screenshot().image
        shot(app, "shell-dark-device")
        guard let cg = shotImage.cgImage,
              let data = cg.dataProvider?.data, let ptr = CFDataGetBytePtr(data) else { return XCTFail("không đọc được ảnh") }
        let bpr = cg.bytesPerRow, bpp = cg.bitsPerPixel / 8
        let x = 6, y = cg.height / 3
        let i = y * bpr + x * bpp
        let luminance = (Int(ptr[i]) + Int(ptr[i + 1]) + Int(ptr[i + 2])) / 3
        XCTAssertGreaterThan(luminance, 180, "nền phải sáng khi máy đặt chế độ tối")
    }
}
