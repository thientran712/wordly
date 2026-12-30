import XCTest
import SwiftUI
import UIKit
@testable import Wordly

// UI Cozy Journey (spec 2026-12-28 §3): Tokens.generated.swift sinh từ design/tokens.json.
// Test đọc chính file JSON (đính kèm bundle test) để bắt trường hợp quên chạy gen-tokens.
final class CozyTokensTests: XCTestCase {
    private struct TokenFile: Decodable {
        let color: [String: String]
        let radius: [String: Double]
    }

    private func tokens() throws -> TokenFile {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "tokens", withExtension: "json"),
                                "bundle test thiếu design/tokens.json (project.yml)")
        return try JSONDecoder().decode(TokenFile.self, from: Data(contentsOf: url))
    }

    private func hex(_ color: Color) -> String {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        UIColor(color).getRed(&r, green: &g, blue: &b, alpha: &a)
        return String(format: "#%02X%02X%02X", Int(round(r * 255)), Int(round(g * 255)), Int(round(b * 255)))
    }

    func testEveryColorMatchesTokensJson() throws {
        let json = try tokens().color
        XCTAssertEqual(Set(Cozy.ColorHex.all.keys), Set(json.keys))
        XCTAssertEqual(Set(Cozy.Color.all.keys), Set(json.keys))
        for (name, value) in json {
            XCTAssertEqual(Cozy.ColorHex.all[name], value, name)
            XCTAssertEqual(hex(try XCTUnwrap(Cozy.Color.all[name])), value, "màu \(name) sai RGB")
        }
    }

    func testKeyColorsSpotCheck() {
        XCTAssertEqual(hex(Cozy.Color.bg), "#F7FAEE")
        XCTAssertEqual(hex(Cozy.Color.ink), "#4A3A35")
        XCTAssertEqual(hex(Cozy.Color.inkSoft), "#7F6E67")
        XCTAssertEqual(hex(Cozy.Color.leaf600), "#4E9E32")
    }

    func testRadiusMatchesTokensJson() throws {
        let r = try tokens().radius
        XCTAssertEqual(Double(Cozy.Radius.sm), r["sm"])
        XCTAssertEqual(Double(Cozy.Radius.lg), r["lg"])
        XCTAssertEqual(Double(Cozy.Radius.pill), r["pill"])
    }
}
