import SwiftUI
import WidgetKit

// Cài đặt widget màn hình khoá / màn hình chính: chọn từ hiện (đã lưu và/hoặc
// dịch gần đây, hoặc tự chọn), đổi từ mỗi bao lâu, khung giờ hiển thị, ẩn nghĩa để tự kiểm tra.
// Lưu vào App Group → widget đọc và dựng lịch bằng WidgetSchedule.
@MainActor
final class WidgetSettingsViewModel: ObservableObject {
    @Published var settings: WidgetSettings {
        didSet {
            AppGroupStorage.shared.settings = settings
            // Nhịp / khung giờ đổi → lịch widget đổi
            if settings.intervalMinutes != oldValue.intervalMinutes
                || settings.activeStartMinutes != oldValue.activeStartMinutes
                || settings.activeEndMinutes != oldValue.activeEndMinutes {
                WidgetScheduleUpload.schedule()
            }
        }
    }
    @Published var words: [WidgetWordItem]
    @Published var bank: [WidgetWordItem]
    @Published var syncing = false
    @Published var phonetics: [String: String]
    @Published var meaningsVi: [String: String]

    init() {
        settings = AppGroupStorage.shared.settings
        words = AppGroupStorage.shared.words
        bank = AppGroupStorage.shared.bank
        phonetics = AppGroupStorage.shared.phonetics
        meaningsVi = AppGroupStorage.shared.meaningsVi
        AppGroupStorage.shared.deleteHomeBackgroundImage()
    }

    var preview: WidgetWordItem? {
        upcomingPreview.first
    }

    /// Vài từ sắp hiện tiếp theo trên widget — xem trước nhiều thẻ, không chỉ 1 từ.
    /// Từ kho hiện nghĩa Việt giống trên widget (WidgetMeaning).
    var upcomingPreview: [WidgetWordItem] {
        let source = AppGroupStorage.shared.wordSource
        let scheduled = WidgetSchedule.entries(words: words, bank: bank, source: source, settings: settings).compactMap(\.word)
        if !scheduled.isEmpty { return scheduled.prefix(5).map { WidgetMeaning.localized($0, cache: meaningsVi) } }
        let pool = WordSourcePool.build(settings: source, saved: words.filter(\.isSaved), bank: bank)
        return (pool.personal.first ?? pool.bank.first).map { [$0] } ?? []
    }

    var savedCount: Int { words.filter(\.isSaved).count }
    var unsavedCount: Int { words.count - savedCount }

    /// Từ kho thực sự được trộn (đã bỏ từ trùng với từ của bạn)

    var allDay: Bool { settings.activeStartMinutes == settings.activeEndMinutes }

    func refresh() async {
        syncing = true
        await WidgetSync.refresh()
        await WidgetSync.refreshBank(force: bank.isEmpty)
        words = AppGroupStorage.shared.words
        bank = AppGroupStorage.shared.bank
        await WidgetSync.refreshPhonetics()
        phonetics = AppGroupStorage.shared.phonetics
        meaningsVi = AppGroupStorage.shared.meaningsVi
        syncing = false
    }

    func toggle(_ id: String) {
        if let i = settings.selectedIds.firstIndex(of: id) { settings.selectedIds.remove(at: i) }
        else {
            settings.selectedIds.append(id)
            settings.source = .custom  // chọn 1 từ ở đây là chuyển sang chế độ tự chọn
        }
    }

    func setAllDay(_ on: Bool) {
        if on {
            settings.activeStartMinutes = 0
            settings.activeEndMinutes = 0
        } else {
            settings.activeStartMinutes = 7 * 60
            settings.activeEndMinutes = 22 * 60
        }
    }

    static func date(minutes: Int) -> Date {
        Calendar.current.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: Date()) ?? Date()
    }
    static func minutes(_ date: Date) -> Int {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        return (c.hour ?? 0) * 60 + (c.minute ?? 0)
    }
}

/// Thứ tự khối trên trang Widget (review UI 11/11, W1).
enum WidgetHubLayout {
    /// Chưa có widget loại đang xem → khối "Cách thêm widget" lên đầu trang.
    static func addGuideFirst(tab: WidgetSettingsView.Tab, lock: Bool, home: Bool) -> Bool {
        tab == .lock ? !lock : !home
    }

    /// nil = chưa kiểm xong → giữ bố cục cũ, không để khối nhảy khi vừa mở.
    static func addGuideFirst(tab: WidgetSettingsView.Tab, installed: (lock: Bool, home: Bool)?) -> Bool {
        guard let installed else { return false }
        return addGuideFirst(tab: tab, lock: installed.lock, home: installed.home)
    }
}

/// Trang "Widget" gộp (spec 2026-10-15-shared-word-source-design.md §5.5, cách B):
/// nút chuyển [Màn hình khoá | Màn hình chính] ở đầu; các khối là thẻ tách rời có
/// tiêu đề rõ — xem trước → hướng dẫn → riêng loại đang chọn → ÁP DỤNG CHO CẢ 2
/// WIDGET → cách thêm widget. Nguồn từ ở trang riêng (dùng chung với push).
struct WidgetSettingsView: View {
    enum Tab: String { case lock, home }

    @StateObject private var vm = WidgetSettingsViewModel()
    @ObservedObject private var source = WordSourceStore.shared
    @AppStorage("widgetHub.tab") private var tabRaw = Tab.lock.rawValue
    @State private var guideOpen = false
    @State private var installed: (lock: Bool, home: Bool)?

    private var tab: Tab { Tab(rawValue: tabRaw) ?? .lock }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                CozySegmented(options: [(value: Tab.lock.rawValue, label: "Màn hình khoá"),
                                        (value: Tab.home.rawValue, label: "Màn hình chính")],
                              selection: $tabRaw)

                if guideFirst { addGuideSection }

                if tab == .home {
                    HomeStylePreviewSection(vm: vm)
                } else {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 6) {
                            CozyIcon(icon: .kWidget, size: 24)
                            Text("Xem trước").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft).accessibilityAddTraits(.isHeader)
                        }
                        .padding(.horizontal, 4)
                        lockPreview
                        CozySegmented(options: [(value: WidgetSettings.LockStyle.full, label: "Đầy đủ"),
                                                (value: .compact, label: "Gọn, chữ to")],
                                      selection: $vm.settings.lockStyle)
                    }
                }

                MeGroup(nil) {
                    Button { withAnimation(.snappy) { guideOpen.toggle() } } label: {
                        HStack(spacing: 12) {
                            CozyIcon(icon: .kBulb, size: 28)
                            Text("Hướng dẫn sử dụng").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                            Spacer()
                            CozyIcon(icon: .kChevron, size: 20).rotationEffect(.degrees(guideOpen ? -90 : 90))
                        }
                        .cozyRow().contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("widgetGuideToggle")
                    .accessibilityValue(guideOpen ? "Đang mở" : "Đang đóng")
                    if guideOpen {
                        ForEach(guideItems, id: \.text) { item in
                            HStack(alignment: .top, spacing: 12) {
                                CozyIcon(icon: item.icon, size: 26)
                                Text(item.text).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
                            }
                            .cozyRow()
                        }
                    }
                }

                if tab == .home {
                    HomeStyleSections(vm: vm)
                }

                // ── Áp dụng cho cả 2 widget ── (một kiểu đầu mục cho cả app — G3)
                MeGroup("Áp dụng cho cả 2 widget · Chữ", icon: .kWidget, headerID: "sharedSettingsHeader") {
                    CozyToggleRow(title: "Hiện nghĩa tiếng Việt", isOn: $vm.settings.showMeaning)
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Căn chữ").cozyText(.body)
                        CozySegmented(options: [(value: WidgetSettings.TextAlign.leading, label: "Trái"),
                                                (value: .center, label: "Giữa"), (value: .trailing, label: "Phải")],
                                      selection: $vm.settings.textAlign)
                    }
                    .cozyRow()
                }

                MeGroup("Đổi từ", icon: .kRefresh,
                        footer: "Ngoài khung giờ này widget hiện màn nghỉ để không làm phiền (vd. khi ngủ).") {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Đổi từ mỗi").cozyText(.body)
                        CozySegmented(options: WidgetSettings.intervals.map { m in (value: m, label: m < 60 ? "\(m) phút" : "\(m / 60) giờ") },
                                      selection: $vm.settings.intervalMinutes)
                    }
                    .cozyRow()
                    CozyToggleRow(title: "Hiện cả ngày", isOn: Binding(get: { vm.allDay }, set: { vm.setAllDay($0) }))
                    if !vm.allDay {
                        timeRow("Bắt đầu", \.activeStartMinutes)
                        timeRow("Kết thúc", \.activeEndMinutes)
                    }
                }

                MeGroup(nil, footer: "Dùng chung với thông báo nhắc ôn.") {
                    NavigationLink { WordSourceView() } label: { MeRowLabel(.kBook, "Nguồn từ", source.summary) }
                        .buttonStyle(.plain)
                }

                if !guideFirst { addGuideSection }
            }
            .padding(16)
        }
        .screenBackground()
        .navigationTitle("Widget")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .task { if vm.words.isEmpty { await vm.refresh() } }
        .task { await loadInstalled() }
        .onAppear { source.reload() }
    }

    private func timeRow(_ title: String, _ keyPath: WritableKeyPath<WidgetSettings, Int>) -> some View {
        DatePicker(selection: Binding(
            get: { WidgetSettingsViewModel.date(minutes: vm.settings[keyPath: keyPath]) },
            set: { vm.settings[keyPath: keyPath] = WidgetSettingsViewModel.minutes($0) }
        ), displayedComponents: .hourAndMinute) {
            Text(title).cozyText(.body).foregroundStyle(Cozy.Color.ink)
        }
        .tint(Cozy.Color.leaf700)
        .cozyRow()
    }

    private var guideFirst: Bool { WidgetHubLayout.addGuideFirst(tab: tab, installed: installed) }

    private func loadInstalled() async {
        #if DEBUG
        if PreviewMode.isOn {
            let on = CommandLine.arguments.contains("-WordlyWidgetInstalled")
            installed = (on, on)
            return
        }
        #endif
        installed = await OnboardingCenter.installedFamilies()
    }

    // ── Cách thêm widget (theo loại đang chọn) ──
    private var addGuideSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 6) {
                CozyIcon(icon: .kPlus, size: 22).foregroundStyle(Cozy.Color.inkSoft)
                Text(tab == .lock ? "Cách thêm widget vào màn hình khoá" : "Cách thêm widget vào màn hình chính")
                    .cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityIdentifier(tab == .lock ? "addStepsLock" : "addStepsHome")
            }
            .padding(.horizontal, 4)
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(alignment: .top, spacing: 12) {
                    ForEach(Array(addSteps.enumerated()), id: \.offset) { i, text in
                        stepCard(i + 1, text)
                    }
                }
                .padding(.vertical, 2)
                .padding(.horizontal, 2)
            }
            Text(tab == .lock
                 ? "iOS đặt hàng widget ở giữa khi hàng chưa đủ chỗ. Muốn Wordly sát mép trái: đặt Wordly đầu hàng rồi thêm 2 widget tròn bên phải cho kín hàng."
                 : "Cỡ Vừa có thêm câu nhắc vui bên cạnh từ.")
                .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).padding(.horizontal, 4)
        }
    }

    private struct GuideItem { let icon: WordlyIcon; let text: String }

    private var guideItems: [GuideItem] {
        switch tab {
        case .lock:
            return [GuideItem(icon: .kRefresh, text: "Từ đổi theo nhịp ở mục “Đổi từ”, lấy từ “Nguồn từ”."),
                    GuideItem(icon: .kWidget, text: "Chạm widget để mở đúng từ đó trong app."),
                    GuideItem(icon: .kTarget, text: "Tắt “Hiện nghĩa tiếng Việt” để tự đố mình."),
                    GuideItem(icon: .kBook, text: "Kiểu “Gọn, chữ to” chỉ hiện từ, dễ đọc khi liếc.")]
        case .home:
            return [GuideItem(icon: .kSparkle, text: "Chọn theme màu hoặc theme ảnh có sẵn."),
                    GuideItem(icon: .kImage, text: "Ảnh của bạn sẽ đè lên ảnh của theme; xoá đi là về ảnh theme."),
                    GuideItem(icon: .kWidget, text: "Cỡ Vừa có thêm câu nhắc vui; cỡ Nhỏ gọn hơn."),
                    GuideItem(icon: .kBookmark, text: "Chạm widget để mở đúng từ đó trong app.")]
        }
    }

    private var addSteps: [String] { Self.addSteps(tab) }

    /// Các bước thêm widget — dùng cả ở trang Widget và hướng dẫn từ thẻ "Bắt đầu".
    static func addSteps(_ tab: Tab) -> [String] {
        switch tab {
        case .lock:
            return ["Khoá máy, rồi nhấn giữ màn hình khoá.",
                    "Chọn Tuỳ chỉnh → Màn hình khoá.",
                    "Chạm ô widget dưới đồng hồ, tìm “Wordly”.",
                    "Chọn kiểu chữ nhật (từ + nghĩa), rồi Xong."]
        case .home:
            return ["Nhấn giữ chỗ trống trên màn hình chính đến khi biểu tượng rung.",
                    "Bấm Sửa ở góc trên trái → Thêm tiện ích.",
                    "Tìm “Wordly”.",
                    "Chọn cỡ Nhỏ hoặc Vừa → Thêm tiện ích → Xong."]
        }
    }

    private func stepCard(_ n: Int, _ text: String) -> some View {
        CozyCard(padding: 12) { stepContent(n, text) }
            .frame(width: 194)
    }

    private func stepContent(_ n: Int, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            if let img = UIImage(named: "widget-guide-\(tab.rawValue)-\(n)") {
                Image(uiImage: img).resizable().scaledToFit()
                    .frame(width: 170, height: 170)
                    .accessibilityHidden(true)
            }
            HStack(alignment: .top, spacing: 8) {
                Text("\(n)").font(.cozy("baloo", weight: 800, size: 13, relativeTo: .caption))
                    .foregroundStyle(Cozy.Color.ink)
                    .frame(width: 24, height: 24).background(Circle().fill(Cozy.Color.leaf100))
                Text(text).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink).fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(width: 170, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    private var lockPreview: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 12) {
                if vm.upcomingPreview.isEmpty {
                    previewCard(word: nil, isNow: true)
                } else {
                    ForEach(Array(vm.upcomingPreview.enumerated()), id: \.offset) { i, w in
                        previewCard(word: w, isNow: i == 0)
                    }
                }
            }
            .padding(.horizontal, 4)
        }
        .padding(.vertical, 4)
    }

    private func previewCard(word: WidgetWordItem?, isNow: Bool) -> some View {
        let align = vm.settings.textAlign
        let compact = vm.settings.lockStyle == .compact
        return VStack(alignment: align.horizontal, spacing: 2) {
            Text(isNow ? "Bây giờ" : "Tiếp theo").font(.nunitoFixed(11, weight: .bold)).opacity(0.7)
            Text(word?.word ?? "Chưa có từ").font(.nunitoFixed(compact ? 24 : 18, weight: compact ? .heavy : .bold))
                .lineLimit(1).minimumScaleFactor(0.5)
            if !compact {
                if let p = word.flatMap({ WidgetPhonetic.phonetic(for: $0.word, cache: vm.phonetics) }) {
                    Text(p).font(.nunitoFixed(12)).opacity(0.75).lineLimit(1)
                }
                Text(word.map { vm.settings.showMeaning ? $0.meaning : WidgetCopy.pick(WidgetCopy.hiddenMeaningPrompts, seed: $0.id) } ?? WidgetCopy.emptySubtitle)
                    .font(.nunitoFixed(13, weight: .medium)).opacity(0.85)
                    .lineLimit(2).minimumScaleFactor(0.6)
            }
        }
        .multilineTextAlignment(align.multiline)
        .foregroundStyle(.white)
        .padding(14)
        .frame(width: 180, alignment: align.frame)
        .background(.white.opacity(isNow ? 0.18 : 0.1))
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .padding(isNow ? 4 : 10)
        // Giả hình nền màn hình khoá (chữ widget luôn trắng trên ảnh nền) — dải lá → trời Cozy
        .background(LinearGradient(colors: [Cozy.Color.sky600, Cozy.Color.leaf600], startPoint: .topLeading, endPoint: .bottomTrailing))
        .clipShape(RoundedRectangle(cornerRadius: 22))
    }
}
