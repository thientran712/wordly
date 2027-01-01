import SwiftUI

// Tab Cá nhân: hồ sơ & cài đặt — gom các mục của web (/profile) + cài đặt
// riêng của app (widget màn hình khoá, giao diện).
struct ProfileView: View {
    @StateObject private var vm = ProfileViewModel()
    @EnvironmentObject var authManager: AuthManager
    @ObservedObject private var wordSource = WordSourceStore.shared
    @State private var showChangePassword = false
    @State private var confirmSignOut = false
    @State private var pushSummary = ""
    @State private var confirmDelete = false
    @State private var isDeleting = false
    @State private var deleteError: String?
    @State private var isExporting = false
    @State private var exportError: String?
    @State private var exportFile: ExportFile?
    @ObservedObject private var pro = ProStore.shared
    @ObservedObject private var ads = AdsManager.shared
    @ObservedObject private var adsCenter = AdsCenter.shared

    /// Xoá tài khoản không huỷ gói Apple → cảnh báo trước (spec Pro §9.4)
    private var warnSubscription: Bool { ProAccess.warnBeforeDelete(status: pro.status, localEntitled: pro.localEntitled) }

    @State private var showGoal = false
    @AppStorage(TTSVoice.storageKey) private var voiceRaw = TTSVoice.us.rawValue

    private var card: MeLogic.Card {
        MeLogic.idCard(name: vm.name, email: vm.email, skill: vm.isLoading ? nil : vm.skillLevel,
                       journeyGoal: vm.journeyGoal, learningGoal: vm.learningGoal)
    }

    // ⑩ Tôi (spec §4.5, plan Phase 2 lát D): danh thiếp → Mục tiêu → Wordly Pro → Học & nhắc →
    // Tài khoản → Thông tin → Xoá tài khoản. Chức năng, câu chữ cảnh báo và id giữ như bản cũ.
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    // Cả thẻ là lối vào "Hồ sơ học tập" (sửa tên) — bút ở góc là gợi ý
                    NavigationLink { EditProfileView(vm: vm) } label: { MeIdCard(card: card, email: vm.email, isPro: pro.isPro) }
                        .buttonStyle(.plain)
                        .accessibilityLabel("\(card.name), \(vm.email), sửa hồ sơ")

                    MeGroup("Mục tiêu") {
                        MeRow(.kTarget, "Mục tiêu học", MeLogic.goalSummary(skill: vm.skillLevel, journeyGoal: vm.journeyGoal, learningGoal: vm.learningGoal)) { showGoal = true }
                            .accessibilityIdentifier("entryGoal")
                    }

                    // Hiện khi App Store đã có gói để bán (người duyệt Apple phải tìm thấy được — 2.1),
                    // hoặc đang Pro / server đang chặn
                    if pro.isPro || pro.status.enforced || !pro.plans.isEmpty {
                        proCard
                    }

                    MeGroup("Học & nhắc") {
                        NavigationLink { PushSettingsView() } label: { MeRowLabel(.kBell, "Thông báo nhắc ôn", pushSummary) }
                            .buttonStyle(.plain)
                            .accessibilityIdentifier("entryPush")
                        NavigationLink { WordSourceView() } label: { MeRowLabel(.kBook, "Nguồn từ", wordSource.summary) }
                            .buttonStyle(.plain)
                            .accessibilityIdentifier("entryWordSource")
                        NavigationLink { WidgetSettingsView() } label: { MeRowLabel(.kWidget, "Widget", "Màn hình khoá & màn hình chính") }
                            .buttonStyle(.plain)
                            .accessibilityIdentifier("entryWidget")
                        voiceRow
                    }

                    MeGroup("Tài khoản", footer: providerLabel) {
                        if vm.authProvider == "email" {
                            MeRow(.kLock, "Đổi mật khẩu", nil) { showChangePassword = true }
                        }
                        // Quyền nhận bản sao dữ liệu (Luật BVDLCN) — JSON → bảng chia sẻ
                        MeRow(.kShare, "Tải dữ liệu của tôi", exportError ?? "Tệp JSON gồm mọi dữ liệu Wordly lưu về bạn", busy: isExporting) {
                            Task { await exportData() }
                        }
                        .disabled(isExporting)
                        .accessibilityIdentifier("entryExportData")
                        MeRow(.kLogout, "Đăng xuất", nil) { confirmSignOut = true }
                    }

                    MeGroup("Thông tin") {
                        Link(destination: webURL("/terms")) { MeRowLabel(.kBook, "Điều khoản sử dụng", nil) }
                            .buttonStyle(.plain)
                        Link(destination: webURL("/privacy")) { MeRowLabel(.kLock, "Chính sách quyền riêng tư", nil) }
                            .buttonStyle(.plain)
                        // GDPR / luật tiểu bang Mỹ: đổi lựa chọn đồng ý quảng cáo — chỉ người dùng cần mới thấy
                        if AdsPolicy.showsPrivacyOptions(adsEnabled: adsCenter.config.enabled, required: ads.privacyOptionsRequired) {
                            MeRow(.kSettings, "Tuỳ chọn quyền riêng tư quảng cáo", nil) { Task { await ads.presentPrivacyOptions() } }
                                .accessibilityIdentifier("entryAdPrivacy")
                        }
                        Link(destination: webURL("/support")) { MeRowLabel(.kChat, "Hỗ trợ & liên hệ", nil) }
                            .buttonStyle(.plain)
                    }

                    // Hành động không hoàn tác: nhóm riêng, cuối trang, chữ đỏ
                    VStack(spacing: 8) {
                        MeGroup(nil) {
                            MeRow(.kTrash, "Xoá tài khoản", nil, danger: true, busy: isDeleting) { confirmDelete = true }
                                .disabled(isDeleting)
                        }
                        if let deleteError {
                            Text(deleteError).cozyText(.bodySoft).foregroundStyle(Cozy.Color.coral600)
                        }
                        Text("Wordly \(appVersion)").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                            .frame(maxWidth: .infinity)
                    }
                }
                .padding(16)
            }
            .background(Cozy.Color.bg.ignoresSafeArea())
            .toolbar(.hidden, for: .navigationBar)
            .task {
                await vm.fetchProfile()
                if let p = try? await APIClient.shared.fetchPushPreferences() {
                    pushSummary = ReminderScheduleLogic.summary(p)
                } else {
                    pushSummary = "Đang tắt"
                }
            }
            .sheet(isPresented: $showGoal) {
                GoalPickerSheet(vm: vm)
            }
            .sheet(isPresented: $showChangePassword) { ChangePasswordView() }
            .sheet(item: $exportFile) { file in ShareSheet(items: [file.url]) }
            .alert("Đăng xuất khỏi Wordly?", isPresented: $confirmSignOut) {
                Button("Huỷ", role: .cancel) {}
                Button("Đăng xuất", role: .destructive) { Task { await authManager.signOut() } }
            } message: {
                Text("Bạn cần đăng nhập lại để tiếp tục học.")
            }
            .alert("Xoá vĩnh viễn tài khoản?", isPresented: $confirmDelete) {
                Button("Huỷ", role: .cancel) {}
                if warnSubscription {
                    Button("Quản lý gói trước") { Task { await pro.manageSubscriptions() } }
                }
                Button("Xoá tài khoản", role: .destructive) {
                    Task {
                        isDeleting = true
                        deleteError = nil
                        do {
                            try await authManager.deleteAccount()
                        } catch where AccountDeletion.isCancellation(error) {
                            // Tự đóng sheet Apple — không xoá, không báo lỗi
                        } catch {
                            deleteError = "Không xoá được tài khoản, thử lại sau."
                        }
                        isDeleting = false
                    }
                }
            } message: {
                if warnSubscription {
                    Text("Bạn đang có gói Wordly Pro. Xoá tài khoản KHÔNG tự huỷ gói trên App Store — hãy huỷ gói trước để không bị trừ tiền kỳ sau. Toàn bộ dữ liệu sẽ bị xoá và không khôi phục được.")
                } else if authManager.isAppleUser {
                    Text("Toàn bộ từ đã lưu, lịch sử dịch, sổ tay và cài đặt nhắc học sẽ bị xoá và không khôi phục được. Bạn sẽ xác nhận với Apple một lần nữa.")
                } else {
                    Text("Toàn bộ từ đã lưu, lịch sử dịch, sổ tay và cài đặt nhắc học sẽ bị xoá và không khôi phục được.")
                }
            }
        }
    }

    /// Thẻ Pro (spec §5.5): free / đang Pro (+ nguồn gói) / sắp hết / Apple lỗi trừ tiền / đã hết hạn.
    /// Đã mua trên máy nhưng server chưa kịp ghi nhận → coi như đang Pro.
    private var proState: ProCardState {
        let s = ProCardState.from(pro.status)
        return pro.isPro && (s.kind == .free || s.kind == .expired) ? .init(kind: .pro, source: "app_store") : s
    }

    @ViewBuilder private var proCard: some View {
        let state = proState
        let text = ProCardText.of(state)
        let alert = state.kind == .grace || state.kind == .expired
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                CozyIcon(icon: alert ? .kWarning : .kCrown, size: 40)
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) { Text("Wordly Pro").cozyText(.title3); CozyProBadge(small: true) }
                    Text(text.line).cozyText(.bodySoft).foregroundStyle(alert ? Cozy.Color.ink : Cozy.Color.inkSoft)
                        .fixedSize(horizontal: false, vertical: true)
                        .accessibilityIdentifier("profile.pro.line")
                    if let note = text.note {
                        Text(note).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    }
                    if let warn = text.warn {
                        Text(warn).cozyText(.bodySoft).fontWeight(.heavy).foregroundStyle(Cozy.Color.coral600)
                    }
                }
                Spacer(minLength: 0)
                if text.action == .manage {
                    Button(ProCardText.Action.manage.label) { Task { await pro.manageSubscriptions() } }
                        .cozyText(.body).fontWeight(.heavy).foregroundStyle(Cozy.Color.leaf700)
                        .buttonStyle(.plain)
                        .accessibilityIdentifier("profile.pro")
                }
            }
            if let action = text.action, action != .manage {
                Button(action.label) {
                    if action == .updatePayment { Task { await pro.manageSubscriptions() } } else { pro.present(.general) }
                }
                .buttonStyle(CozyButtonStyle(tone: .butter, block: true))
                .accessibilityIdentifier("profile.pro")
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundStyle(Cozy.Color.ink)
        .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous)
            .fill(state.kind == .pro ? Cozy.Color.card : alert ? Cozy.Color.coral100 : Cozy.Color.butter100))
        .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY))
        .padding(.bottom, Cozy.Shadow.cardY)
    }

    /// Giọng đọc mặc định US/UK (★ spec §4.5) — lưu ở máy, dùng cho mọi nút phát tiếng Anh.
    private var voiceRow: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 12) {
                CozyIcon(icon: .kSpeaker, size: 32)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Giọng đọc mặc định").cozyText(.body).fontWeight(.heavy)
                    Text("Cho mọi nút phát tiếng Anh").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }
            }
            HStack(spacing: 4) {
                ForEach(TTSVoice.allCases) { v in
                    let on = TTSVoice(stored: voiceRaw) == v
                    Button { voiceRaw = v.rawValue } label: {
                        HStack(spacing: 6) {
                            CozyIcon(icon: v == .us ? .fUs : .fUk, size: 22)
                            Text(v.label).lineLimit(1)
                        }
                        .font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
                        .foregroundStyle(on ? Cozy.Color.ink : Cozy.Color.inkSoft)
                        .frame(maxWidth: .infinity, minHeight: 40)
                        .background(Capsule().fill(on ? Cozy.Color.card : .clear))
                        .background(Capsule().fill(on ? Cozy.Shadow.chipColor : .clear).offset(y: 2))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(v.label)
                    .accessibilityAddTraits(on ? .isSelected : [])
                    .accessibilityIdentifier("voice.\(v.rawValue)")
                }
            }
            .padding(4)
            .background(Capsule().fill(Cozy.Color.line))
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
    }

    private func exportData() async {
        isExporting = true
        exportError = nil
        defer { isExporting = false }
        do {
            let data = try await APIClient.shared.exportAccountData()
            exportFile = ExportFile(url: try AccountExport.writeFile(data))
        } catch let e as APIError {
            exportError = e.serverMessage ?? "Không tải được dữ liệu, thử lại sau."
        } catch {
            exportError = "Không tải được dữ liệu, thử lại sau."
        }
    }

    private var appVersion: String {
        let v = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        let b = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? ""
        return "\(v) (\(b))"
    }

    private func webURL(_ path: String) -> URL {
        URL(string: WordlyConfig.webBaseURL + path)!
    }

    private var providerLabel: String {
        switch vm.authProvider {
        case "google": return "Đăng nhập bằng Google"
        case "apple": return "Đăng nhập bằng Apple"
        default: return "Đăng nhập bằng email"
        }
    }
}

struct ChangePasswordView: View {
    @EnvironmentObject var authManager: AuthManager
    @Environment(\.colorScheme) var scheme
    @Environment(\.dismiss) var dismiss
    @State private var newPassword = ""
    @State private var confirmPassword = ""
    @State private var showPw = false
    @State private var isLoading = false
    @State private var success = false
    @State private var error: String?

    var body: some View {
        NavigationStack {
            ZStack {
                WordlyColors.bg(scheme: scheme).ignoresSafeArea()
                VStack(spacing: 24) {
                    if success {
                        VStack(spacing: 16) {
                            Image(systemName: "checkmark.circle.fill")
                                .font(WordlyFonts.body(56))
                                .foregroundStyle(WordlyColors.electric)
                            Text("Mật khẩu đã được cập nhật!")
                                .font(WordlyFonts.body(18, weight: .bold))
                                .foregroundStyle(WordlyColors.electric)
                        }
                        .padding(.top, 60)
                    } else {
                        VStack(spacing: 16) {
                            WordlySecureField(label: "Mật khẩu mới", placeholder: "Tối thiểu \(ResetPasswordLogic.minPasswordLength) ký tự",
                                             text: $newPassword, show: $showPw)
                            WordlySecureField(label: "Xác nhận mật khẩu", placeholder: "Nhập lại mật khẩu",
                                             text: $confirmPassword, show: $showPw)
                            if let err = error {
                                Text(err).font(WordlyFonts.body(13)).foregroundStyle(WordlyColors.error)
                                    .padding(.horizontal, 12).padding(.vertical, 8)
                                    .background(WordlyColors.errorSoft).clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            HStack(spacing: 12) {
                                Button("Huỷ") { dismiss() }
                                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                                    .background(WordlyColors.hoverBG)
                                    .foregroundStyle(WordlyColors.inkSoft(scheme: scheme))
                                    .clipShape(RoundedRectangle(cornerRadius: 14))
                                Button { Task { await changePassword() } } label: {
                                    HStack { if isLoading { ProgressView().scaleEffect(0.8).tint(WordlyColors.onElectric) }; Text(isLoading ? "Đang lưu..." : "Lưu") }
                                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                                        .background(WordlyColors.electric).foregroundStyle(WordlyColors.onElectric)
                                        .font(WordlyFonts.body(15, weight: .bold))
                                        .clipShape(RoundedRectangle(cornerRadius: 14))
                                }
                                .disabled(isLoading)
                            }
                        }
                        .padding(.horizontal, 24)
                        .padding(.top, 16)
                    }
                    Spacer()
                }
            }
            .navigationTitle("Đổi mật khẩu")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Đóng") { dismiss() }.foregroundStyle(WordlyColors.inkSoft(scheme: scheme))
                }
            }
        }
    }

    private func changePassword() async {
        error = nil
        guard newPassword.count >= ResetPasswordLogic.minPasswordLength else { error = "Mật khẩu phải có ít nhất \(ResetPasswordLogic.minPasswordLength) ký tự"; return }
        guard newPassword == confirmPassword else { error = "Mật khẩu xác nhận không khớp"; return }
        isLoading = true
        do {
            try await authManager.changePassword(newPassword: newPassword)
            success = true
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            dismiss()
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }
}

// MARK: - ViewModel
@MainActor
final class ProfileViewModel: ObservableObject {
    @Published var name = ""
    @Published var email = ""
    @Published var authProvider = "email"
    @Published var skillLevel = "B1"
    @Published var learningGoal = "daily"
    @Published var journeyGoal: String?
    @Published var isLoading = true
    @Published var isSaving = false

    static let levels = ["A1", "A2", "B1", "B2", "C1", "C2"]
    static let goals: [(String, String)] = [
        ("daily", "💬 Giao tiếp hàng ngày"), ("toeic", "📊 TOEIC"), ("ielts", "🎓 IELTS"),
        ("business", "💼 Kinh doanh"), ("travel", "✈️ Du lịch"),
    ]

    /// "Trình độ B1 · 🎓 IELTS" — dòng tóm tắt dưới tên ở đầu trang Cá nhân.
    var learningSummary: String {
        let level = VocabCatalog.levelLabels[skillLevel] ?? skillLevel
        let goal = Self.goals.first { $0.0 == learningGoal }?.1 ?? learningGoal
        return "\(level) · \(goal)"
    }

    func fetchProfile() async {
        isLoading = true
        do {
            let resp = try await APIClient.shared.fetchProfile()
            email = resp.email ?? ""
            authProvider = resp.authProvider ?? "email"
            name = resp.profile?.name ?? ""
            skillLevel = resp.profile?.skillLevel ?? "B1"
            learningGoal = resp.profile?.learningGoal ?? "daily"
            journeyGoal = resp.profile?.journeyGoal
        } catch {}
        isLoading = false
    }

    /// Chọn mục tiêu (Tôi → Mục tiêu): ghi journey_goal + skill_level khi mức trình độ đổi.
    func saveGoal(_ goal: JourneyGoal, comfort: ComfortLevel?) async -> Bool {
        isSaving = true
        defer { isSaving = false }
        let skill = ComfortLevel.skillToSave(current: skillLevel, chosen: comfort)
        do {
            _ = try await APIClient.shared.updateProfile(name: nil, skillLevel: skill, learningGoal: nil, journeyGoal: goal.rawValue)
            journeyGoal = goal.rawValue
            if let skill {
                skillLevel = skill
                Task { await WidgetSync.refreshBank() }
            }
            return true
        } catch {
            return false
        }
    }

    /// Ghi hồ sơ; chỉ cập nhật trạng thái hiển thị khi server lưu thành công.
    func save(name: String, skillLevel: String, learningGoal: String) async -> Bool {
        isSaving = true
        defer { isSaving = false }
        do {
            _ = try await APIClient.shared.updateProfile(
                name: name.isEmpty ? nil : name,
                skillLevel: skillLevel,
                learningGoal: learningGoal
            )
            self.name = name
            self.skillLevel = skillLevel
            self.learningGoal = learningGoal
            // Đổi trình độ → widget đổi lô từ kho theo trình độ mới
            Task { await WidgetSync.refreshBank() }
            return true
        } catch {
            return false
        }
    }
}

/// Tệp xuất dữ liệu để mở bảng chia sẻ (sheet(item:) cần Identifiable).
private struct ExportFile: Identifiable {
    let url: URL
    var id: URL { url }
}

/// Bảng chia sẻ hệ thống (Lưu vào Tệp, AirDrop, Mail…) cho tệp đã có sẵn.
private struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ vc: UIActivityViewController, context: Context) {}
}
