import SwiftUI
import UserNotifications

/// Thông báo đẩy nhắc ôn từ — cùng form lịch với Email; bật công tắc thì xin
/// quyền iOS, bị từ chối thì công tắc về tắt + nút mở Cài đặt.
struct PushSettingsView: View {
    @StateObject private var vm = ReminderSettingsViewModel()
    @State private var status: UNAuthorizationStatus = .notDetermined
    @Environment(\.openURL) private var openURL
    @ObservedObject private var source = WordSourceStore.shared

    /// Có Firebase (GoogleService-Info.plist) — màn xem trước Debug coi như có.
    private var available: Bool {
        #if DEBUG
        if PreviewMode.isOn { return true }
        #endif
        return PushManager.shared.isAvailable
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if !available {
                    MeGroup(nil) {
                        Text("Bản cài này chưa hỗ trợ thông báo.").cozyText(.body).foregroundStyle(Cozy.Color.inkSoft).cozyRow()
                    }
                } else {
                    if status == .denied {
                        MeGroup(nil) {
                            VStack(alignment: .leading, spacing: 10) {
                                HStack(spacing: 8) {
                                    CozyIcon(icon: .kWarning, size: 28)
                                    Text("Thông báo đang bị tắt trong Cài đặt iOS").cozyText(.body)
                                }
                                Button("Mở Cài đặt") {
                                    if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
                                }
                                .buttonStyle(CozyButtonStyle(tone: .white))
                            }
                            .cozyRow()
                        }
                    }
                    switch vm.state {
                    case .idle, .loading:
                        LoadingStateView()
                    case .failed(let m):
                        ErrorStateView(message: m) { Task { await vm.load() } }
                    case .loaded:
                        ReminderSettingsForm(vm: vm, toggleTitle: "Nhắc ôn từ",
                                             toggleSubtitle: "Mỗi thông báo nhắc một từ, bấm vào để xem ngay",
                                             onToggle: { on in if on { Task { await askPermission() } } })
                        MeGroup("Cách hoạt động", footer: "Thay đổi được lưu ngay.") {
                            howRow(.kBell, "Mỗi lần nhắc một từ, chạm thông báo để mở đúng từ đó.")
                            howRow(.kRefresh, "Ưu tiên từ lâu chưa gặp và từ ghim; không trùng từ đang trên widget.")
                            howRow(.kSparkle, "Chưa lưu từ nào thì nhắc từ mới trong kho.")
                            NavigationLink { WordSourceView() } label: { MeRowLabel(.kBook, "Nguồn từ", source.summary) }
                                .buttonStyle(.plain)
                        }
                    }
                }
            }
            .padding(16)
        }
        .screenBackground()
        .navigationTitle("Thông báo nhắc ôn")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .toast($vm.toast)
        // Tự lưu (spec 2026-10-15 §5.4) — bỏ nút "Lưu cài đặt"
        .onChange(of: vm.prefs) { _, _ in vm.scheduleAutosave() }
        .task {
            status = await PushManager.shared.authorizationStatus()
            if case .idle = vm.state { await vm.load() }
        }
    }

    private func howRow(_ icon: WordlyIcon, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            CozyIcon(icon: icon, size: 28)
            Text(text).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
        }
        .cozyRow()
    }

    /// Người dùng vừa bật công tắc → hộp thoại quyền iOS; từ chối → công tắc về tắt.
    private func askPermission() async {
        guard status != .authorized, available else { return }
        let granted = await PushManager.shared.requestPermission()
        status = await PushManager.shared.authorizationStatus()
        if !granted { vm.prefs.enabled = false }
    }
}
