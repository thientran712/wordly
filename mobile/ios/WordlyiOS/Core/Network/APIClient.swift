import Foundation

// MARK: - Configuration
// Giá trị thật nằm ở Config/Secrets.xcconfig (gitignore), được build chèn vào
// Info.plist. KHÔNG hardcode credential ở đây — file này được commit.
enum WordlyConfig {
    // Web app base URL (deployed Next.js) — used for /api/translate, /api/tts, /api/practice etc.
    static let webBaseURL = infoValue("WordlyWebBaseURL")

    // Supabase credentials (used directly for auth + CRUD)
    static let supabaseURL = infoValue("WordlySupabaseURL")
    static let supabaseAnonKey = infoValue("WordlySupabaseAnonKey")

    // App Group identifier (shared with Widget)
    static let appGroup = infoValue("WordlyAppGroup")

    // Quảng cáo mở app AdMob (Base.xcconfig: ID test; Release đặt ID thật) — thiếu thì không hiện quảng cáo
    static let adMobAppId = optionalInfoValue("GADApplicationIdentifier")
    static let adUnitAppOpen = optionalInfoValue("WordlyAdUnitAppOpen")

    private static func optionalInfoValue(_ key: String) -> String? {
        guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String,
              value.hasPrefix("ca-app-pub-") else { return nil }
        return value
    }

    private static func infoValue(_ key: String) -> String {
        guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String,
              !value.isEmpty, !value.contains("REPLACE_ME") else {
            fatalError("Thiếu \(key) — copy Config/Secrets.example.xcconfig thành Secrets.xcconfig và điền giá trị")
        }
        return value
    }
}

// MARK: - API Error
enum APIError: LocalizedError {
    case invalidURL
    case noData
    case unauthorized
    case serverError(String)
    case decodingError(Error)
    case networkError(Error)
    /// 402 — chạm giới hạn bản miễn phí (Wordly Pro)
    case limitReached(LimitCode, String, Int?)
    /// 426 — bản app quá cũ, phải cập nhật
    case updateRequired(String)

    var errorDescription: String? {
        switch self {
        // Câu thân thiện tiếng Việt — xem UserFacingError (có test).
        case .invalidURL:          return UserFacingError.generic
        case .noData:              return UserFacingError.generic
        case .unauthorized:        return UserFacingError.sessionExpired
        case .serverError(let m):  return UserFacingError.server(raw: m)
        case .decodingError:       return UserFacingError.badData
        case .networkError(let e): return UserFacingError.network(e)
        case .limitReached(_, let m, _): return m
        case .updateRequired(let m): return m
        }
    }
}

extension APIError {
    /// Câu báo lỗi server gửi trong JSON `{ "error": "…" }` (để hiện cho người dùng).
    var serverMessage: String? {
        guard case .serverError(let raw) = self,
              let start = raw.firstIndex(of: "{"),
              let data = String(raw[start...]).data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        return obj["error"] as? String
    }
}

// MARK: - API Client
@MainActor
final class APIClient: ObservableObject {
    static let shared = APIClient()

    let session: URLSession
    private let decoder: JSONDecoder
    private let encoder: JSONEncoder

    private init() {
        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 30
        config.timeoutIntervalForResource = 60
        session = URLSession(configuration: config)
        decoder = JSONDecoder()
        encoder = JSONEncoder()
    }

    // MARK: - 401 → làm mới phiên 1 lần, vẫn 401 thì đăng xuất (xem AuthRecovery)
    private func withAuthRecovery<T>(_ perform: () async throws -> T) async throws -> T {
        try await AuthRecovery.run(
            perform,
            refresh: { _ = try await AuthManager.shared.supabase.auth.refreshSession() },
            signOut: { await AuthManager.shared.signOut() }
        )
    }

    // MARK: - Generic request
    func request<T: Decodable>(
        path: String,
        method: String = "GET",
        body: Encodable? = nil,
        responseType: T.Type,
        useWebBase: Bool = true,
        recoverAuth: Bool = true
    ) async throws -> T {
        // recoverAuth = false: lỗi 401 trả thẳng, không làm mới phiên/đăng xuất —
        // dùng cho lệnh gọi NẰM TRONG quá trình đăng xuất (huỷ token push).
        guard recoverAuth else {
            return try await send(path: path, method: method, body: body, responseType: responseType, useWebBase: useWebBase)
        }
        return try await withAuthRecovery {
            try await send(path: path, method: method, body: body, responseType: responseType, useWebBase: useWebBase)
        }
    }

    private func send<T: Decodable>(
        path: String,
        method: String,
        body: Encodable?,
        responseType: T.Type,
        useWebBase: Bool
    ) async throws -> T {
        #if DEBUG
        if PreviewMode.isOn {
            // `-WordlySlowSync`: tra từ điển chậm như mạng thật (12 lượt tuần tự khi đồng bộ
            // widget) — để UI test bắt được việc phần giới thiệu phải chờ đồng bộ xong.
            if path.hasPrefix("/api/dictionary"), CommandLine.arguments.contains("-WordlySlowSync") {
                try? await Task.sleep(for: .seconds(3))
            }
            // Không có dữ liệu mẫu thì báo lỗi, KHÔNG gọi mạng: gọi thật sẽ
            // nhận 401 (không có phiên) → AuthRecovery đăng xuất → văng về
            // màn đăng nhập giữa lúc đang chụp màn hình/chạy UI test.
            guard let data = PreviewMode.fixture(path: path, method: method) else {
                throw APIError.serverError("preview: chưa có dữ liệu mẫu cho \(method) \(path)")
            }
            return try decoder.decode(T.self, from: data)
        }
        #endif
        let base = useWebBase ? WordlyConfig.webBaseURL : WordlyConfig.supabaseURL
        guard let url = URL(string: base + path) else { throw APIError.invalidURL }

        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        // Server chặn bản cũ (426) và áp giới hạn Pro theo build (spec Pro §3)
        req.setValue(String(ForceUpdate.currentBuild), forHTTPHeaderField: "X-Wordly-Build")

        // Attach Supabase session token
        if let token = await AuthManager.shared.currentToken() {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        if let body {
            req.httpBody = try encoder.encode(body)
        }

        do {
            let (data, response) = try await session.data(for: req)
            guard let http = response as? HTTPURLResponse else { throw APIError.noData }

            if http.statusCode == 401 { throw APIError.unauthorized }
            if http.statusCode >= 400 {
                let err = APIError.from(status: http.statusCode, body: data)
                if case .updateRequired = err { await AppUpdateGate.shared.markRequired() }
                throw err
            }

            return try decoder.decode(T.self, from: data)
        } catch let e as APIError {
            throw e
        } catch let e as DecodingError {
            throw APIError.decodingError(e)
        } catch {
            throw APIError.networkError(error)
        }
    }

    // MARK: - Raw data request (for TTS audio)
    func rawRequest(path: String, method: String = "GET", body: Encodable? = nil) async throws -> Data {
        try await withAuthRecovery {
            try await sendRaw(path: path, method: method, body: body)
        }
    }

    private func sendRaw(path: String, method: String, body: Encodable?) async throws -> Data {
        #if DEBUG
        if PreviewMode.isOn { return PreviewMode.fixture(path: path, method: method) ?? Data() }
        #endif
        guard let url = URL(string: WordlyConfig.webBaseURL + path) else { throw APIError.invalidURL }

        var req = URLRequest(url: url)
        req.setValue(String(ForceUpdate.currentBuild), forHTTPHeaderField: "X-Wordly-Build")
        req.httpMethod = method
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token = await AuthManager.shared.currentToken() {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body { req.httpBody = try encoder.encode(body) }

        let data: Data, response: URLResponse
        do {
            (data, response) = try await session.data(for: req)
        } catch {
            // Như send(): lỗi URLSession → networkError để hiện câu tiếng Việt
            throw APIError.networkError(error)
        }
        guard let http = response as? HTTPURLResponse else { throw APIError.noData }
        if http.statusCode == 401 { throw APIError.unauthorized }
        if http.statusCode >= 400 {
            let msg = String(data: data, encoding: .utf8) ?? ""
            throw APIError.serverError("HTTP \(http.statusCode): \(msg)")
        }
        return data
    }

    // MARK: - Profile
    /// "Tải dữ liệu của tôi" — JSON mọi dữ liệu cá nhân (GET /api/account/export, 3 lần/giờ)
    func exportAccountData() async throws -> Data {
        try await rawRequest(path: "/api/account/export")
    }

    func fetchProfile() async throws -> ProfileResponse {
        try await request(path: "/api/profile", responseType: ProfileResponse.self)
    }

    func updateProfile(name: String?, skillLevel: String?, learningGoal: String?, journeyGoal: String? = nil) async throws -> UserProfile {
        struct Body: Encodable {
            let name: String?
            let skill_level: String?
            let learning_goal: String?
            /// nil → không gửi (Encodable bỏ khoá nil), không đụng cột
            let journey_goal: String?
        }
        struct Resp: Decodable { let profile: UserProfile? }
        let resp = try await request(
            path: "/api/profile",
            method: "PUT",
            body: Body(name: name, skill_level: skillLevel, learning_goal: learningGoal, journey_goal: journeyGoal),
            responseType: Resp.self
        )
        guard let profile = resp.profile else { throw APIError.noData }
        return profile
    }

    // MARK: - Wordly Pro (spec 2026-10-16 §8)
    func billingStatus() async throws -> BillingStatus {
        try await request(path: "/api/billing/status", responseType: BillingStatus.self)
    }

    func syncTransaction(_ jws: String) async throws -> BillingStatus {
        struct Body: Encodable { let signed_transaction: String }
        return try await request(path: "/api/billing/sync", method: "POST", body: Body(signed_transaction: jws),
                                 responseType: BillingStatus.self)
    }

    /// Cấu hình quảng cáo (khối `ads` của /api/app-config) — server cũ không có → tắt.
    func adsConfig() async throws -> AdsConfig {
        struct Resp: Decodable { let ads: AdsConfig? }
        return try await request(path: "/api/app-config", responseType: Resp.self).ads ?? .off
    }

    func appMinBuild() async throws -> Int {
        struct Resp: Decodable { let min_build: Int }
        return try await request(path: "/api/app-config", responseType: Resp.self).min_build
    }

    // MARK: - Nguồn từ chung (spec 2026-10-15 §2.3)
    private struct WordSourceDTO: Codable {
        let include_saved: Bool
        let include_bank: Bool
        let pinned_ids: [String]
        let pinned_only: Bool
    }
    private struct WordSourceResp: Decodable {
        let settings: WordSourceDTO
        let updated_at: String?
    }

    private static func settings(from r: WordSourceResp) -> WordSourceSettings {
        WordSourceSettings(includeSaved: r.settings.include_saved, includeBank: r.settings.include_bank,
                           pinnedIds: r.settings.pinned_ids, pinnedOnly: r.settings.pinned_only,
                           updatedAt: r.updated_at.flatMap(APIDate.parse))
    }

    func fetchWordSource() async throws -> WordSourceSettings {
        Self.settings(from: try await request(path: "/api/word-source", responseType: WordSourceResp.self))
    }

    @discardableResult
    func saveWordSource(_ s: WordSourceSettings) async throws -> WordSourceSettings {
        let body = WordSourceDTO(include_saved: s.includeSaved, include_bank: s.includeBank,
                                 pinned_ids: s.pinnedIds, pinned_only: s.pinnedOnly)
        return Self.settings(from: try await request(path: "/api/word-source", method: "PUT", body: body,
                                                     responseType: WordSourceResp.self))
    }

    /// Người dùng bấm "Đồng ý" Điều khoản + Chính sách — server ghi phiên bản + thời điểm.
    func acceptTerms(version: Int) async throws {
        struct Body: Encodable { let version: Int }
        struct Resp: Decodable { let success: Bool? }
        _ = try await request(path: "/api/consent", method: "POST", body: Body(version: version), responseType: Resp.self)
    }

    // MARK: - Translation
    func translate(text: String, source: String, target: String, input: String? = nil,
                   quotaKey: String? = nil) async throws -> TranslateResponse {
        try await request(
            path: "/api/translate",
            method: "POST",
            body: TranslateRequest(text: text, source: source, target: target, input: input, quotaKey: quotaKey),
            responseType: TranslateResponse.self
        )
    }

    /// Dịch bằng ảnh chụp — gửi base64, server (Gemini vision) OCR + dịch
    /// trong 1 lần gọi. Giới hạn 5MB/jpeg-png-webp-heic được chặn ở server;
    /// client chỉ cần gửi đúng data URL.
    func translateImage(dataURL: String) async throws -> TranslateImageResponse {
        try await request(
            path: "/api/translate/image",
            method: "POST",
            body: TranslateImageRequest(image: dataURL),
            responseType: TranslateImageResponse.self
        )
    }

    // MARK: - Translate History
    func fetchHistory(limit: Int = 20, offset: Int = 0) async throws -> TranslateHistoryResponse {
        try await request(
            path: "/api/translate-history?limit=\(limit)&offset=\(offset)",
            responseType: TranslateHistoryResponse.self
        )
    }

    /// Chỉ từ đã lưu (tối đa 200) trong 1 lần gọi — `?saved=1` của web.
    func fetchSavedHistory() async throws -> [TranslateHistoryEntry] {
        try await request(
            path: "/api/translate-history?saved=1&limit=200",
            responseType: TranslateHistoryResponse.self
        ).history
    }

    // MARK: - Lịch widget 48 giờ (spec 2026-10-15 §3)
    func uploadWidgetSchedule(_ items: [WidgetScheduleUpload.Item]) async throws {
        struct Entry: Encodable { let shown_at: String; let id: String }
        struct Body: Encodable { let entries: [Entry] }
        struct Resp: Decodable { let saved: Int? }
        let iso = ISO8601DateFormatter()
        _ = try await request(path: "/api/widget/schedule", method: "PUT",
                              body: Body(entries: items.map { Entry(shown_at: iso.string(from: $0.shownAt), id: $0.id) }),
                              responseType: Resp.self)
    }

    func saveTranslation(sourceText: String, translatedText: String, direction: String) async throws {
        struct Resp: Decodable { let success: Bool? }
        _ = try await request(
            path: "/api/translate-history",
            method: "POST",
            body: SaveTranslationRequest(sourceText: sourceText, translatedText: translatedText, direction: direction),
            responseType: Resp.self
        )
    }

    /// Xoá mềm trả về id đã xoá để hoàn tác. Server cũ (xoá cứng) không trả `ids`
    /// → mảng rỗng → app không hiện "Hoàn tác".
    private struct DeleteResp: Decodable { let success: Bool?; let ids: [String]? }

    @discardableResult
    func deleteHistoryEntry(id: String) async throws -> [String] {
        try await request(path: "/api/translate-history?id=\(id)", method: "DELETE",
                          responseType: DeleteResp.self).ids ?? []
    }

    /// "Xoá hết" — server chỉ xoá mục CHƯA lưu, giữ từ đã lưu.
    @discardableResult
    func clearAllHistory() async throws -> [String] {
        try await request(path: "/api/translate-history", method: "DELETE", responseType: DeleteResp.self).ids ?? []
    }

    func restoreHistory(ids: [String]) async throws {
        struct Body: Encodable { let ids: [String] }
        struct Resp: Decodable { let success: Bool? }
        _ = try await request(path: "/api/translate-history/restore", method: "POST",
                              body: Body(ids: ids), responseType: Resp.self)
    }

    /// Nhớ rồi / Còn khó / Nhắc thưa hơn (PATCH /api/learning/schedule) — server tính lịch mới.
    struct ScheduleUpdate: Decodable, Equatable {
        let state: String
        let reviewCount: Int
        let dueAt: String
        let scheduledDays: Int
        enum CodingKeys: String, CodingKey {
            case state
            case reviewCount = "review_count"
            case dueAt = "due_at"
            case scheduledDays = "scheduled_days"
        }
    }

    func rateWord(entryId: String, rating: String) async throws -> ScheduleUpdate {
        struct Body: Encodable {
            let entryType = "translate_history"
            let entryId: String
            let rating: String
            enum CodingKeys: String, CodingKey { case entryType = "entry_type", entryId = "entry_id", rating }
        }
        return try await request(path: "/api/learning/schedule", method: "PATCH",
                                 body: Body(entryId: entryId, rating: rating), responseType: ScheduleUpdate.self)
    }

    // MARK: - Journal
    func fetchJournal() async throws -> JournalResponse {
        try await request(path: "/api/journal", responseType: JournalResponse.self)
    }

    func addJournalEntry(content: String) async throws -> JournalEntry {
        struct Resp: Decodable { let entry: JournalEntry? }
        let resp = try await request(
            path: "/api/journal",
            method: "POST",
            body: AddJournalRequest(content: content),
            responseType: Resp.self
        )
        guard let entry = resp.entry else { throw APIError.noData }
        return entry
    }

    func deleteJournalEntry(id: String) async throws {
        struct Resp: Decodable { let success: Bool? }
        _ = try await request(path: "/api/journal?id=\(id)", method: "DELETE", responseType: Resp.self)
    }

    // MARK: - Practice Sessions
    func fetchSessions() async throws -> PracticeSessionsResponse {
        try await request(path: "/api/practice/sessions", responseType: PracticeSessionsResponse.self)
    }

    func fetchSession(id: String) async throws -> PracticeSession {
        struct Resp: Decodable { let session: PracticeSession? }
        let resp = try await request(path: "/api/practice/sessions/\(id)", responseType: Resp.self)
        guard let s = resp.session else { throw APIError.noData }
        return s
    }

    func createSession(title: String, messages: [ChatMessage], wordId: String? = nil) async throws -> PracticeSession {
        struct Resp: Decodable { let session: PracticeSession? }
        let resp = try await request(
            path: "/api/practice/sessions",
            method: "POST",
            body: CreateSessionRequest(title: title, messages: messages, wordId: wordId),
            responseType: Resp.self
        )
        guard let s = resp.session else { throw APIError.noData }
        return s
    }

    func patchSession(id: String, title: String? = nil, messages: [ChatMessage]? = nil) async throws {
        struct Resp: Decodable { let success: Bool? }
        _ = try await request(
            path: "/api/practice/sessions/\(id)",
            method: "PATCH",
            body: PatchSessionRequest(title: title, messages: messages),
            responseType: Resp.self
        )
    }

    func deleteSession(id: String) async throws {
        struct Resp: Decodable { let success: Bool? }
        _ = try await request(path: "/api/practice/sessions/\(id)", method: "DELETE", responseType: Resp.self)
    }

    // MARK: - Practice Chat
    // Web trả về luồng text thuần (text/plain, stream từng đoạn), KHÔNG phải
    // JSON {reply}. Ở đây đọc trọn luồng rồi trả cả câu trả lời.
    func sendPracticeMessage(messages: [ChatMessage], vocabularyContext: Bool = true, word: String? = nil) async throws -> String {
        let data = try await rawRequest(
            path: "/api/practice",
            method: "POST",
            body: PracticeRequest(messages: messages, vocabularyContext: vocabularyContext, word: word)
        )
        let reply = String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
        guard !reply.isEmpty else { throw APIError.serverError("Không nhận được câu trả lời, thử lại nhé.") }
        return reply
    }

    // MARK: - TTS
    func synthesizeSpeech(text: String, lang: String = "en-US") async throws -> Data {
        struct Body: Encodable { let text: String; let lang: String }
        return try await rawRequest(
            path: "/api/tts",
            method: "POST",
            body: Body(text: text, lang: lang)
        )
    }

    // MARK: - Datamuse suggestions
    func fetchSuggestions(query: String) async throws -> [String] {
        guard let url = URL(string: "https://api.datamuse.com/words?sp=\(query)*&max=8") else { return [] }
        let (data, _) = try await session.data(from: url)
        let words = try decoder.decode([DatamuseWord].self, from: data)
        return words.map(\.word)
    }
}
