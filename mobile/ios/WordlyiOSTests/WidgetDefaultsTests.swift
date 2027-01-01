import XCTest
@testable import Wordly

/// Nền mặc định widget màn hình chính cho người CHƯA TỪNG chọn theme = theme "Cozy" theo token
/// UI Cozy (spec §6.3, §9-D9, thay "Bàn sáng mai" của 11/11/2026). Người đã có cài đặt thì giữ.
/// Theme mặc định phải dùng được ở gói free (luật cũ giữ nguyên).
final class WidgetDefaultsTests: XCTestCase {
    func testDefaultHomeThemeIsFreeCozy() {
        let theme = WidgetDefaults.homeTheme
        XCTAssertEqual(theme.id, "cozy")
        XCTAssertEqual(theme.name, "Cozy")
        XCTAssertNil(theme.photo, "theme màu theo token, không cần cắt ảnh")
        XCTAssertTrue(ThemeAccess.isFree(theme), "gói free dùng được — không bị khoá Pro")
    }

    func testCozyThemeUsesDesignTokens() {
        let theme = WidgetDefaults.homeTheme
        XCTAssertEqual(theme.group, .color)
        XCTAssertEqual(theme.bg1, Cozy.ColorHex.bg)
        XCTAssertEqual(theme.bg2, Cozy.ColorHex.card)
        XCTAssertEqual(theme.word, Cozy.ColorHex.ink)
        XCTAssertEqual(theme.meaning, Cozy.ColorHex.inkSoft)
    }

    func testSeedOnlyWhenNoSavedWidgetSettings() {
        XCTAssertTrue(WidgetDefaults.needsSeed(hasStoredSettings: false), "máy mới / chưa từng chỉnh widget")
        XCTAssertFalse(WidgetDefaults.needsSeed(hasStoredSettings: true), "đã có cài đặt — giữ lựa chọn của người dùng")
    }

    func testSeededStyleIsCozyWithoutPhoto() {
        var style = WidgetSettings.HomeStyle()
        style.apply(WidgetDefaults.homeTheme)
        XCTAssertNil(style.themePhotoId)
        XCTAssertFalse(style.hasBackgroundImage)
        XCTAssertTrue(style.matches(WidgetDefaults.homeTheme))
    }

    /// Người đã chọn "wordly" (hoặc cài đặt cũ không có khoá) không bị đổi sang Cozy.
    func testUserWhoPickedWordlyKeepsIt() throws {
        let wordly = try XCTUnwrap(WidgetTheme.all.first { $0.id == "wordly" })
        var style = WidgetSettings.HomeStyle()
        style.apply(wordly)
        let stored = try JSONDecoder().decode(WidgetSettings.HomeStyle.self, from: JSONEncoder().encode(style))
        XCTAssertTrue(stored.matches(wordly))
        XCTAssertFalse(stored.matches(WidgetDefaults.homeTheme))
        XCTAssertFalse(WidgetDefaults.needsSeed(hasStoredSettings: true))
    }
}
