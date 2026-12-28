import Foundation

/// Câu báo lỗi tiếng Việt cho người dùng — thay cho "HTTP 500: {json}",
/// "Lỗi parse" hay localizedDescription tiếng Anh của URLError.
/// Giữ nguyên câu tiếng Việt server gửi trong `{ "error": "…" }` khi có.
enum UserFacingError {
    static let offline = "Không có kết nối mạng. Kiểm tra Wi-Fi hoặc dữ liệu di động rồi thử lại."
    static let timeout = "Máy chủ phản hồi quá lâu. Thử lại sau ít phút nhé."
    static let serverUnreachable = "Không kết nối được tới Wordly. Thử lại sau ít phút nhé."
    static let network = "Lỗi kết nối mạng, thử lại nhé."
    static let serverDown = "Máy chủ Wordly đang gặp sự cố. Thử lại sau ít phút nhé."
    static let tooManyRequests = "Bạn thao tác hơi nhanh, đợi một chút rồi thử lại nhé."
    static let notFound = "Không tìm thấy dữ liệu, có thể nó đã bị xoá."
    static let sessionExpired = "Phiên đăng nhập đã hết hạn, hãy đăng nhập lại."
    static let badData = "Dữ liệu nhận được không đúng. Hãy cập nhật Wordly hoặc thử lại sau."
    static let generic = "Đã có lỗi xảy ra, thử lại nhé."

    private static let offlineCodes: Set<URLError.Code> = [
        .notConnectedToInternet, .networkConnectionLost, .dataNotAllowed, .internationalRoamingOff,
    ]
    private static let unreachableCodes: Set<URLError.Code> = [
        .cannotFindHost, .cannotConnectToHost, .dnsLookupFailed,
    ]

    /// Lỗi do máy đang không có mạng (khác với máy chủ chậm/hỏng).
    static func isOffline(_ error: Error) -> Bool {
        if case APIError.networkError(let inner) = error { return isOffline(inner) }
        guard let url = error as? URLError else { return false }
        return offlineCodes.contains(url.code)
    }

    static func network(_ error: Error) -> String {
        guard let url = error as? URLError else { return network }
        if offlineCodes.contains(url.code) { return offline }
        if url.code == .timedOut { return timeout }
        if unreachableCodes.contains(url.code) { return serverUnreachable }
        return network
    }

    /// `raw` = nội dung `APIError.serverError` (dạng "HTTP <mã>: <body>" hoặc câu tự viết).
    static func server(raw: String) -> String {
        if let msg = APIError.serverError(raw).serverMessage, !msg.isEmpty { return msg }
        guard raw.hasPrefix("HTTP "),
              let code = Int(raw.dropFirst(5).prefix(while: \.isNumber)) else {
            return raw.isEmpty ? generic : raw
        }
        switch code {
        case 401: return sessionExpired
        case 404: return notFound
        case 408, 504: return timeout
        case 429: return tooManyRequests
        case 500...: return serverDown
        default: return generic
        }
    }

    /// Câu hiện cho mọi loại lỗi.
    static func message(for error: Error) -> String {
        if let api = error as? APIError { return api.errorDescription ?? generic }
        if error is URLError { return network(error) }
        return generic
    }

    /// Như trên, nhưng khi NetworkMonitor báo mất mạng thì lỗi mạng nào cũng là "không có kết nối".
    static func message(for error: Error, online: Bool) -> String {
        if !online, error is URLError || { if case APIError.networkError = error { return true }; return false }() {
            return offline
        }
        return message(for: error)
    }
}
