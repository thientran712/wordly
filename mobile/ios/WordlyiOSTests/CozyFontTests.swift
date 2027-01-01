import XCTest
import SwiftUI
import UIKit
@testable import Wordly

// Font UI Cozy: Baloo 2 (tiêu đề) + Nunito (thân). File tĩnh cắt từ bản biến thiên
// của google/fonts (README "Font Cozy"). Phải đăng ký được và đủ dấu tiếng Việt.
final class CozyFontTests: XCTestCase {
    func testSixPostScriptNamesRegister() {
        XCTAssertEqual(CozyFont.postScriptNames, [
            "Baloo2-SemiBold", "Baloo2-Bold", "Baloo2-ExtraBold",
            "Nunito-Bold", "Nunito-ExtraBold", "Nunito-Black",
        ])
        for name in CozyFont.postScriptNames {
            XCTAssertNotNil(UIFont(name: name, size: 17), "chưa đăng ký font \(name)")
        }
    }

    func testVietnameseGlyphs() throws {
        let text = "Kiểm Ổn Ỗ Ữ Ặ — Tra gì nè? đơn ưu ỵ"
        for name in CozyFont.postScriptNames {
            let font = try XCTUnwrap(UIFont(name: name, size: 17)) as CTFont
            let chars = Array(text.utf16)
            var glyphs = [CGGlyph](repeating: 0, count: chars.count)
            XCTAssertTrue(CTFontGetGlyphsForCharacters(font, chars, &glyphs, chars.count), "\(name) thiếu glyph")
        }
    }

    func testPostScriptNameFromToken() {
        XCTAssertEqual(CozyFont.postScriptName(font: "baloo", weight: 800), "Baloo2-ExtraBold")
        XCTAssertEqual(CozyFont.postScriptName(font: "baloo", weight: 600), "Baloo2-SemiBold")
        XCTAssertEqual(CozyFont.postScriptName(font: "nunito", weight: 900), "Nunito-Black")
        XCTAssertEqual(CozyFont.postScriptName(font: "nunito", weight: 700), "Nunito-Bold")
        // Mọi kiểu chữ trong token đều trỏ tới font đã đóng gói
        for role in CozyTextRole.allCases {
            XCTAssertTrue(CozyFont.postScriptNames.contains(
                CozyFont.postScriptName(font: role.style.font, weight: role.style.weight)), "\(role)")
        }
    }

    /// Font.cozy dùng relativeTo: cỡ chữ co giãn theo Dynamic Type.
    func testRolesFollowDynamicType() {
        XCTAssertEqual(CozyTextRole.display.relativeTo, .largeTitle)
        XCTAssertEqual(CozyTextRole.title1.relativeTo, .title)
        XCTAssertEqual(CozyTextRole.title2.relativeTo, .title3)
        XCTAssertEqual(CozyTextRole.title3.relativeTo, .headline)
        XCTAssertEqual(CozyTextRole.body.relativeTo, .subheadline)
        XCTAssertEqual(CozyTextRole.bodySoft.relativeTo, .footnote)
        XCTAssertEqual(CozyTextRole.label.relativeTo, .caption2)

        let large = UITraitCollection(preferredContentSizeCategory: .large)
        let xl = UITraitCollection(preferredContentSizeCategory: .accessibilityExtraLarge)
        XCTAssertEqual(CozyFont.uiFont(.title1, traits: large).pointSize, 28, accuracy: 0.01)
        XCTAssertGreaterThan(CozyFont.uiFont(.title1, traits: xl).pointSize, 28)
        XCTAssertEqual(CozyFont.uiFont(.title1, traits: large).fontName, "Baloo2-ExtraBold")
    }

    /// Chiều cao dòng theo token (spike a): khoảng cách thêm không âm, và tổng đúng lineHeight.
    func testLineSpacingReachesTokenLineHeight() {
        let large = UITraitCollection(preferredContentSizeCategory: .large)
        for role in CozyTextRole.allCases {
            let font = CozyFont.uiFont(role, traits: large)
            let spacing = CozyFont.lineSpacing(role, traits: large)
            XCTAssertGreaterThanOrEqual(spacing, 0, "\(role)")
            // UIFontMetrics làm tròn cỡ (nhãn 11,5 → 12), nên lineHeight co theo cùng tỉ lệ
            let target = role.style.lineHeight * font.pointSize / role.style.size
            XCTAssertEqual(font.lineHeight + spacing, max(target, font.lineHeight), accuracy: 0.01, "\(role)")
        }
    }
}
