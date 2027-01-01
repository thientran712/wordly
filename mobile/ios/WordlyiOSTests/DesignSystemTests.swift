import XCTest
import SwiftUI
import UIKit
@testable import Wordly

// Lát G UI Cozy: bỏ hẳn Plus Jakarta Sans (app + widget chỉ còn Baloo 2 / Nunito).
// Màu Cozy có CozyTokensTests đối chiếu design/tokens.json; font Cozy có CozyFontTests.
final class DesignSystemTests: XCTestCase {
    func testPlusJakartaNoLongerBundled() {
        for name in ["PlusJakartaSans-Regular", "PlusJakartaSans-Medium", "PlusJakartaSans-SemiBold",
                     "PlusJakartaSans-Bold", "PlusJakartaSans-ExtraBold"] {
            XCTAssertNil(UIFont(name: name, size: 17), "\(name) vẫn còn đóng gói")
        }
    }

    /// Widget dùng chung DesignSystem.swift: độ đậm hệ thống → file Nunito có sẵn (700/800/900).
    func testNunitoFaceForSystemWeight() {
        XCTAssertEqual(NunitoFace.name(for: .light), "Nunito-Bold")
        XCTAssertEqual(NunitoFace.name(for: .regular), "Nunito-Bold")
        XCTAssertEqual(NunitoFace.name(for: .medium), "Nunito-Bold")
        XCTAssertEqual(NunitoFace.name(for: .semibold), "Nunito-ExtraBold")
        XCTAssertEqual(NunitoFace.name(for: .bold), "Nunito-ExtraBold")
        XCTAssertEqual(NunitoFace.name(for: .heavy), "Nunito-Black")
        XCTAssertEqual(NunitoFace.name(for: .black), "Nunito-Black")
        for weight: Font.Weight in [.regular, .bold, .heavy] {
            XCTAssertNotNil(UIFont(name: NunitoFace.name(for: weight), size: 14))
        }
    }

    /// Ba mức chữ người dùng chọn cho widget vẫn khác nhau sau khi đổi sang Nunito.
    func testWidgetTextWeightMapsToDistinctNunito() {
        XCTAssertEqual(WidgetSettings.TextWeight.light.nunitoName, "Nunito-Bold")
        XCTAssertEqual(WidgetSettings.TextWeight.regular.nunitoName, "Nunito-ExtraBold")
        XCTAssertEqual(WidgetSettings.TextWeight.bold.nunitoName, "Nunito-Black")
    }
}
