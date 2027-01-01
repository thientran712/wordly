import XCTest
@testable import Wordly

// Thẻ Pro ở Tôi + tiêu đề paywall (plan Phase 2 lát E). Bảng ca chung với web:
// design/phase2-cases.json › proCard (pro-card.test.mjs) và › paywallCopy (pro-ui.test.mjs).
final class ProCardTests: XCTestCase {
    private struct Root: Decodable { let proCard: Card; let paywallCopy: Copy }
    private struct Status: Decodable {
        let pro: Bool; let expires_at: String?; let source: String?; let in_grace: Bool?; let lapsed_at: String?
    }
    private struct Out: Decodable { let kind: String; let until: String?; let on: String?; let daysLeft: Int?; let source: String? }
    private struct Card: Decodable {
        struct Case: Decodable { let status: Status?; let out: Out }
        let now: String
        let cases: [Case]
    }
    private struct Copy: Decodable {
        struct Case: Decodable { let code: String; let limit: Int?; let title: String }
        let cases: [Case]
        let abuse: String
    }

    private func load() throws -> Root {
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "phase2-cases", withExtension: "json"))
        return try JSONDecoder().decode(Root.self, from: Data(contentsOf: url))
    }

    private func billing(_ s: Status?) -> BillingStatus? {
        guard let s else { return nil }
        return BillingStatus(pro: s.pro, expiresAt: s.expires_at, source: s.source, inGrace: s.in_grace ?? false,
                             enforced: true, limits: BillingStatus.unlimited.limits, lapsedAt: s.lapsed_at)
    }

    func testProCardStateMatchesSharedTable() throws {
        let t = try load().proCard
        let now = try XCTUnwrap(ISO8601DateFormatter().date(from: t.now))
        for c in t.cases {
            let got = ProCardState.from(billing(c.status), now: now)
            let label = String(describing: c.status)
            XCTAssertEqual(got.kind.rawValue, c.out.kind, label)
            XCTAssertEqual(got.until, c.out.until, label)
            XCTAssertEqual(got.on, c.out.on, label)
            XCTAssertEqual(got.daysLeft, c.out.daysLeft, label)
            if c.out.kind != "free" { XCTAssertEqual(got.source, c.out.source, label) }
        }
    }

    func testDecodesLapsedAt() throws {
        let json = #"{"pro":false,"expires_at":null,"source":null,"lapsed_at":"2027-01-20T03:00:00Z","enforced":true,"limits":{"saved_words":{"used":0,"limit":30},"advanced_translate":{"used":0,"limit":5},"dictionary":{"used":0,"limit":5},"push_slots":{"limit":1}}}"#
        let s = try JSONDecoder().decode(BillingStatus.self, from: Data(json.utf8))
        XCTAssertEqual(s.lapsedAt, "2027-01-20T03:00:00Z")
    }

    func testPaywallHeadlinesMatchSharedTable() throws {
        let t = try load().paywallCopy
        for c in t.cases {
            let reason: PaywallReason
            switch c.code {
            case "general": reason = .general
            case "theme": reason = .theme
            case "custom": reason = .customStyle
            default: reason = .limit(try XCTUnwrap(LimitCode(rawValue: c.code), c.code), c.limit)
            }
            XCTAssertEqual(reason.headline, c.title, c.code)
        }
        XCTAssertEqual(PaywallReason.abuseCopy, t.abuse)
    }

    // MARK: Chữ thẻ Pro trên iPhone — không nhắc web / chuyển khoản (App Store 3.1.1)

    func testCardTextPerState() {
        let free = ProCardText.of(ProCardState(kind: .free))
        XCTAssertEqual(free.line, "Dịch ảnh, giọng nói không giới hạn")
        XCTAssertEqual(free.action, .upgrade)

        let apple = ProCardText.of(ProCardState(kind: .pro, until: "05/03/2027", source: "app_store"))
        XCTAssertEqual(apple.line, "Đang dùng Pro đến 05/03/2027")
        XCTAssertEqual(apple.note, "Gói App Store")
        XCTAssertEqual(apple.action, .manage)

        let gift = ProCardText.of(ProCardState(kind: .pro, source: "gift"))
        XCTAssertEqual(gift.line, "Đang dùng Pro")
        XCTAssertEqual(gift.note, "Quà tặng từ Wordly")
        XCTAssertNil(gift.action)

        let soon = ProCardText.of(ProCardState(kind: .expiring, until: "28/01/2027", daysLeft: 2, source: "web"))
        XCTAssertEqual(soon.warn, "Pro hết hạn sau 2 ngày (28/01)")
        XCTAssertNil(soon.action, "vẫn đang Pro → paywall chỉ ở chế độ quản lý, nút gia hạn là ngõ cụt")

        let grace = ProCardText.of(ProCardState(kind: .grace, until: "02/02/2027", source: "app_store"))
        XCTAssertEqual(grace.line, "Apple chưa trừ được tiền gia hạn. Bạn vẫn dùng Pro tới 02/02")
        XCTAssertEqual(grace.action, .updatePayment)

        let expired = ProCardText.of(ProCardState(kind: .expired, on: "20/01/2027"))
        XCTAssertEqual(expired.line, "Pro đã hết hạn 20/01. Dữ liệu của bạn vẫn còn nguyên")
        XCTAssertEqual(expired.action, .renew)
    }

    func testCardTextNeverMentionsWebOrTransfer() {
        let states: [ProCardState] = [
            .init(kind: .free), .init(kind: .pro, until: "05/02/2027", source: "web"),
            .init(kind: .expiring, until: "26/01/2027", daysLeft: 0, source: "web"),
            .init(kind: .grace, until: "02/02/2027", source: "app_store"), .init(kind: .expired, on: "20/01/2027", source: "web"),
        ]
        for s in states {
            let t = ProCardText.of(s)
            let all = [t.line, t.note, t.warn, t.action?.label].compactMap { $0 }.joined(separator: " ").lowercased()
            XCTAssertFalse(all.contains("web"), all)
            XCTAssertFalse(all.contains("chuyển khoản"), all)
        }
    }
}
