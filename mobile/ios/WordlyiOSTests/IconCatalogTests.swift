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

    /// SwiftUI vẽ thẳng PDF vector lên màn hình bị lem nét trắng (k-undo, k-wave; 30/12/2026),
    /// còn UIKit vẽ đúng. CozyIcon nên dùng ảnh UIKit vẽ sẵn đúng cỡ × độ phân giải màn hình.
    func testBitmapRenderedAtExactSizeAndScale() throws {
        let img = try XCTUnwrap(CozyIconBitmap.image(.kUndo, points: 40, scale: 3))
        XCTAssertEqual(img.size, CGSize(width: 40, height: 40))
        XCTAssertEqual(img.scale, 3)
        XCTAssertEqual(img.renderingMode, .alwaysOriginal)
        let line = try XCTUnwrap(CozyIconBitmap.image(.kClose, points: 22, scale: 2))
        XCTAssertEqual(line.renderingMode, .alwaysTemplate, "icon nét phải nhuộm được theo foregroundStyle")
        XCTAssertEqual(line.size, CGSize(width: 22, height: 22))
    }

    func testBitmapIsCachedPerSize() throws {
        let a = try XCTUnwrap(CozyIconBitmap.image(.kWave, points: 40, scale: 3))
        let b = try XCTUnwrap(CozyIconBitmap.image(.kWave, points: 40, scale: 3))
        XCTAssertTrue(a === b)
        let c = try XCTUnwrap(CozyIconBitmap.image(.kWave, points: 56, scale: 3))
        XCTAssertFalse(a === c)
    }
}
