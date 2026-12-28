import XCTest
@testable import Wordly

final class NetworkMonitorTests: XCTestCase {
    func testBannerCopy() {
        XCTAssertEqual(NetworkBanner.title, "Không có kết nối mạng")
    }

    /// Lỗi mạng trong lúc monitor báo mất mạng → luôn câu "không có kết nối".
    func testMessagePrefersOfflineWhenMonitorSaysOffline() {
        XCTAssertEqual(UserFacingError.message(for: URLError(.timedOut), online: false), UserFacingError.offline)
        XCTAssertEqual(UserFacingError.message(for: URLError(.timedOut), online: true), UserFacingError.timeout)
        // Lỗi server không phải do mạng → giữ nguyên
        XCTAssertEqual(UserFacingError.message(for: APIError.unauthorized, online: false), UserFacingError.sessionExpired)
    }
}
