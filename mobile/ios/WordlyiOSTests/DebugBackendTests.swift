import XCTest
@testable import Wordly

// Debug (chạy từ Xcode / test) phải trỏ Supabase + web LOCAL trên Mac — trước
// 28/12/2026 Debug = Release = production nên chạy thử app là ghi vào dữ liệu
// người dùng thật. Xem Config/Debug.xcconfig, README "Môi trường".
final class DebugBackendTests: XCTestCase {
    private var backend: String {
        Bundle.main.object(forInfoDictionaryKey: "WordlyDebugBackend") as? String ?? ""
    }

    private func isLocalHost(_ urlString: String) -> Bool {
        guard let host = URL(string: urlString)?.host else { return false }
        if host == "127.0.0.1" || host == "localhost" || host.hasSuffix(".local") { return true }
        // Máy thật: WORDLY_LOCAL_HOST = IP LAN của Mac
        return host.hasPrefix("192.168.") || host.hasPrefix("10.")
    }

    func testDebugPointsToLocalBackendByDefault() throws {
        try XCTSkipIf(backend == "prod", "Secrets.xcconfig đặt WORDLY_DEBUG_BACKEND = prod")
        XCTAssertEqual(backend, "local")
        XCTAssertTrue(isLocalHost(WordlyConfig.supabaseURL), "Supabase Debug không phải local")
        XCTAssertTrue(isLocalHost(WordlyConfig.webBaseURL), "web Debug không phải local")
        XCTAssertTrue(WordlyConfig.supabaseURL.hasSuffix(":54321"))
        XCTAssertTrue(WordlyConfig.webBaseURL.hasSuffix(":49697"))
    }

    // ATS không được chặn HTTP tới Supabase local. Supabase local không chạy →
    // bỏ qua (lỗi kết nối), nhưng lỗi ATS (-1022) thì phải đỏ.
    func testATSAllowsHTTPToLocalSupabase() async throws {
        try XCTSkipIf(backend != "local", "Debug không trỏ local")
        let url = try XCTUnwrap(URL(string: WordlyConfig.supabaseURL + "/auth/v1/health"))
        var request = URLRequest(url: url, timeoutInterval: 5)
        request.setValue(WordlyConfig.supabaseAnonKey, forHTTPHeaderField: "apikey")
        do {
            let (_, response) = try await URLSession.shared.data(for: request)
            XCTAssertEqual((response as? HTTPURLResponse)?.statusCode, 200)
        } catch let error as URLError where error.code == .appTransportSecurityRequiresSecureConnection {
            XCTFail("ATS chặn HTTP tới \(url.host ?? "?"): \(error)")
        } catch let error as URLError {
            throw XCTSkip("Supabase local không chạy (\(error.code.rawValue)) — npx supabase start")
        }
    }
}
