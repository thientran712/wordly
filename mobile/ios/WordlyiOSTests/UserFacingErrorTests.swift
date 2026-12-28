import XCTest
@testable import Wordly

// Lỗi hiện cho người dùng phải là tiếng Việt dễ hiểu — không "HTTP 500: {json}",
// "Lỗi parse", hay localizedDescription tiếng Anh của URLError.
final class UserFacingErrorTests: XCTestCase {
    func testServerJSONErrorFieldIsShownAsIs() {
        let e = APIError.serverError(#"HTTP 400: {"error":"Đã có khung giờ 08:30"}"#)
        XCTAssertEqual(e.errorDescription, "Đã có khung giờ 08:30")
    }

    func testServer5xxWithoutMessageIsFriendly() {
        for raw in [#"HTTP 500: {"code":"x"}"#, "HTTP 502: <html>Bad Gateway</html>", "HTTP 503: Unknown error"] {
            let msg = APIError.serverError(raw).errorDescription ?? ""
            XCTAssertEqual(msg, UserFacingError.serverDown, raw)
            XCTAssertFalse(msg.contains("HTTP"))
        }
    }

    func testRateLimitAndNotFound() {
        XCTAssertEqual(APIError.serverError("HTTP 429: {}").errorDescription, UserFacingError.tooManyRequests)
        XCTAssertEqual(APIError.serverError("HTTP 404: Not Found").errorDescription, UserFacingError.notFound)
        XCTAssertEqual(APIError.serverError("HTTP 400: bad").errorDescription, UserFacingError.generic)
    }

    func testCustomVietnameseServerErrorKept() {
        XCTAssertEqual(APIError.serverError("Không nhận được câu trả lời").errorDescription, "Không nhận được câu trả lời")
    }

    func testNetworkErrors() {
        XCTAssertEqual(APIError.networkError(URLError(.notConnectedToInternet)).errorDescription, UserFacingError.offline)
        XCTAssertEqual(APIError.networkError(URLError(.networkConnectionLost)).errorDescription, UserFacingError.offline)
        XCTAssertEqual(APIError.networkError(URLError(.dataNotAllowed)).errorDescription, UserFacingError.offline)
        XCTAssertEqual(APIError.networkError(URLError(.timedOut)).errorDescription, UserFacingError.timeout)
        XCTAssertEqual(APIError.networkError(URLError(.cannotConnectToHost)).errorDescription, UserFacingError.serverUnreachable)
        XCTAssertEqual(APIError.networkError(URLError(.badServerResponse)).errorDescription, UserFacingError.network)
    }

    func testDecodingAndSessionErrorsHaveNoTechnicalWords() {
        let ctx = DecodingError.Context(codingPath: [], debugDescription: "The data couldn’t be read")
        let msg = APIError.decodingError(DecodingError.dataCorrupted(ctx)).errorDescription ?? ""
        XCTAssertFalse(msg.lowercased().contains("parse"))
        XCTAssertFalse(msg.contains("data couldn"))
        XCTAssertEqual(APIError.unauthorized.errorDescription, UserFacingError.sessionExpired)
    }

    func testMessageForAnyError() {
        XCTAssertEqual(UserFacingError.message(for: URLError(.notConnectedToInternet)), UserFacingError.offline)
        XCTAssertEqual(UserFacingError.message(for: APIError.unauthorized), UserFacingError.sessionExpired)
        XCTAssertEqual(UserFacingError.message(for: NSError(domain: "x", code: 1)), UserFacingError.generic)
    }

    func testIsOffline() {
        XCTAssertTrue(UserFacingError.isOffline(URLError(.notConnectedToInternet)))
        XCTAssertTrue(UserFacingError.isOffline(APIError.networkError(URLError(.networkConnectionLost))))
        XCTAssertFalse(UserFacingError.isOffline(URLError(.timedOut)))
        XCTAssertFalse(UserFacingError.isOffline(APIError.unauthorized))
    }
}
