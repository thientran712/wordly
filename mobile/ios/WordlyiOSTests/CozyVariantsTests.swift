import XCTest
import SwiftUI
@testable import Wordly

// Logic biến thể component Cozy (spec 2026-12-28 §3.5). Đọc chung bảng ca
// design/variant-cases.json với test web (cozy-variants.test.mjs): hai nền tảng
// không thể lệch luật vạch nhớ, màu CEFR, màu/cỡ nút.
final class CozyVariantsTests: XCTestCase {
    private struct Cases: Decodable {
        struct Memory: Decodable { let count: Double?; let state: String?; let bars: Int }
        struct Cefr: Decodable { let level: String?; let tone: String; let bg: String; let label: String?; let name: String? }
        struct Progress: Decodable { let value: Double; let max: Double; let pct: Double }
        struct Tone: Decodable { let bg: String?; let fg: String; let shadow: String? }
        struct Size: Decodable { let minHeight: Double; let fontSize: Double; let iconSize: Double }
        let memoryBars: [Memory]
        let cefrTone: [Cefr]
        let progressWidth: [Progress]
        let buttonTones: [String: Tone]
        let buttonSizes: [String: Size]
    }

    private func cases() throws -> Cases {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "variant-cases", withExtension: "json"),
                                "bundle test thiếu design/variant-cases.json (project.yml)")
        return try JSONDecoder().decode(Cases.self, from: Data(contentsOf: url))
    }

    func testMemoryBarsSharedCases() throws {
        for c in try cases().memoryBars {
            XCTAssertEqual(CozyVariants.memoryBars(c.count, state: c.state), c.bars, "\(String(describing: c.count)) \(c.state ?? "nil")")
        }
        XCTAssertEqual(CozyVariants.memoryMax, 5)
    }

    func testCefrToneSharedCases() throws {
        for c in try cases().cefrTone {
            let t = CozyVariants.cefrTone(c.level)
            XCTAssertEqual(t.tone, c.tone, c.level ?? "nil")
            XCTAssertEqual(t.bgKey, c.bg, c.level ?? "nil")
            XCTAssertEqual(t.label, c.label, c.level ?? "nil")
            XCTAssertEqual(t.name, c.name, c.level ?? "nil")
            XCTAssertEqual(t.fgKey, "ink")
            XCTAssertNotNil(Cozy.Color.all[t.bgKey], "màu nền \(t.bgKey) không có trong token")
        }
    }

    func testProgressSharedCases() throws {
        for c in try cases().progressWidth {
            XCTAssertEqual(CozyVariants.progressPercent(c.value, max: c.max), c.pct, accuracy: 0.001, "\(c.value)/\(c.max)")
        }
        XCTAssertEqual(CozyVariants.progressPercent(.nan, max: 5), 0)
    }

    func testButtonTonesAndSizesSharedCases() throws {
        let all = try cases()
        XCTAssertEqual(Set(CozyButtonTone.allCases.map(\.rawValue)), Set(all.buttonTones.keys))
        for tone in CozyButtonTone.allCases {
            let t = try XCTUnwrap(all.buttonTones[tone.rawValue])
            XCTAssertEqual(tone.bgKey, t.bg, tone.rawValue)
            XCTAssertEqual(tone.fgKey, t.fg, tone.rawValue)
            XCTAssertEqual(tone.shadowKey, t.shadow, tone.rawValue)
        }
        XCTAssertEqual(Set(CozyButtonSize.allCases.map(\.rawValue)), Set(all.buttonSizes.keys))
        for size in CozyButtonSize.allCases {
            let s = try XCTUnwrap(all.buttonSizes[size.rawValue])
            XCTAssertEqual(Double(size.minHeight), s.minHeight)
            XCTAssertEqual(Double(size.fontSize), s.fontSize)
            XCTAssertEqual(Double(size.iconSize), s.iconSize)
        }
    }

    /// Nút chỉ có icon: vùng chạm tối thiểu 44 dù icon nhỏ.
    func testIconButtonTouchTarget() {
        XCTAssertEqual(CozyIconButton.minTouch, 44)
        XCTAssertEqual(CozyIconButton.touchSize(for: 20), 44)
        XCTAssertEqual(CozyIconButton.touchSize(for: 56), 56)
    }

    /// Bật Giảm chuyển động → không hoạt ảnh (nhún, toast trượt, nhấn lún).
    func testReduceMotionDisablesAnimation() {
        XCTAssertNil(CozyMotion.animation(.easeOut, reduceMotion: true))
        XCTAssertNotNil(CozyMotion.animation(.easeOut, reduceMotion: false))
        XCTAssertEqual(CozyMotion.pressOffset(pressed: true, reduceMotion: false), Cozy.Shadow.buttonY)
        XCTAssertEqual(CozyMotion.pressOffset(pressed: true, reduceMotion: true), 0)
        XCTAssertEqual(CozyMotion.pressOffset(pressed: false, reduceMotion: false), 0)
    }
}
