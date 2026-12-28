import XCTest
@testable import Wordly

// VoiceOver đọc widget thành MỘT câu gọn: "Từ resilient, phiên âm …, nghĩa …",
// không đọc tên emoji trang trí.
final class WidgetAccessibilityTests: XCTestCase {
    func testWordWithMeaningAndPhonetic() {
        XCTAssertEqual(
            WidgetAccessibility.wordLabel(word: "resilient", phonetic: "/rɪˈzɪljənt/", meaning: "kiên cường", showMeaning: true),
            "Từ resilient, phiên âm /rɪˈzɪljənt/, nghĩa: kiên cường"
        )
    }

    func testHiddenMeaningTellsUserToOpenApp() {
        XCTAssertEqual(
            WidgetAccessibility.wordLabel(word: "resilient", phonetic: nil, meaning: "kiên cường", showMeaning: false),
            "Từ resilient. Mở Wordly để xem nghĩa"
        )
    }

    func testEmptyMeaningIsSkipped() {
        XCTAssertEqual(WidgetAccessibility.wordLabel(word: "run", phonetic: nil, meaning: " ", showMeaning: true), "Từ run")
    }

    func testStatusMessagesDropEmoji() {
        XCTAssertEqual(WidgetAccessibility.stripEmoji("🌙 Giờ nghỉ, tao đi ngủ đây"), "Giờ nghỉ, tao đi ngủ đây")
        XCTAssertEqual(WidgetAccessibility.stripEmoji("👋 Đăng nhập đi"), "Đăng nhập đi")
        let label = WidgetAccessibility.statusLabel(title: WidgetCopy.signedOutTitle, subtitle: WidgetCopy.signedOutSubtitle)
        XCTAssertTrue(label.hasPrefix("Wordly. Đăng nhập đi"))
        XCTAssertFalse(label.contains("👋"))
    }
}
