import XCTest
@testable import Wordly

/// Nhắc gia hạn Pro mua trên web — cùng quy tắc với web/src/lib/billing/renewal-reminder.js.
final class ProRenewalTests: XCTestCase {
    private let now = ISO8601DateFormatter().date(from: "2027-01-26T03:00:00Z")! // 10:00 giờ VN

    private func status(pro: Bool = true, source: String? = "web", expires: String?) -> BillingStatus {
        BillingStatus(pro: pro, expiresAt: expires, source: source, inGrace: false, enforced: true,
                      limits: BillingStatus.unlimited.limits)
    }

    func testSubtitleOnlyForWebProExpiringWithinThreeDays() {
        XCTAssertEqual(ProRenewal.subtitle(status(expires: "2027-01-28T03:21:37Z"), now: now), "Pro hết hạn sau 2 ngày (28/01)")
        XCTAssertEqual(ProRenewal.subtitle(status(expires: "2027-01-28T03:21:37.098Z"), now: now), "Pro hết hạn sau 2 ngày (28/01)")
        XCTAssertNil(ProRenewal.subtitle(status(source: "app_store", expires: "2027-01-28T03:21:37Z"), now: now))
        XCTAssertNil(ProRenewal.subtitle(status(pro: false, expires: "2027-01-28T03:21:37Z"), now: now))
        XCTAssertNil(ProRenewal.subtitle(status(expires: "2027-01-30T03:00:01Z"), now: now), "còn hơn 3 ngày")
        XCTAssertNil(ProRenewal.subtitle(status(expires: nil), now: now))
    }

    func testCountsVietnamCalendarDays() {
        XCTAssertEqual(ProRenewal.subtitle(status(expires: "2027-01-26T16:30:00Z"), now: now), "Pro hết hạn hôm nay (26/01)")
        XCTAssertEqual(ProRenewal.subtitle(status(expires: "2027-01-26T17:30:00Z"), now: now), "Pro hết hạn ngày mai (27/01)")
    }

    func testNeverMentionsBankTransferOrWeb() {
        let s = ProRenewal.subtitle(status(expires: "2027-01-28T03:21:37Z"), now: now) ?? ""
        XCTAssertFalse(s.lowercased().contains("web"))
        XCTAssertFalse(s.lowercased().contains("chuyển khoản"))
    }

    /// Push nhắc gia hạn từ server mang link wordly://pro → mở tab Cá nhân.
    func testProLinkFromPushIsAccepted() throws {
        let url = try XCTUnwrap(PushLogic.linkURL(from: ["link": "wordly://pro"]))
        XCTAssertTrue(ProRenewal.isProLink(url))
        XCTAssertFalse(ProRenewal.isProLink(URL(string: "wordly://word?id=1&w=x")!))
        XCTAssertNil(PushLogic.linkURL(from: ["link": "https://evil.example/pro"]))
    }

    @MainActor
    func testRouterOpensProfileForProLink() {
        let router = AppRouter()
        router.open(URL(string: "wordly://pro")!)
        XCTAssertEqual(router.selectedTab, .profile)
    }
}
