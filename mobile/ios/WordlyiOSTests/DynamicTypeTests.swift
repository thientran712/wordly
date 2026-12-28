import XCTest
import SwiftUI
@testable import Wordly

// Font phải co giãn theo cỡ chữ hệ thống (Dynamic Type) — cỡ thiết kế ứng với
// cỡ mặc định "Large", nên chọn kiểu chữ gần nhất để tỉ lệ phóng hợp lý.
final class DynamicTypeTests: XCTestCase {
    func testTextStyleForDesignSize() {
        XCTAssertEqual(WordlyFonts.textStyle(for: 10), .caption2)
        XCTAssertEqual(WordlyFonts.textStyle(for: 11), .caption2)
        XCTAssertEqual(WordlyFonts.textStyle(for: 12), .caption)
        XCTAssertEqual(WordlyFonts.textStyle(for: 13), .footnote)
        XCTAssertEqual(WordlyFonts.textStyle(for: 15), .subheadline)
        XCTAssertEqual(WordlyFonts.textStyle(for: 16), .callout)
        XCTAssertEqual(WordlyFonts.textStyle(for: 17), .body)
        XCTAssertEqual(WordlyFonts.textStyle(for: 20), .title3)
        XCTAssertEqual(WordlyFonts.textStyle(for: 22), .title2)
        XCTAssertEqual(WordlyFonts.textStyle(for: 28), .title)
        XCTAssertEqual(WordlyFonts.textStyle(for: 40), .largeTitle)
    }

    /// Cỡ mặc định (Large) giữ đúng cỡ thiết kế — giao diện không đổi với đa số người dùng.
    func testDefaultSizeUnchanged() {
        let large = UITraitCollection(preferredContentSizeCategory: .large)
        XCTAssertEqual(WordlyFonts.scaled(15, traits: large), 15, accuracy: 0.01)
        let xxxl = UITraitCollection(preferredContentSizeCategory: .accessibilityExtraLarge)
        XCTAssertGreaterThan(WordlyFonts.scaled(15, traits: xxxl), 15)
    }

    /// Giới hạn trên toàn app để bố cục không vỡ ở cỡ chữ trợ năng lớn nhất.
    func testAppWideCap() {
        XCTAssertEqual(WordlyFonts.maxDynamicType, .accessibility2)
    }
}
