import SwiftUI

struct ContentView: View {
    @EnvironmentObject var authManager: AuthManager
    @ObservedObject private var onboarding = OnboardingCenter.shared
    @ObservedObject private var updateGate = AppUpdateGate.shared
    @ObservedObject private var network = NetworkMonitor.shared
    @State private var loginStartsWithSignup = false

    var body: some View {
        Group {
            #if DEBUG
            if PreviewMode.showsDesignCatalog {
                // Màn xem thử UI Cozy: không cần đăng nhập/Điều khoản
                CozyDesignCatalogView()
            } else {
                appBody
            }
            #else
            appBody
            #endif
        }
        .animation(.easeInOut(duration: 0.3), value: authManager.isAuthenticated)
        .animation(.easeInOut(duration: 0.3), value: authManager.isLoading)
        // Mất mạng → banner trên cùng mọi màn (NetworkMonitor)
        .safeAreaInset(edge: .top, spacing: 0) { OfflineBanner() }
        .animation(.easeInOut(duration: 0.25), value: network.isOnline)
        .task { await updateGate.check() }
    }

    @ViewBuilder private var appBody: some View {
        Group {
            if updateGate.required {
                ForceUpdateView()
            } else if authManager.isLoading {
                SplashView()
            } else if authManager.isAuthenticated {
                TermsGate {
                    #if DEBUG
                    if let screen = PreviewMode.screen {
                        PreviewScreenHost(screen: screen)
                    } else {
                        MainTabView()
                    }
                    #else
                    MainTabView()
                    #endif
                }
            } else if !onboarding.flowSeen {
                // Cài mới: onboarding 4 màn bắt buộc trước màn đăng nhập
                OnboardingFlowView { choice in
                    loginStartsWithSignup = choice == .signup
                    onboarding.markFlowSeen()
                }
            } else {
                LoginView(startWithSignup: loginStartsWithSignup)
            }
        }
    }
}

struct SplashView: View {
    var body: some View {
        ZStack {
            Color(WordlyColors.background).ignoresSafeArea()
            VStack(spacing: 16) {
                // Logo đặt thẳng, không khung gradient → nền xanh liền một màu
                WordlyLogo(size: 88)
                    .shadow(color: WordlyColors.logoGreen.opacity(0.35), radius: 16, y: 6)
                Text("Wordly")
                    .font(WordlyFonts.display(40))
                    .foregroundStyle(WordlyColors.electric)
                ProgressView()
                    .tint(WordlyColors.electric)
                    .padding(.top, 8)
            }
        }
    }
}

struct MainTabView: View {
    @EnvironmentObject private var router: AppRouter
    @EnvironmentObject private var authManager: AuthManager
    @Environment(\.scenePhase) private var scenePhase
    @ObservedObject private var onboarding = OnboardingCenter.shared
    @ObservedObject private var pro = ProStore.shared

    var body: some View {
        // 5 tab UI Cozy (spec §4.0): giữ TabView để mỗi tab giữ trạng thái, ẩn thanh tab hệ thống,
        // vẽ CozyTabBar ở đáy TỪNG tab (cozyTabChrome) — gắn ngoài TabView thì vùng an toàn không
        // truyền vào nội dung tab, thanh che mất dòng cuối danh sách. Quiz ẩn bằng router.tabBarHidden.
        TabView(selection: $router.selectedTab) {
            TranslateView()
                .cozyTabChrome()
                .tag(AppRouter.Tab.translate)

            JourneyTabView()
                .cozyTabChrome()
                .tag(AppRouter.Tab.journey)

            ReviewTabView()
                .cozyTabChrome()
                .tag(AppRouter.Tab.review)

            ArenaTabView()
                .cozyTabChrome()
                .tag(AppRouter.Tab.arena)

            ProfileView()
                .cozyTabChrome()
                .tag(AppRouter.Tab.profile)
        }
        .tint(Cozy.Color.leaf600)
        // Đăng nhập (kể cả người khác trên cùng máy) → token chuyển sang người này
        .task { await PushManager.shared.syncIfNeeded(force: true) }
        // Nghe giao dịch Apple (gia hạn, Ask to Buy duyệt) + đồng bộ quyền Pro
        .task {
            pro.start()
            await pro.refreshAll()
        }
        // Mỗi lần mở app → cập nhật từ cho widget màn hình khoá + làm mới token push (≤ 1 lần/ngày)
        .task(id: scenePhase) {
            if scenePhase == .active {
                // Đang đăng nhập sẵn (cập nhật từ bản cũ) → không bắt xem onboarding 4 màn
                if Onboarding.launchFlow(flowSeen: onboarding.flowSeen, authenticated: true) == .markSeen {
                    onboarding.markFlowSeen()
                }
                // Quyết định "Có gì mới" / thiết lập lần đầu TRƯỚC đồng bộ widget (đồng bộ có thể chậm),
                // theo tài khoản đang đăng nhập (đổi tài khoản trong cùng lần chạy cũng đúng).
                // Lỗi mạng → số từ chưa biết (nil): máy còn từ thì dùng, không thì không bắt đầu thiết lập
                let uid = authManager.currentUser?.id.uuidString ?? "preview"
                let local = AppGroupStorage.shared.words.filter(\.isSaved).count
                let saved = (try? await APIClient.shared.fetchSavedHistory().filter { $0.isSaved == true }.count)
                    ?? (local > 0 ? local : nil)
                onboarding.decideIntro(userId: uid, savedCount: saved)
                await WidgetSync.refreshIfStale()
                await PushManager.shared.syncIfNeeded()
                await AppUpdateGate.shared.check()
                await pro.refreshStatus()
                if onboarding.intro == .none { pro.maybeShowSoftPaywall() }
            }
        }
        // Quảng cáo mở app (chỉ mở lạnh, xem AdsCenter): theo chuyển trạng thái, không theo task bị huỷ giữa chừng
        .task { if scenePhase == .active { await AdsCenter.shared.handleBecameActive() } }
        .onChange(of: scenePhase) { _, phase in
            switch phase {
            case .active: Task { await AdsCenter.shared.handleBecameActive() }
            case .background: AdsCenter.shared.noteBackground()
            default: break
            }
        }
        .sheet(isPresented: Binding(get: { onboarding.intro == .whatsNew },
                                    set: { if !$0 { onboarding.finishIntro() } })) {
            WhatsNewView { onboarding.finishIntro() }
        }
        .sheet(item: $pro.paywall) { reason in PaywallView(reason: reason) }
        // Thiết lập lần đầu (tài khoản mới): bắt buộc, không vuốt đóng được
        .fullScreenCover(isPresented: Binding(get: { onboarding.isSettingUp }, set: { _ in })) {
            SetupFlowView(center: onboarding)
        }
    }
}
