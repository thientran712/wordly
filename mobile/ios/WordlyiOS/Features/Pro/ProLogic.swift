import Foundation

// Wordly Pro — logic thuần (spec docs/superpowers/specs/2026-10-16-pro-paywall-design.md).

/// Giới hạn nào đang chặn (khớp `code` server trả trong lỗi 402).
enum LimitCode: String, Equatable {
    case savedWords = "limit_saved_words"
    case advancedTranslate = "limit_advanced_translate"
    case dictionary = "limit_dictionary"
    case pushSlots = "limit_push_slots"
    /// Ảnh / giọng nói: free 1 lượt/ngày mỗi loại (chủ dự án chốt 11/11/2026)
    case image = "limit_image"
    case voice = "limit_voice"
}

extension APIError {
    /// Lỗi HTTP → APIError. 402 = chạm giới hạn bản miễn phí, 426 = app cũ phải cập nhật.
    static func from(status: Int, body: Data) -> APIError {
        struct Body: Decodable { let error: String?; let code: String?; let limit: Int? }
        let parsed = try? JSONDecoder().decode(Body.self, from: body)
        if status == 426, let parsed, parsed.code == "update_required" {
            return .updateRequired(parsed.error ?? "Hãy cập nhật Wordly trên App Store để tiếp tục.")
        }
        if status == 402, let parsed, let code = parsed.code.flatMap(LimitCode.init(rawValue:)) {
            return .limitReached(code, parsed.error ?? "Đã chạm giới hạn bản miễn phí.", parsed.limit)
        }
        return .serverError("HTTP \(status): \(String(data: body, encoding: .utf8) ?? "Unknown error")")
    }
}

/// Trạng thái gói + lượt còn lại (GET /api/billing/status).
struct BillingStatus: Decodable, Equatable {
    struct Counter: Decodable, Equatable {
        let used: Int
        /// nil = không giới hạn
        let limit: Int?
        var remaining: Int? { limit.map { max(0, $0 - used) } }
    }
    struct Slots: Decodable, Equatable { let limit: Int }
    struct Limits: Decodable, Equatable {
        let savedWords: Counter
        let advancedTranslate: Counter
        let dictionary: Counter
        let pushSlots: Slots
        /// Server cũ chưa có 2 bộ đếm này → coi như không giới hạn (server vẫn tự chặn)
        var image = Counter(used: 0, limit: nil)
        var voice = Counter(used: 0, limit: nil)
        enum CodingKeys: String, CodingKey {
            case savedWords = "saved_words", advancedTranslate = "advanced_translate", dictionary, pushSlots = "push_slots"
            case image, voice
        }

        init(savedWords: Counter, advancedTranslate: Counter, dictionary: Counter, pushSlots: Slots,
             image: Counter = Counter(used: 0, limit: nil), voice: Counter = Counter(used: 0, limit: nil)) {
            (self.savedWords, self.advancedTranslate, self.dictionary, self.pushSlots, self.image, self.voice) =
                (savedWords, advancedTranslate, dictionary, pushSlots, image, voice)
        }

        init(from decoder: Decoder) throws {
            let c = try decoder.container(keyedBy: CodingKeys.self)
            savedWords = try c.decode(Counter.self, forKey: .savedWords)
            advancedTranslate = try c.decode(Counter.self, forKey: .advancedTranslate)
            dictionary = try c.decode(Counter.self, forKey: .dictionary)
            pushSlots = try c.decode(Slots.self, forKey: .pushSlots)
            image = try c.decodeIfPresent(Counter.self, forKey: .image) ?? Counter(used: 0, limit: nil)
            voice = try c.decodeIfPresent(Counter.self, forKey: .voice) ?? Counter(used: 0, limit: nil)
        }
    }

    let pro: Bool
    let expiresAt: String?
    let source: String?
    let inGrace: Bool
    let enforced: Bool
    let limits: Limits
    /// Còn gói Apple đang chạy (để cảnh báo trước khi xoá tài khoản)
    var hasActiveSubscription = false
    /// Mốc hết hạn gần nhất khi không còn Pro (có cả gói web) — thẻ "Pro đã hết hạn" (thêm 01/01/2027)
    var lapsedAt: String?

    enum CodingKeys: String, CodingKey {
        case pro, expiresAt = "expires_at", source, inGrace = "in_grace", enforced, limits
        case hasActiveSubscription = "has_active_subscription", lapsedAt = "lapsed_at"
    }

    init(pro: Bool, expiresAt: String?, source: String?, inGrace: Bool, enforced: Bool, limits: Limits,
         hasActiveSubscription: Bool = false, lapsedAt: String? = nil) {
        (self.pro, self.expiresAt, self.source, self.inGrace, self.enforced, self.limits, self.hasActiveSubscription) =
            (pro, expiresAt, source, inGrace, enforced, limits, hasActiveSubscription)
        self.lapsedAt = lapsedAt
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        pro = try c.decode(Bool.self, forKey: .pro)
        expiresAt = try c.decodeIfPresent(String.self, forKey: .expiresAt)
        source = try c.decodeIfPresent(String.self, forKey: .source)
        inGrace = try c.decodeIfPresent(Bool.self, forKey: .inGrace) ?? false
        enforced = try c.decodeIfPresent(Bool.self, forKey: .enforced) ?? false
        limits = try c.decode(Limits.self, forKey: .limits)
        hasActiveSubscription = try c.decodeIfPresent(Bool.self, forKey: .hasActiveSubscription) ?? false
        lapsedAt = try c.decodeIfPresent(String.self, forKey: .lapsedAt)
    }

    var isPro: Bool { pro }
    /// Hiện bộ đếm / khoá chỉ khi server đang chặn và người dùng chưa Pro.
    var showsLimits: Bool { enforced && !pro }

    /// Chưa tải được trạng thái → không khoá gì (server vẫn chặn nếu cần).
    static let unlimited = BillingStatus(
        pro: false, expiresAt: nil, source: nil, inGrace: false, enforced: false,
        limits: Limits(savedWords: Counter(used: 0, limit: nil), advancedTranslate: Counter(used: 0, limit: nil),
                       dictionary: Counter(used: 0, limit: nil), pushSlots: Slots(limit: 10)))
}

enum ForceUpdate {
    static func required(build: Int, minBuild: Int) -> Bool { minBuild > 0 && build < minBuild }

    static var currentBuild: Int {
        Int(Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "") ?? 0
    }
}

/// Theme nào miễn phí (spec §1): 5 theme màu cơ bản + 1 theme ảnh dùng thử. Đang dùng sẵn theme Pro thì giữ.
enum ThemeAccess {
    // "study-bright" = Bàn sáng mai (Góc học tập) — gói free dùng thử theme ảnh (chủ dự án 25/10)
    // "cozy" = theme mặc định UI Cozy (spec §9-D9) — mặc định phải dùng được ở gói free
    static let freeThemeIds: Set<String> = ["cozy", "wordly", "midnight", "ink", "paper", "ocean", "study-bright"]

    static func isFree(_ theme: WidgetTheme) -> Bool { freeThemeIds.contains(theme.id) }

    static func canApply(_ theme: WidgetTheme, isPro: Bool, current: WidgetSettings.HomeStyle) -> Bool {
        isPro || isFree(theme) || current.matches(theme)
    }
}

enum PaywallPricing {
    /// Giá năm quy ra tháng — chỉ là dòng phụ, cỡ chữ nhỏ hơn giá năm (App Store 3.1.2).
    static func perMonth(yearly: Decimal) -> Decimal {
        var v = yearly / 12
        var r = Decimal()
        NSDecimalRound(&r, &v, 0, .plain)
        return r
    }

    /// % tiết kiệm của gói năm so với 12 tháng lẻ (làm tròn xuống — không nói quá).
    static func savingPercent(monthly: Decimal, yearly: Decimal) -> Int {
        let full = monthly * 12
        guard full > 0 else { return 0 }
        let pct = NSDecimalNumber(decimal: (full - yearly) / full * 100).doubleValue
        return max(0, Int(pct.rounded(.down)))
    }
}

/// Mời nâng cấp không theo ngữ cảnh: một lần sau ngày đầu kể từ lần lưu từ đầu tiên,
/// nhắc lại ngày 7; tối đa 2 lần (spec §4).
enum SoftPaywall {
    static func shouldShow(isPro: Bool, enforced: Bool, firstSave: Date?, now: Date, shownCount: Int) -> Bool {
        guard !isPro, enforced, let firstSave, shownCount < 2 else { return false }
        let days = now.timeIntervalSince(firstSave) / 86_400
        return shownCount == 0 ? days >= 1 : days >= 7
    }
}

/// Câu bộ đếm luôn thấy (spec §2). nil = không giới hạn → không hiện.
enum ProCopy {
    /// Chỉ nhắc khi gần hết (còn ≤ 2) — dòng đếm thường trực chỉ là chữ thừa (review UI 11/11, T2)
    static func advanced(_ c: BillingStatus.Counter) -> String? {
        guard let limit = c.limit else { return nil }
        let left = max(0, limit - c.used)
        guard left <= 2 else { return nil }
        return left == 0 ? "Hết lượt dịch câu hôm nay" : "Còn \(left) lượt dịch câu hôm nay"
    }
    static func saved(_ c: BillingStatus.Counter) -> String? {
        c.limit.map { "Đã lưu \(c.used)/\($0) từ" }
    }
    /// Thanh tiến độ từ đã lưu (0…1); nil khi không giới hạn (S3)
    static func savedProgress(_ c: BillingStatus.Counter) -> Double? {
        guard let limit = c.limit, limit > 0 else { return nil }
        return min(1, Double(c.used) / Double(limit))
    }
    /// Từ 80% hạn mức → mời nâng cấp (S3)
    static func savedNudge(_ c: BillingStatus.Counter) -> String? {
        guard let p = savedProgress(c), p >= 0.8 else { return nil }
        return "Nâng cấp để lưu không giới hạn"
    }
    static func dictionary(_ c: BillingStatus.Counter) -> String? {
        c.remaining.map { "Còn \($0) lượt tra từ mới hôm nay" }
    }
}

/// Vì sao mở paywall — tiêu đề nói rõ đang chặn gì.
enum PaywallReason: Equatable, Identifiable {
    case limit(LimitCode, Int?)
    case theme
    case customStyle
    case general

    var id: String {
        switch self {
        case .limit(let c, _): return c.rawValue
        case .theme: return "theme"
        case .customStyle: return "custom"
        case .general: return "general"
        }
    }

    /// Bong bóng linh vật — câu chủ dự án duyệt 01/01/2027, chung với web paywallCopy
    /// (design/phase2-cases.json › paywallCopy).
    var headline: String {
        switch self {
        case .limit(.savedWords, let n): return "Sổ từ đầy \(n ?? 30) từ rồi! Lên Pro để lưu không giới hạn nha"
        case .limit(.advancedTranslate, let n): return "Hôm nay bạn dịch đủ \(n ?? 5) câu rồi! Lên Pro để dịch thoải mái nha"
        case .limit(.dictionary, let n): return "Bạn tra đủ \(n ?? 5) từ mới hôm nay rồi, siêng quá! Lên Pro để tra thoải mái nha"
        case .limit(.pushSlots, _): return "Muốn được nhắc ôn nhiều lần hơn? Pro có tới 10 khung giờ nha"
        case .limit(.image, _): return "Lượt dịch ảnh miễn phí hôm nay hết rồi. Lên Pro để chụp dịch thoải mái nha"
        case .limit(.voice, _): return "Lượt dịch giọng nói miễn phí hôm nay hết rồi. Lên Pro để nói dịch thoải mái nha"
        case .theme: return "Widget xinh hơn với toàn bộ theme của Pro"
        case .customStyle: return "Dùng ảnh và màu riêng cho widget với Pro"
        case .general: return "Học thoải mái, không giới hạn với Wordly Pro"
        }
    }

    /// Pro chạm trần chống lạm dụng: chỉ báo, không có gói.
    static let abuseCopy = "Hôm nay bạn đã dùng rất nhiều, mai quay lại nha"

    /// Đủ 30 từ → nhắc có thể bỏ lưu bớt từ cũ (không bao giờ xoá dữ liệu).
    var offersUnsaveHint: Bool {
        if case .limit(.savedWords, _) = self { return true }
        return false
    }
}

/// Chặn TRƯỚC khi ghi âm / mở camera: đã hết lượt hôm nay → mở paywall ngay,
/// không để người dùng nói/chụp xong mới báo hết lượt.
enum ProGate {
    static func blocks(_ c: BillingStatus.Counter, showsLimits: Bool) -> Bool {
        guard showsLimits, let remaining = c.remaining else { return false }
        return remaining == 0
    }
}

/// Khung giờ nhắc ôn: miễn phí 1, Pro tối đa 10 (server chặn, app hiện khoá).
enum ReminderAccess {
    static func isLocked(index: Int, limit: Int) -> Bool { index >= limit }
    static func canAdd(count: Int, limit: Int) -> Bool { count < limit }
}

/// Nhắc gia hạn Pro mua trên website (chuyển khoản — không tự gia hạn). Cùng
/// quy tắc với web/src/lib/billing/renewal-reminder.js: chỉ khi nguồn Pro là
/// "web" và hết hạn trong 3 ngày tới. Chữ KHÔNG nhắc web/chuyển khoản (App
/// Store 3.1.1 — trong app chỉ được dẫn tới mua qua Apple).
enum ProRenewal {
    static let windowDays = 3
    private static let vietnam = TimeZone(identifier: "Asia/Ho_Chi_Minh")!

    /// Link push nhắc gia hạn của server → mở tab Cá nhân.
    static func isProLink(_ url: URL) -> Bool {
        url.scheme == "wordly" && url.host == "pro"
    }

    /// Gói web hết hạn trong 3 ngày tới (bản Swift của renewalNotice web). daysLeft theo lịch VN, 0 = hôm nay.
    static func notice(_ status: BillingStatus, now: Date = Date()) -> (expires: Date, daysLeft: Int)? {
        guard status.pro, status.source == "web", let expires = parse(status.expiresAt) else { return nil }
        guard expires > now, expires.timeIntervalSince(now) <= Double(windowDays) * 86_400 else { return nil }
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = vietnam
        let days = max(0, cal.dateComponents([.day], from: cal.startOfDay(for: now), to: cal.startOfDay(for: expires)).day ?? 0)
        return (expires, days)
    }

    /// "hôm nay" / "ngày mai" / "sau n ngày"
    static func when(_ days: Int) -> String { days == 0 ? "hôm nay" : days == 1 ? "ngày mai" : "sau \(days) ngày" }

    static func subtitle(_ status: BillingStatus, now: Date = Date()) -> String? {
        guard let n = notice(status, now: now) else { return nil }
        let f = DateFormatter()
        f.dateFormat = "dd/MM"
        f.timeZone = vietnam
        return "Pro hết hạn \(when(n.daysLeft)) (\(f.string(from: n.expires)))"
    }

    static func parse(_ iso: String?) -> Date? {
        guard let iso else { return nil }
        let p = ISO8601DateFormatter()
        p.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return p.date(from: iso) ?? ISO8601DateFormatter().date(from: iso)
    }
}
