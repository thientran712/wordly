import XCTest
import UIKit
@testable import Wordly

// Bộ icon UI Cozy (spec 2026-12-28 §3.6): Icons.xcassets + WordlyIcon sinh từ design/icons/
// bởi web/scripts/gen-icons.mjs. Mọi case phải nạp được ảnh, đúng chế độ nhuộm.
final class IconCatalogTests: XCTestCase {
    func testEveryCaseHasAnImage() {
        XCTAssertEqual(WordlyIcon.allCases.count, 76)
        for icon in WordlyIcon.allCases {
            XCTAssertNotNil(UIImage(named: icon.rawValue), "thiếu ảnh \(icon.rawValue)")
        }
    }

    func testRenderingModeFollowsIconKind() throws {
        XCTAssertTrue(WordlyIcon.kClose.isTemplate)
        XCTAssertFalse(WordlyIcon.kSearch.isTemplate)
        for icon in WordlyIcon.allCases {
            let image = try XCTUnwrap(UIImage(named: icon.rawValue))
            XCTAssertEqual(image.renderingMode, icon.isTemplate ? .alwaysTemplate : .alwaysOriginal, icon.rawValue)
        }
    }

    func testVectorAtGridSize() throws {
        let image = try XCTUnwrap(UIImage(named: WordlyIcon.cMochi.rawValue))
        XCTAssertEqual(image.size, CGSize(width: 48, height: 48))
    }
}
