import SwiftUI

/// Paywall Wordly Pro Cozy (spec 2026-12-28 §5.2; App Store 3.1.1 / 3.1.2): linh vật nói đúng chỗ
/// vừa bị khoá, lợi ích liên quan lên đầu, hai thẻ gói (năm chọn sẵn). Giá gia hạn (Apple trả về) là
/// chữ to nhất, quy ra tháng chỉ là dòng phụ nhỏ; nói rõ tự gia hạn + cách huỷ; có Khôi phục,
/// Điều khoản, Quyền riêng tư. Đang Pro → chế độ quản lý, không có nút mua (không bao giờ trả hai lần).
/// Mua xong → màn ăn mừng trong sheet.
struct PaywallView: View {
    let reason: PaywallReason
    @ObservedObject var store: ProStore = .shared
    @Environment(\.dismiss) private var dismiss
    @State private var selected = "wordly.pro.yearly"
    @State private var busy = false
    @State private var celebrating = false

    var body: some View {
        NavigationStack {
            Group {
                if celebrating {
                    ProCelebrationView { dismiss() }
                } else {
                    ScrollView {
                        VStack(alignment: .leading, spacing: 18) {
                            header
                            if store.mode == .manage { manage } else { purchase }
                            footer
                        }
                        .padding(.horizontal, 20).padding(.top, 4).padding(.bottom, 24)
                    }
                }
            }
            .screenBackground()
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    CozyIconButton(.kClose, label: "Đóng", size: 40, iconSize: 20) { dismiss() }
                }
            }
            // Kiểm lại giao dịch trên máy trước — người đã trả không bao giờ thấy nút mua
            .task {
                await store.refreshLocal()
                if store.plans.isEmpty { await store.loadPlans() }
                await store.refreshStatus()
            }
            .alert(store.message ?? "", isPresented: Binding(get: { store.message != nil }, set: { if !$0 { store.message = nil } })) {
                Button("OK", role: .cancel) {}
            }
        }
    }

    // MARK: Đầu trang

    private var header: some View {
        VStack(alignment: .leading, spacing: 14) {
            SpeechBubble(character: .cMochiCheer) {
                Text(store.mode == .manage ? "Bạn đang dùng Wordly Pro rồi nha!" : reason.headline)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityIdentifier("paywall.headline")
            }
            if store.mode == .purchase && reason.offersUnsaveHint {
                Text("Từ đã lưu vẫn giữ nguyên. Bạn có thể bỏ lưu bớt từ đã thuộc để lưu từ mới.")
                    .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
            }
            VStack(alignment: .leading, spacing: 10) {
                ForEach(PaywallBenefits.ordered(for: reason), id: \.key) { b in
                    HStack(spacing: 12) {
                        CozyIcon(icon: b.icon, size: 28)
                        Text(b.text).cozyText(.body).foregroundStyle(Cozy.Color.ink)
                        Spacer(minLength: 0)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
    }

    // MARK: Mua

    private var purchase: some View {
        VStack(spacing: 12) {
            if store.plans.isEmpty {
                ProgressView().padding(.vertical, 24).frame(maxWidth: .infinity)
            }
            HStack(alignment: .top, spacing: 12) {
                ForEach(store.plans.sorted { $0.period == .year && $1.period != .year }) { plan in planCard(plan) }
            }

            Button {
                guard let plan = store.plans.first(where: { $0.id == selected }), !busy else { return }
                busy = true
                Task {
                    let outcome = await store.purchase(plan)
                    busy = false
                    switch outcome {
                    case .purchased: celebrating = true
                    case .pending: store.message = "Giao dịch đang chờ duyệt. Wordly Pro sẽ mở khi Apple xác nhận — bạn chưa bị trừ tiền."
                    case .failed(let m): store.message = m
                    case .cancelled: break
                    }
                }
            } label: { Text("Tiếp tục") }
            .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true, loading: busy))
            .disabled(store.plans.isEmpty || busy)
            .accessibilityIdentifier("paywall.continue")

            Text(disclosure)
                .font(.cozy("nunito", weight: 600, size: 12, relativeTo: .caption))
                .foregroundStyle(Cozy.Color.inkSoft)
                .multilineTextAlignment(.center)

            NavigationLink { ProCompareView() } label: {
                Text("Xem so sánh Free và Pro").cozyText(.body).fontWeight(.heavy).foregroundStyle(Cozy.Color.leaf700)
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("paywall.compareLink")
        }
    }

    private func planCard(_ plan: PaywallPlan) -> some View {
        let on = plan.id == selected
        let year = plan.period == .year
        return Button { selected = plan.id } label: {
            VStack(alignment: .leading, spacing: 4) {
                Text(year ? "Gói năm" : "Gói tháng").cozyText(.body).fontWeight(.heavy)
                // Giá gia hạn — chữ to nhất trên thẻ
                Text(plan.displayPrice).cozyText(.title2).minimumScaleFactor(0.8).lineLimit(1)
                Text(year ? "mỗi năm" : "mỗi tháng").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                if year {
                    Text("≈ \(Self.vnd(PaywallPricing.perMonth(yearly: plan.price)))/tháng")
                        .font(.cozy("nunito", weight: 700, size: 12, relativeTo: .caption))
                        .foregroundStyle(Cozy.Color.inkSoft)
                }
            }
            .padding(.horizontal, 12).padding(.top, year && saving != nil ? 18 : 12).padding(.bottom, 12)
            .frame(maxWidth: .infinity, minHeight: 124, alignment: .topLeading)
            .foregroundStyle(Cozy.Color.ink)
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(on ? Cozy.Color.butter100 : Cozy.Color.card))
            .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).strokeBorder(on ? Cozy.Color.butter600 : .clear, lineWidth: 3))
            .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
                .fill(on ? Cozy.Color.butter600 : Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY))
            .overlay(alignment: .topTrailing) {
                if year, let saving {
                    Text("Tiết kiệm \(saving)%")
                        .font(.cozy("nunito", weight: 800, size: 11, relativeTo: .caption2))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 8).padding(.vertical, 2)
                        .background(Capsule().fill(Cozy.Color.coral600))
                        .offset(x: -8, y: -9)
                }
            }
            .padding(.top, 9).padding(.bottom, Cozy.Shadow.cardY)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier("paywall.plan.\(year ? "yearly" : "monthly")")
    }

    private var saving: Int? {
        guard let m = store.plans.first(where: { $0.period == .month }),
              let y = store.plans.first(where: { $0.period == .year }) else { return nil }
        let p = PaywallPricing.savingPercent(monthly: m.price, yearly: y.price)
        return p > 0 ? p : nil
    }

    private var disclosure: String {
        let plan = store.plans.first { $0.id == selected }
        let price = plan.map { "\($0.displayPrice) mỗi \($0.period == .year ? "năm" : "tháng")" } ?? "theo gói đã chọn"
        return "Thanh toán qua tài khoản Apple khi xác nhận mua. Gói tự gia hạn \(price) trừ khi bạn huỷ ít nhất 24 giờ trước khi hết kỳ. Huỷ bất cứ lúc nào trong Cài đặt › Apple ID › Đăng ký."
    }

    static func vnd(_ v: Decimal) -> String {
        let f = NumberFormatter()
        f.numberStyle = .decimal
        f.groupingSeparator = "."
        f.maximumFractionDigits = 0
        return (f.string(from: NSDecimalNumber(decimal: v)) ?? "\(v)") + " ₫"
    }

    // MARK: Đang Pro — quản lý

    private var manage: some View {
        VStack(spacing: 12) {
            if let until = ProDates.display(store.status.expiresAt) {
                Text(store.status.inGrace ? "Apple đang thử thanh toán lại — Pro vẫn mở đến \(until)." : "Gói của bạn có hiệu lực đến \(until).")
                    .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            Button("Quản lý gói (đổi / huỷ)") { Task { await store.manageSubscriptions() } }
                .buttonStyle(CozyButtonStyle(tone: .white, block: true))
        }
    }

    // MARK: Chân trang — bắt buộc theo App Store

    private var footer: some View {
        HStack(spacing: 16) {
            Button("Khôi phục giao dịch") { Task { await store.restore() } }
                .accessibilityIdentifier("paywall.restore")
            Link("Điều khoản", destination: LegalLinks.terms)
            Link("Quyền riêng tư", destination: LegalLinks.privacy)
        }
        .font(.cozy("nunito", weight: 700, size: 13, relativeTo: .footnote))
        .foregroundStyle(Cozy.Color.inkSoft)
        .frame(maxWidth: .infinity)
    }
}

/// Màn ăn mừng sau khi mua (spec §5.4): Mochi reo + hoa giấy (tắt khi Giảm chuyển động).
struct ProCelebrationView: View {
    let done: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ObservedObject private var store = ProStore.shared
    @State private var fall = false

    private static let colors: [Color] = [Cozy.Color.butter, Cozy.Color.coral, Cozy.Color.mint, Cozy.Color.sky, Cozy.Color.lilac, Cozy.Color.leaf]

    var body: some View {
        ZStack(alignment: .top) {
            if !reduceMotion { confetti }
            VStack(spacing: 14) {
                CozyIcon(icon: .cMochiCheer, size: 120)
                Text("Chào mừng tới Wordly Pro!").cozyText(.title1).multilineTextAlignment(.center)
                    .accessibilityIdentifier("pro.celebrate")
                Text(ProDates.display(store.status.expiresAt).map { "Pro có hiệu lực đến \($0)." } ?? "Pro đã mở, dùng được ngay.")
                    .cozyText(.body).foregroundStyle(Cozy.Color.inkSoft).multilineTextAlignment(.center)
                Button("Bắt đầu học", action: done)
                    .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
            }
            .padding(24)
            .padding(.top, 40)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }

    // Rơi một lần (không lặp) — app vẫn về trạng thái nghỉ cho UI test
    private var confetti: some View {
        GeometryReader { geo in
            ForEach(0..<24, id: \.self) { i in piece(i, size: geo.size) }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .onAppear { fall = true }
    }

    private func piece(_ i: Int, size: CGSize) -> some View {
        let turn: Double = Double(i * 67) + (fall ? 540 : 0)
        let x: CGFloat = size.width * CGFloat((i * 41) % 100) / 100
        let y: CGFloat = fall ? size.height + 20 : -20
        let delay: Double = Double(i % 8) * 0.12
        return RoundedRectangle(cornerRadius: 3)
            .fill(Self.colors[i % Self.colors.count])
            .frame(width: 8, height: 14)
            .rotationEffect(.degrees(turn))
            .position(x: x, y: y)
            .opacity(fall ? 0 : 1)
            .animation(.easeIn(duration: 2.4).delay(delay), value: fall)
    }
}

/// Huy hiệu "Pro" — dùng cạnh tính năng bị khoá để khoe.
/// Huy hiệu Pro Cozy (nền bơ, chữ ink); `locked` thêm ổ khoá = "cần Pro".
struct ProBadge: View {
    var large = false
    var locked = false

    var body: some View {
        HStack(spacing: 2) {
            CozyIcon(icon: locked ? .kLock : .kPro, size: large ? 22 : 18)
            Text("Pro")
        }
        .font(.cozy("baloo", weight: 800, size: large ? 14 : 12, relativeTo: .caption))
        .foregroundStyle(Cozy.Color.ink)
        .padding(.leading, 2)
        .padding(.trailing, large ? 10 : 8)
        .padding(.vertical, 1)
        .background(Capsule().fill(Cozy.Color.butter))
        .background(Capsule().fill(Cozy.Color.butter600).offset(y: 2))
        .padding(.bottom, 2)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(locked ? "Cần Wordly Pro" : "Wordly Pro")
    }
}

enum ProDates {
    /// "2027-01-01T00:00:00Z" → "01/01/2027"
    static func display(_ iso: String?) -> String? {
        guard let iso else { return nil }
        let p = ISO8601DateFormatter()
        p.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let date = p.date(from: iso) ?? ISO8601DateFormatter().date(from: iso)
        guard let date else { return nil }
        let f = DateFormatter()
        f.dateFormat = "dd/MM/yyyy"
        f.timeZone = TimeZone(identifier: "Asia/Ho_Chi_Minh")
        return f.string(from: date)
    }
}

/// Dòng bộ đếm luôn thấy ("Còn 3/5 lượt …") — chạm để xem Pro.
struct ProCounterLine: View {
    let text: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 6) {
                Text(text).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                ProBadge()
                Spacer(minLength: 0)
            }
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("pro.counter")
    }
}
