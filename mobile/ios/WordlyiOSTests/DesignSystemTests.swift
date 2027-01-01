import XCTest
import SwiftUI
import UIKit
@testable import Wordly

// Font Plus Jakarta Sans được đóng gói + có đủ dấu tiếng Việt. Bảng màu cũ (kiểu Duolingo)
// đã bỏ ở UI Cozy lát F (màu Cozy có CozyTokensTests đối chiếu design/tokens.json).
final class DesignSystemTests: XCTestCase {
    func testJakartaFontsAreBundledWithVietnameseGlyphs() throws {
        let vietnamese = "Học tiếng Anh mỗi ngày — Đăng nhập, Hồ sơ, Luyện nói, ỵ ữ ặ"
        for name in WordlyFonts.postScriptNames {
            let font = try XCTUnwrap(UIFont(name: name, size: 17), "chưa đóng gói font \(name)")
            let ct = font as CTFont
            let chars = Array(vietnamese.utf16)
            var glyphs = [CGGlyph](repeating: 0, count: chars.count)
            XCTAssertTrue(CTFontGetGlyphsForCharacters(ct, chars, &glyphs, chars.count), "\(name) thiếu glyph tiếng Việt")
        }
    }
}
