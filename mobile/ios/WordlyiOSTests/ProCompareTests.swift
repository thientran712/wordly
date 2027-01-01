import XCTest
@testable import Wordly

// Bảng so sánh Free/Pro — chung số với web compareRows (design/phase2-cases.json › proCompare).
final class ProCompareTests: XCTestCase {
    private struct Root: Decodable { let proCompare: T }
    private struct T: Decodable { let rows: [Row] }
    private struct Row: Decodable { let label: String; let iosLabel: String?; let free: String; let pro: String }

    func testRowsMatchSharedTable() throws {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "phase2-cases", withExtension: "json"))
        let want = try JSONDecoder().decode(Root.self, from: Data(contentsOf: url)).proCompare.rows
            .map { ProCompare.Row(label: $0.iosLabel ?? $0.label, free: $0.free, pro: $0.pro) }
        XCTAssertEqual(ProCompare.rows, want)
    }

    func testNoWebWordingInApp() {
        for r in ProCompare.rows { XCTAssertFalse("\(r.label) \(r.free) \(r.pro)".lowercased().contains("web")) }
    }

    // Lợi ích trong paywall: dòng liên quan tới chỗ vừa chạm lên đầu (như paywallBenefits web)
    func testBenefitsPutRelatedFirst() {
        XCTAssertEqual(PaywallBenefits.ordered(for: .general).map(\.key), ["saved", "translate", "dictionary", "ads", "widget", "push"])
        XCTAssertEqual(PaywallBenefits.ordered(for: .limit(.image, 1)).first?.key, "translate")
        XCTAssertEqual(PaywallBenefits.ordered(for: .limit(.voice, 1)).first?.key, "translate")
        XCTAssertEqual(PaywallBenefits.ordered(for: .limit(.advancedTranslate, 5)).first?.key, "translate")
        XCTAssertEqual(PaywallBenefits.ordered(for: .limit(.dictionary, 5)).first?.key, "dictionary")
        XCTAssertEqual(PaywallBenefits.ordered(for: .limit(.pushSlots, 1)).first?.key, "push")
        XCTAssertEqual(PaywallBenefits.ordered(for: .theme).first?.key, "widget")
        XCTAssertEqual(PaywallBenefits.ordered(for: .customStyle).first?.key, "widget")
        XCTAssertEqual(PaywallBenefits.ordered(for: .theme).count, 6)
    }
}
