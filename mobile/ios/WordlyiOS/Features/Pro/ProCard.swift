import Foundation

/// Trạng thái thẻ Pro ở Tôi (spec §5.4) từ GET /api/billing/status — bản Swift của
/// web/src/lib/billing/pro-card.js, bảng ca chung design/phase2-cases.json › proCard.
struct ProCardState: Equatable {
    enum Kind: String { case free, pro, expiring, grace, expired }
    var kind: Kind
    /// dd/MM/yyyy giờ VN — hạn dùng (pro/expiring/grace)
    var until: String? = nil
    /// dd/MM/yyyy giờ VN — ngày đã hết hạn (expired)
    var on: String? = nil
    var daysLeft: Int? = nil
    var source: String? = nil

    static func from(_ status: BillingStatus?, now: Date = Date()) -> ProCardState {
        guard let status else { return .init(kind: .free) }
        let valid = { (iso: String?) in ProRenewal.parse(iso) }
        guard status.pro else {
            // lapsed_at (có cả gói web); server cũ chưa có → expires_at đã qua (Apple/quà)
            let lapsed = valid(status.lapsedAt) != nil ? status.lapsedAt
                : (valid(status.expiresAt).map { $0 <= now } ?? false) ? status.expiresAt : nil
            guard let lapsed else { return .init(kind: .free) }
            return .init(kind: .expired, on: ProDates.display(lapsed), source: status.source)
        }
        let until = valid(status.expiresAt) != nil ? ProDates.display(status.expiresAt) : nil
        if status.inGrace { return .init(kind: .grace, until: until, source: status.source) }
        if let n = ProRenewal.notice(status, now: now) {
            return .init(kind: .expiring, until: until, daysLeft: n.daysLeft, source: status.source)
        }
        return .init(kind: .pro, until: until, source: status.source)
    }
}

/// Chữ + nút thẻ Pro trên iPhone. KHÔNG nhắc web / chuyển khoản (App Store 3.1.1):
/// gia hạn trong app = mua qua Apple; Apple lỗi trừ tiền → trang quản lý gói của Apple.
struct ProCardText: Equatable {
    enum Action: Equatable {
        case upgrade, renew, manage, updatePayment
        var label: String {
            switch self {
            case .upgrade: return "Xem gói Pro"
            case .renew: return "Gia hạn Pro"
            case .manage: return "Quản lý gói"
            case .updatePayment: return "Cập nhật thanh toán"
            }
        }
    }
    var line: String
    var note: String? = nil
    var warn: String? = nil
    var action: Action? = nil

    private static func ddmm(_ d: String?) -> String { String((d ?? "").prefix(5)) }

    static func of(_ s: ProCardState) -> ProCardText {
        switch s.kind {
        case .free:
            return .init(line: "Dịch ảnh, giọng nói không giới hạn", action: .upgrade)
        case .pro:
            let line = s.until.map { "Đang dùng Pro đến \($0)" } ?? "Đang dùng Pro"
            switch s.source {
            case "app_store": return .init(line: line, note: "Gói App Store", action: .manage)
            case "gift": return .init(line: line, note: "Quà tặng từ Wordly")
            default: return .init(line: line)
            }
        case .expiring:
            return .init(line: "Đang dùng Pro đến \(s.until ?? "")",
                         warn: "Pro hết hạn \(ProRenewal.when(s.daysLeft ?? 0)) (\(ddmm(s.until)))", action: .renew)
        case .grace:
            return .init(line: "Apple chưa trừ được tiền gia hạn. Bạn vẫn dùng Pro tới \(ddmm(s.until))", action: .updatePayment)
        case .expired:
            return .init(line: "Pro đã hết hạn \(ddmm(s.on)). Dữ liệu của bạn vẫn còn nguyên", action: .renew)
        }
    }
}
