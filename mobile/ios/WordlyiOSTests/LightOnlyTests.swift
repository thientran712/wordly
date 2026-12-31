import XCTest
import SwiftUI
@testable import Wordly

// Spec §9-D3 (chủ dự án 29/12): bỏ hẳn chế độ tối — app luôn sáng, kể cả người từng chọn "Tối"
// (khoá "wordly-theme" cũ trong máy) hay máy đặt chế độ tối.
@MainActor
final class LightOnlyTests: XCTestCase {
    func testAppIsAlwaysLight() {
        XCTAssertEqual(AppAppearance.colorScheme, .light)
    }

    func testThemeManagerIsGone() {
        // Không còn công tắc Sáng/Tối nào để bật lại giao diện tối
        XCTAssertNil(NSClassFromString("Wordly.ThemeManager"))
    }
}
