import SwiftUI

/// Bảng so sánh Free / Pro (P2, spec §5.3) — cùng số với /pro trên web:
/// design/phase2-cases.json › proCompare (ProCompareTests). Đổi hạn mức server thì sửa cả bảng ca.
enum ProCompare {
    struct Row: Equatable { let label: String; let free: String; let pro: String }

    static let rows: [Row] = [
        .init(label: "Lưu từ", free: "30 từ", pro: "Không giới hạn"),
        .init(label: "Dịch câu mỗi ngày", free: "5 câu", pro: "Không giới hạn"),
        .init(label: "Tra từ mới mỗi ngày", free: "5 từ", pro: "Không giới hạn"),
        .init(label: "Dịch bằng ảnh", free: "1 lần/ngày", pro: "Không giới hạn"),
        .init(label: "Dịch bằng giọng nói", free: "1 lần/ngày", pro: "Không giới hạn"),
        .init(label: "Khung giờ nhắc ôn", free: "1", pro: "10"),
        .init(label: "Quảng cáo", free: "Có", pro: "Không"),
        .init(label: "Theme widget", free: "7 theme", pro: "Tất cả + ảnh, màu riêng"),
    ]
}

/// Màn "Xem so sánh" mở từ paywall.
struct ProCompareView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Text("So sánh").frame(maxWidth: .infinity, alignment: .leading)
                    Text("Free").frame(width: 84, alignment: .leading)
                    CozyProBadge(small: true).frame(width: 110, alignment: .leading)
                }
                .cozyText(.body).fontWeight(.heavy)
                .padding(.horizontal, 16).padding(.vertical, 12)
                .background(Cozy.Color.butter100)
                ForEach(ProCompare.rows, id: \.label) { r in
                    Divider().overlay(Cozy.Color.line)
                    HStack(alignment: .firstTextBaseline) {
                        Text(r.label).fontWeight(.heavy).frame(maxWidth: .infinity, alignment: .leading)
                        Text(r.free).foregroundStyle(Cozy.Color.inkSoft).frame(width: 84, alignment: .leading)
                        Text(r.pro).fontWeight(.heavy).frame(width: 110, alignment: .leading)
                    }
                    .cozyText(.body)
                    .padding(.horizontal, 16).padding(.vertical, 12)
                    .accessibilityElement(children: .combine)
                }
            }
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Color.card))
            .clipShape(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous))
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY))
            .padding(20)
        }
        .screenBackground()
        .navigationTitle("Free và Pro")
        .navigationBarTitleDisplayMode(.inline)
        .accessibilityIdentifier("paywall.compare")
    }
}

/// Lợi ích Pro trong paywall (spec §5.2): dòng liên quan tới chỗ vừa chạm lên đầu — như paywallBenefits web.
enum PaywallBenefits {
    struct Item: Equatable { let key: String; let icon: WordlyIcon; let text: String }

    static let all: [Item] = [
        .init(key: "saved", icon: .kBookmark, text: "Lưu từ không giới hạn"),
        .init(key: "translate", icon: .kCamera, text: "Dịch câu, ảnh, giọng nói không giới hạn"),
        .init(key: "dictionary", icon: .kBook, text: "Tra từ điển chi tiết không giới hạn"),
        .init(key: "ads", icon: .kSparkle, text: "Không quảng cáo"),
        .init(key: "widget", icon: .kWidget, text: "Tất cả theme widget, ảnh của bạn, tuỳ chỉnh màu"),
        .init(key: "push", icon: .kBell, text: "Tối đa 10 khung giờ nhắc ôn mỗi ngày"),
    ]

    static func ordered(for reason: PaywallReason) -> [Item] {
        let key: String?
        switch reason {
        case .limit(.savedWords, _): key = "saved"
        case .limit(.advancedTranslate, _), .limit(.image, _), .limit(.voice, _): key = "translate"
        case .limit(.dictionary, _): key = "dictionary"
        case .limit(.pushSlots, _): key = "push"
        case .theme, .customStyle: key = "widget"
        case .general: key = nil
        }
        guard let key else { return all }
        return all.filter { $0.key == key } + all.filter { $0.key != key }
    }
}
