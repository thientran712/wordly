import XCTest

// Lát F UI Cozy: các màn vẽ lại (đăng nhập, đăng ký, quên mật khẩu, nhập mã, Điều khoản, bắt cập nhật,
// giới thiệu, thiết lập, gợi ý widget, mời bật nhắc ôn) vẫn mở được và giữ nút/mã cũ.
// Ảnh ghi vào WORDLY_SHOT_DIR nếu có (TEST_RUNNER_WORDLY_SHOT_DIR).
final class AuthCozyUITests: XCTestCase {
    private func launch(_ args: [String]) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = args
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

    func testLoginSignupForgot() {
        let app = launch(["-WordlyUIPreview", "translate", "-WordlyUIPreviewScreen", "login"])
        XCTAssertTrue(app.buttons["Tạo tài khoản mới"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.buttons["Tiếp tục với Google"].exists)
        shot(app, "f-login")
        app.buttons["Tạo tài khoản mới"].tap()
        XCTAssertTrue(app.buttons["signupSubmit"].waitForExistence(timeout: 5))
        shot(app, "f-signup")
        app.swipeDown(velocity: .fast)
        let forgot = app.buttons["Quên mật khẩu?"]
        XCTAssertTrue(forgot.waitForExistence(timeout: 5))
        forgot.tap()
        XCTAssertTrue(app.staticTexts["Quên mật khẩu"].waitForExistence(timeout: 5))
        shot(app, "f-forgot")
    }

    func testSignupCodeScreen() {
        let app = launch(["-wordly.pendingSignupEmail", "pending-demo@yopmail.com"])
        let banner = app.buttons.containing(NSPredicate(format: "label CONTAINS 'Chưa xác nhận email'")).firstMatch
        XCTAssertTrue(banner.waitForExistence(timeout: 15))
        banner.tap()
        XCTAssertTrue(app.staticTexts["Xác nhận email"].waitForExistence(timeout: 5))
        shot(app, "f-code")
    }

    func testTermsAndForceUpdate() {
        var app = launch(["-WordlyUIPreview", "translate", "-WordlyTermsOutdated"])
        XCTAssertTrue(app.buttons["termsAccept"].waitForExistence(timeout: 10))
        shot(app, "f-terms")
        app.terminate()
        app = launch(["-WordlyUIPreview", "translate", "-WordlyUIPreviewScreen", "forceupdate"])
        XCTAssertTrue(app.links["forceUpdate.open"].waitForExistence(timeout: 10) || app.buttons["forceUpdate.open"].exists)
        shot(app, "f-forceupdate")
    }

    func testIntroAndSetup() {
        var app = launch(["-WordlyUIPreview", "translate", "-WordlyOnboarding", "-WordlyFreshInstall"])
        XCTAssertTrue(app.otherElements["onboardingFlow"].waitForExistence(timeout: 10))
        shot(app, "f-intro-1")
        app.buttons["onboardingNext"].tap()
        XCTAssertTrue(app.otherElements["onboardingPage2"].waitForExistence(timeout: 3))
        shot(app, "f-intro-2")
        app.terminate()
        app = launch(["-WordlyUIPreview", "translate", "-WordlyOnboarding", "-WordlyNoSavedWords", "-WordlyWidgetInstalled"])
        XCTAssertTrue(app.otherElements["setupFlow"].waitForExistence(timeout: 10))
        shot(app, "f-setup-1")
    }

    func testWidgetNudgeAndPushOffer() {
        var app = launch(["-WordlyUIPreview", "translate", "-WordlyUIPreviewScreen", "nudge"])
        XCTAssertTrue(app.buttons["Xem cách thêm"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.buttons["Để sau"].exists)
        shot(app, "f-widget-nudge")
        app.terminate()
        app = launch(["-WordlyUIPreview", "translate", "-WordlyUIPreviewScreen", "pushoffer"])
        XCTAssertTrue(app.buttons["Bật"].waitForExistence(timeout: 10))
        XCTAssertTrue(app.buttons["Để sau"].exists)
        shot(app, "f-push-offer")
    }
}
