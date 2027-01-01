import SwiftUI

/// Link tới trang pháp lý trên web (Điều khoản, Chính sách) — mở trong Safari.
enum LegalLinks {
    static var terms: URL { URL(string: WordlyConfig.webBaseURL + "/terms")! }
    static var privacy: URL { URL(string: WordlyConfig.webBaseURL + "/privacy")! }

    /// "… [Điều khoản sử dụng](…) và [Chính sách quyền riêng tư](…)…" — chữ có link bấm được.
    static func sentence(_ prefix: String, suffix: String = ".") -> AttributedString {
        let md = "\(prefix) [Điều khoản sử dụng](\(terms.absoluteString)) và [Chính sách quyền riêng tư](\(privacy.absoluteString))\(suffix)"
        return (try? AttributedString(markdown: md)) ?? AttributedString(prefix)
    }
}

/// Bọc nội dung sau đăng nhập — thứ tự theo `Onboarding.screen` (bảng ca chung với web):
/// 1. Điều khoản: chưa ghi đồng ý → tự ghi (đăng nhập là đồng ý); lên phiên bản mới → màn đồng ý lại.
/// 2. Chọn mục tiêu (lát F, spec §4.1): hồ sơ chưa có `journey_goal` → màn chọn, một lần.
/// Đã đồng ý trên máy này thì vào thẳng, kiểm lại ở nền (cổng mục tiêu có thể hiện sau đó).
/// Lỗi mạng → cho vào (không khoá người dùng vì mạng), lần mở sau kiểm lại.
struct TermsGate<Content: View>: View {
    @EnvironmentObject private var authManager: AuthManager
    @ViewBuilder let content: () -> Content

    private enum Phase: Equatable { case checking, ask(Int), goal(GoalSeed), ok }
    @State private var phase: Phase?

    private static var acceptedKey: String { "wordly.terms.acceptedUser" }
    private var userId: String? { authManager.currentUser?.id.uuidString }
    private var acceptedHere: Bool {
        guard let userId else { return false }
        return UserDefaults.standard.string(forKey: Self.acceptedKey) == userId
    }

    var body: some View {
        Group {
            switch phase ?? (acceptedHere ? .ok : .checking) {
            case .checking: SplashView()
            case .ask(let version):
                TermsConsentView(version: version) { accepted(then: pendingGoal) }
                    .transition(.opacity)
            case .goal(let seed):
                GoalGateView(seed: seed) { phase = .ok }
                    .transition(.opacity)
            case .ok: content()
            }
        }
        .animation(.easeInOut(duration: 0.25), value: phase)
        .task(id: userId) { await check() }
    }

    /// Lưu "đã đồng ý trên máy này" rồi đi tiếp: còn thiếu mục tiêu thì sang cổng mục tiêu.
    private func accepted(then goal: GoalSeed?) {
        if let userId { UserDefaults.standard.set(userId, forKey: Self.acceptedKey) }
        phase = goal.map(Phase.goal) ?? .ok
    }

    @State private var pendingGoal: GoalSeed?

    private func check() async {
        guard let response = try? await APIClient.shared.fetchProfile() else {
            phase = .ok
            return
        }
        let decision = TermsConsent.decision(response)
        var goalNeeded = JourneyGoal.gateNeeded(profileLoaded: response.profile != nil, journeyGoal: response.profile?.journeyGoal)
        #if DEBUG
        if PreviewMode.isOn { goalNeeded = goalNeeded && PreviewMode.goalGate }
        #endif
        let goal = goalNeeded ? GoalSeed(response.profile) : nil
        pendingGoal = goal
        let terms: Onboarding.TermsState
        if case .ask = decision { terms = .prompt } else { terms = .ok }
        let screen = Onboarding.screen(.init(signedIn: true, introSeen: true, terms: terms, goalNeeded: goalNeeded))
        switch (screen, decision) {
        case (.terms, .ask(let version)):
            phase = .ask(version)
        case (_, .acceptSilently(let version)):
            // Đăng nhập = đồng ý → ghi lên server. Lỗi mạng → vẫn cho vào, lần mở sau ghi lại
            if (try? await APIClient.shared.acceptTerms(version: version)) != nil {
                accepted(then: goal)
            } else {
                phase = goal.map(Phase.goal) ?? .ok
            }
        default:
            accepted(then: goal)
        }
    }
}

/// Màn đồng ý lại khi Điều khoản / Chính sách lên phiên bản mới.
struct TermsConsentView: View {
    let version: Int
    let onAccepted: () -> Void

    @EnvironmentObject private var authManager: AuthManager
    @Environment(\.colorScheme) private var scheme
    @State private var isSaving = false
    @State private var error: String?
    @State private var showDecline = false
    @State private var isLeaving = false

    var body: some View {
        ZStack {
            Cozy.Color.bg.ignoresSafeArea()
            VStack(spacing: 0) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        WordlyLogo(size: 56)
                            .frame(maxWidth: .infinity)
                            .padding(.top, 24)
                        Text("Wordly cập nhật Điều khoản")
                            .font(WordlyFonts.display(28))
                            .foregroundStyle(Cozy.Color.ink)
                            .frame(maxWidth: .infinity)
                            .multilineTextAlignment(.center)
                        Text("Điều khoản sử dụng và Chính sách quyền riêng tư vừa được cập nhật. Đọc và đồng ý để dùng tiếp:")
                            .font(WordlyFonts.body(15))
                            .foregroundStyle(Cozy.Color.inkSoft)

                        VStack(alignment: .leading, spacing: 12) {
                            item("person.crop.circle.fill", "Email và tên", "để tạo và giữ tài khoản của bạn")
                            item("books.vertical.fill", "Từ đã lưu, sổ tay, lịch sử dịch", "chỉ bạn xem được, dùng để ôn tập")
                            item("bell.badge.fill", "Mã thiết bị", "chỉ khi bạn bật thông báo nhắc ôn")
                            item("hand.raised.fill", "Không bán dữ liệu", "không chia sẻ email, tên hay từ của bạn cho quảng cáo")
                        }
                        .padding(16)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Cozy.Color.card)
                        .clipShape(RoundedRectangle(cornerRadius: 16))

                        Text(LegalLinks.sentence("Đọc đầy đủ", suffix: "."))
                            .font(WordlyFonts.body(14))
                            .foregroundStyle(Cozy.Color.inkSoft)
                            .tint(Cozy.Color.leaf700)

                        if let error {
                            Text(error)
                                .font(WordlyFonts.body(13, weight: .medium))
                                .foregroundStyle(Cozy.Color.coral600)
                        }
                    }
                    .padding(.horizontal, 24)
                }

                VStack(spacing: 10) {
                    Button { Task { await accept() } } label: {
                        HStack(spacing: 8) {
                            if isSaving { ProgressView().tint(Cozy.Color.card).scaleEffect(0.85) }
                            Text("Đồng ý và tiếp tục").font(WordlyFonts.body(16, weight: .bold))
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 16)
                        .background(Cozy.Color.leaf600)
                        .foregroundStyle(Cozy.Color.card)
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                    }
                    .disabled(isSaving || isLeaving)
                    .accessibilityIdentifier("termsAccept")

                    Button("Không đồng ý") { showDecline = true }
                        .font(WordlyFonts.body(15, weight: .semibold))
                        .foregroundStyle(Cozy.Color.inkSoft)
                        .padding(.vertical, 8)
                        .disabled(isSaving || isLeaving)
                        .accessibilityIdentifier("termsDecline")
                }
                .padding(.horizontal, 24)
                .padding(.bottom, 16)
            }
        }
        .confirmationDialog("Không đồng ý thì chưa dùng được Wordly",
                            isPresented: $showDecline, titleVisibility: .visible) {
            // Lựa chọn an toàn nói rõ nó giữ lại gì: ở lại đọc điều khoản (A5)
            Button("Xem lại điều khoản") {}
            Button("Chỉ đăng xuất") { leave(delete: false) }
            Button("Xoá tài khoản và dữ liệu", role: .destructive) { leave(delete: true) }
        } message: {
            Text("Bạn có thể đăng xuất (dữ liệu vẫn giữ, lần sau đồng ý là dùng tiếp), hoặc xoá tài khoản cùng toàn bộ dữ liệu.")
        }
    }

    private func item(_ icon: String, _ title: String, _ detail: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: icon)
                .font(.system(size: 18))
                .foregroundStyle(Cozy.Color.leaf700)
                .frame(width: 24)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(WordlyFonts.body(15, weight: .bold))
                    .foregroundStyle(Cozy.Color.ink)
                Text(detail).font(WordlyFonts.body(13))
                    .foregroundStyle(Cozy.Color.inkSoft)
            }
        }
    }

    private func accept() async {
        isSaving = true
        error = nil
        defer { isSaving = false }
        do {
            try await APIClient.shared.acceptTerms(version: version)
            onAccepted()
        } catch {
            self.error = "Không lưu được, kiểm tra mạng rồi thử lại."
        }
    }

    private func leave(delete: Bool) {
        isLeaving = true
        Task {
            if delete {
                do { try await authManager.deleteAccount() } catch {
                    self.error = "Chưa xoá được tài khoản, thử lại."
                    isLeaving = false
                }
            } else {
                await authManager.signOut()
            }
        }
    }
}
