import SwiftUI
import PhotosUI

/// Tuỳ biến widget MÀN HÌNH CHÍNH (home screen hỗ trợ nền tuỳ ý, khác màn
/// hình khoá bị OS giới hạn chỉ đơn sắc) — theme phối sẵn, ảnh nền hoặc màu
/// nền (một màu / gradient), màu chữ, đậm/nghiêng/nhạt riêng cho từ và nghĩa.
/// Chọn màu bằng bảng ô vuông (WidgetTheme.swatches), không dùng ColorPicker.
struct HomeStyleView: View {
    @ObservedObject var vm: WidgetSettingsViewModel

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HomeStylePreviewSection(vm: vm)
                HomeStyleSections(vm: vm)
            }
            .padding(16)
        }
        .screenBackground()
        .navigationTitle("Màn hình chính")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
    }
}

/// Các khối riêng của widget màn hình chính — dùng trong trang Widget gộp
/// (spec 2026-10-15 §5.5) và màn xem trước Debug. Thứ tự: xem trước → Theme →
/// Ảnh của bạn → ▸ Tuỳ chỉnh thêm (màu nền, chữ — thu gọn để trang không dài).
struct HomeStyleSections: View {
    @ObservedObject var vm: WidgetSettingsViewModel
    @State private var photoItem: PhotosPickerItem?
    /// Ảnh vừa chọn, đã thu nhỏ ≤ 2048 px → mở màn chỉnh khung
    @State private var editorSource: CGImage?
    @State private var loadError: String?
    /// Nhóm theme đang mở trong dropdown (nil = nhóm của theme đang dùng)
    @State private var themeGroup: WidgetTheme.Group?
    @State private var moreOpen = false
    @ObservedObject private var pro = ProStore.shared
    /// Theme Pro đang xem thử (không lưu)
    @State private var tryOn: WidgetTheme?
    /// Bấm "Mở khoá với Pro" → mở paywall SAU khi sheet xem thử đóng xong (mở lúc đang đóng bị iOS bỏ qua)
    @State private var unlockAfterTryOn = false

    /// Ảnh của bạn + tuỳ chỉnh màu là Pro (spec §1); chỉ khoá khi server đang chặn.
    private var customLocked: Bool { pro.showsLimits }

    private var currentGroup: WidgetTheme.Group { themeGroup ?? WidgetTheme.group(containing: vm.settings.homeStyle) }

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            MeGroup("Hình nền", icon: .kImage, footer: "Theme màu hoặc theme ảnh có sẵn, chữ đều dễ đọc.") {
                Menu {
                    Picker("Nhóm", selection: Binding(get: { currentGroup }, set: { themeGroup = $0 })) {
                        ForEach(WidgetTheme.Group.allCases) { g in
                            Text("\(g.title) (\(WidgetTheme.themes(in: g).count))").tag(g)
                        }
                    }
                } label: {
                    HStack(spacing: 8) {
                        Text("Nhóm").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                        Spacer()
                        Text(currentGroup.title).font(.cozy("baloo", weight: 800, size: 16, relativeTo: .callout))
                            .foregroundStyle(Cozy.Color.leaf700)
                        CozyIcon(icon: .kChevron, size: 18).rotationEffect(.degrees(90))
                    }
                    .cozyRow()
                    .contentShape(Rectangle())
                }
                .accessibilityLabel("Nhóm, \(currentGroup.title)")
                themeGrid
                    .padding(.horizontal, 12).padding(.vertical, 12)
                    .sheet(item: $tryOn, onDismiss: {
                        if unlockAfterTryOn { unlockAfterTryOn = false; pro.present(.theme) }
                    }) { theme in
                        ThemeTryOnSheet(theme: theme) {
                            unlockAfterTryOn = true
                            tryOn = nil
                        }
                    }
            }

            MeGroup("Ảnh của bạn", icon: .kCamera, footer: "Ảnh bạn tự chọn sẽ đè lên ảnh của theme.") {
                if customLocked && !vm.settings.homeStyle.hasBackgroundImage {
                    Button { pro.present(.customStyle) } label: {
                        HStack(spacing: 12) {
                            CozyIcon(icon: .kImage, size: 28)
                            Text("Chọn ảnh của bạn").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                            Spacer()
                            ProBadge(locked: true)
                        }
                        .cozyRow().contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("customPhoto.locked")
                } else {
                    PhotosPicker(selection: $photoItem, matching: .images) {
                        rowLabel(.kImage, vm.settings.homeStyle.hasBackgroundImage ? "Đổi ảnh khác" : "Chọn ảnh của bạn")
                    }
                    .buttonStyle(.plain)
                    .onChange(of: photoItem) { _, item in
                        guard let item else { return }
                        Task {
                            // Data của file gốc (vài MB) — KHÔNG UIImage(data:): giải mã thẳng
                            // xuống ≤ 2048 px, ảnh 48 MP không bao giờ được giải mã đầy đủ.
                            let data = try? await item.loadTransferable(type: Data.self)
                            photoItem = nil
                            guard let data, let img = WidgetImageIO.downsample(data: data, maxPixel: 2048) else {
                                loadError = "Không đọc được ảnh này, thử ảnh khác."
                                return
                            }
                            loadError = nil
                            editorSource = img
                        }
                    }
                    .fullScreenCover(isPresented: Binding(get: { editorSource != nil },
                                                          set: { if !$0 { editorSource = nil } })) {
                        if let editorSource {
                            WidgetBackgroundEditorView(source: editorSource, vm: vm) { self.editorSource = nil }
                        }
                    }
                }
                if vm.settings.homeStyle.hasBackgroundImage {
                    Button {
                        let v = vm.settings.homeStyle.backgroundVersion
                        if let src = WidgetBackgroundStore.appGroup(WordlyConfig.appGroup).loadSource(version: v) {
                            loadError = nil
                            editorSource = src
                        } else {
                            // Ảnh đặt từ build 15 chưa lưu bản gốc → phải chọn lại
                            loadError = "Ảnh này đặt từ bản cũ, chọn lại ảnh để chỉnh khung."
                        }
                    } label: { rowLabel(.kPencil, "Chỉnh lại khung") }
                    .buttonStyle(.plain)
                }
                if vm.settings.homeStyle.hasAnyBackground {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Làm tối").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                        Slider(value: $vm.settings.homeStyle.backgroundDim,
                               in: 0...WidgetSettings.HomeStyle.maxDim).tint(Cozy.Color.leaf600)
                    }
                    .cozyRow()
                }
                if vm.settings.homeStyle.hasBackgroundImage {
                    VStack(alignment: .leading, spacing: 6) {
                        Button {
                            vm.settings.homeStyle.backgroundVersion = 0
                            WidgetBackgroundStore.appGroup(WordlyConfig.appGroup).removeAll(except: 0)
                        } label: {
                            HStack(spacing: 12) {
                                CozyIcon(icon: .kTrash, size: 28)
                                Text("Xoá ảnh của bạn").cozyText(.body).foregroundStyle(Cozy.Color.coral600)
                                Spacer()
                            }
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Xoá ảnh của bạn")
                        if vm.settings.homeStyle.themePhotoId != nil {
                            Text("Ảnh của bạn đang đè lên ảnh theme. Xoá ảnh của bạn thì widget dùng lại ảnh theme.")
                                .cozyText(.bodySoft)
                                .foregroundStyle(Cozy.Color.inkSoft)
                        }
                    }
                    .cozyRow()
                }
                if let loadError {
                    HStack(alignment: .top, spacing: 8) {
                        CozyIcon(icon: .kWarning, size: 22)
                        Text(loadError).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
                    }
                    .cozyRow()
                }
            }

            MeGroup(nil, footer: "Màu nền, màu và kiểu chữ — chọn theme ở trên là đủ, chỉnh ở đây nếu muốn khác.") {
                Button { withAnimation(.snappy) { moreOpen.toggle() } } label: {
                    HStack(spacing: 12) {
                        CozyIcon(icon: .kSettings, size: 28)
                        Text("Tuỳ chỉnh thêm").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                        if customLocked { ProBadge() }
                        Spacer()
                        CozyIcon(icon: .kChevron, size: 20).rotationEffect(.degrees(moreOpen ? -90 : 90))
                    }
                    .cozyRow().contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityIdentifier("homeMoreToggle")
                .accessibilityValue(moreOpen ? "Đang mở" : "Đang đóng")
                if moreOpen {
                    if customLocked {
                        Button { pro.present(.customStyle) } label: {
                            HStack {
                                Text("Mở khoá tuỳ chỉnh màu và chữ").cozyText(.body).foregroundStyle(Cozy.Color.leaf700)
                                Spacer()
                                ProBadge(locked: true)
                            }
                            .cozyRow().contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                    }
                    VStack(alignment: .leading, spacing: 14) {
                        Text("Màu nền").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        Toggle(isOn: boolBinding(\.useGradient)) { Text("Chuyển màu (gradient)").cozyText(.body) }
                            .tint(Cozy.Color.leaf600)
                        swatchRow(vm.settings.homeStyle.useGradient ? "Màu 1" : "Màu nền", \.bgHex1)
                        if vm.settings.homeStyle.useGradient {
                            swatchRow("Màu 2", \.bgHex2)
                        }
                        Text("Chữ — Từ vựng").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        swatchRow("Màu chữ", \.wordColorHex)
                        weightPicker(\.wordWeight)
                        Toggle(isOn: boolBinding(\.wordItalic)) { Text("Chữ nghiêng").cozyText(.body) }.tint(Cozy.Color.leaf600)
                        Text("Chữ — Ý nghĩa").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        swatchRow("Màu chữ", \.meaningColorHex)
                        weightPicker(\.meaningWeight)
                        Toggle(isOn: boolBinding(\.meaningItalic)) { Text("Chữ nghiêng").cozyText(.body) }.tint(Cozy.Color.leaf600)
                    }
                    .foregroundStyle(Cozy.Color.ink)
                    .disabled(customLocked)
                    .opacity(customLocked ? 0.5 : 1)
                    .cozyRow()
                }
            }
        }
    }

    private func rowLabel(_ icon: WordlyIcon, _ title: String) -> some View {
        HStack(spacing: 12) {
            CozyIcon(icon: icon, size: 28)
            Text(title).cozyText(.body).foregroundStyle(Cozy.Color.ink)
            Spacer()
            CozyIcon(icon: .kChevron, size: 20)
        }
        .cozyRow()
        .contentShape(Rectangle())
    }

    /// Chọn theme (didSet lưu App Group + reload widget). Theme ảnh ghi file ảnh đã cắt sẵn.
    private func applyTheme(_ theme: WidgetTheme) {
        do {
            vm.settings.homeStyle = try WidgetThemePhoto.apply(theme, to: vm.settings.homeStyle,
                                                               store: WidgetBackgroundStore.appGroup(WordlyConfig.appGroup))
            loadError = nil
        } catch {
            loadError = "Không đặt được theme này, thử lại."
        }
    }

    /// Lưới theme: mỗi ô là widget thu nhỏ — theme màu vẽ màu, theme ảnh hiện ảnh nhỏ (360 px, có cache).
    private var themeGrid: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 92), spacing: 10)], spacing: 10) {
            ForEach(WidgetTheme.themes(in: themeGroup ?? WidgetTheme.group(containing: vm.settings.homeStyle))) { theme in
                let selected = vm.settings.homeStyle.matches(theme)
                let locked = pro.showsLimits && !ThemeAccess.isFree(theme)
                Button {
                    if ThemeAccess.canApply(theme, isPro: !pro.showsLimits, current: vm.settings.homeStyle) {
                        applyTheme(theme)
                    } else {
                        tryOn = theme   // khoe: xem thử ngay, không lưu
                    }
                } label: {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Aa").font(.nunitoFixed(18, weight: .heavy)).foregroundStyle(Color(hex: theme.word))
                        Text(theme.name).font(.nunitoFixed(11, weight: .bold)).lineLimit(1)
                            .foregroundStyle(Color(hex: theme.meaning))
                    }
                    .frame(maxWidth: .infinity, minHeight: 58, alignment: .leading)
                    .padding(.horizontal, 10)
                    .background { ThemeTileBackground(theme: theme) }
                    .clipShape(RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous)
                        .stroke(selected ? Cozy.Color.leaf600 : Cozy.Color.line2, lineWidth: selected ? 3 : 1.5))
                    .overlay(alignment: .topTrailing) {
                        // Ổ khoá nhỏ thay nhãn PRO to — không che tên theme, lưới không trông như bị chặn (W4)
                        if locked {
                            CozyIcon(icon: .kLock, size: 16)
                                .frame(width: 22, height: 22)
                                .background(Circle().fill(Cozy.Color.card))
                                .padding(4)
                                .accessibilityLabel("Cần Wordly Pro")
                        }
                    }
                }
                .buttonStyle(.plain)
                .accessibilityLabel(theme.name)
                .accessibilityIdentifier("theme.\(theme.id)")
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(.vertical, 6)
    }

    /// Bảng ô vuông màu — chạm để chọn, ô đang dùng có viền.
    private func swatchRow(_ title: String, _ keyPath: WritableKeyPath<WidgetSettings.HomeStyle, String>) -> some View {
        let current = vm.settings.homeStyle[keyPath: keyPath].uppercased()
        return VStack(alignment: .leading, spacing: 8) {
            Text(title).cozyText(.body)
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 32), spacing: 8)], spacing: 8) {
                ForEach(WidgetTheme.swatches, id: \.self) { hex in
                    let selected = current == hex
                    Button {
                        vm.settings.homeStyle[keyPath: keyPath] = hex
                    } label: {
                        RoundedRectangle(cornerRadius: 7)
                            .fill(Color(hex: hex))
                            .frame(height: 32)
                            .overlay(RoundedRectangle(cornerRadius: 7)
                                .stroke(selected ? Cozy.Color.leaf600 : Cozy.Color.line2,
                                        lineWidth: selected ? 3 : 1))
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(hex)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
        }
        .padding(.vertical, 4)
    }
    private func boolBinding(_ keyPath: WritableKeyPath<WidgetSettings.HomeStyle, Bool>) -> Binding<Bool> {
        Binding(
            get: { vm.settings.homeStyle[keyPath: keyPath] },
            set: { vm.settings.homeStyle[keyPath: keyPath] = $0 }
        )
    }
    private func weightPicker(_ keyPath: WritableKeyPath<WidgetSettings.HomeStyle, WidgetSettings.TextWeight>) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Độ đậm").cozyText(.body)
            CozySegmented(options: [(value: WidgetSettings.TextWeight.light, label: "Nhạt"),
                                    (value: .regular, label: "Thường"), (value: .bold, label: "Đậm")],
                          selection: Binding(get: { vm.settings.homeStyle[keyPath: keyPath] },
                                             set: { vm.settings.homeStyle[keyPath: keyPath] = $0 }))
        }
    }
}

/// Xem thử theme Pro ở cỡ widget thật — không đổi cài đặt (spec Pro §2).
struct ThemeTryOnSheet: View {
    let theme: WidgetTheme
    let unlock: () -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 18) {
            HStack {
                Text("Xem thử “\(theme.name)”").cozyText(.title2).foregroundStyle(Cozy.Color.ink)
                Spacer()
                ProBadge(locked: true)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("resilient").font(.nunitoFixed(26, weight: .heavy)).foregroundStyle(Color(hex: theme.word))
                Text("kiên cường, mau phục hồi").font(.nunitoFixed(15, weight: .bold)).foregroundStyle(Color(hex: theme.meaning))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(16)
            .frame(height: 150)
            .background { ThemeTileBackground(theme: theme, large: true) }
            .clipShape(RoundedRectangle(cornerRadius: 22))
            // Sheet chỉ mở cho theme đang khoá → nút nói rõ bấm là ra gói Pro (W3)
            Button(action: unlock) { Text("Mở khoá với Pro") }
                .buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
                .accessibilityIdentifier("theme.tryOn.use")
            Button("Để sau") { dismiss() }
                .font(.cozy("nunito", weight: 800, size: 15, relativeTo: .subheadline)).foregroundStyle(Cozy.Color.inkSoft)
                .frame(minHeight: 44)
        }
        .padding(24)
        .frame(maxHeight: .infinity, alignment: .top)
        .presentationDetents([.medium])
        // Một lớp nền cho cả sheet — .screenBackground() chỉ phủ khối nội dung nên
        // trên/dưới lộ nền sheet mặc định thành 2 dải xám
        .presentationBackground(Cozy.Color.bg)
    }
}

/// Nền một ô theme: màu (gradient) hoặc ảnh nhỏ đã làm tối như trên widget.
private struct ThemeTileBackground: View {
    let theme: WidgetTheme
    /// Ô xem thử lớn → ảnh rõ hơn ảnh nhỏ của lưới
    var large = false
    @State private var image: CGImage?

    var body: some View {
        if theme.photo != nil {
            ZStack {
                Color(hex: theme.bg1)
                if let image {
                    Image(decorative: image, scale: 1).resizable().scaledToFill()
                    Color.black.opacity(theme.dim)
                }
            }
            .task(id: theme.id) { image = large ? WidgetThemePhoto.preview(theme) : WidgetThemePhoto.thumbnail(theme) }
        } else {
            LinearGradient(colors: [Color(hex: theme.bg1), Color(hex: theme.bg2 ?? theme.bg1)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        }
    }
}


/// Xem trước widget màn hình chính, chọn cỡ Nhỏ/Vừa — tách khỏi HomeStyleSections để
/// trang Widget giữ cùng thứ tự ở cả 2 tab: xem trước → hướng dẫn → cài đặt.
struct HomeStylePreviewSection: View {
    @ObservedObject var vm: WidgetSettingsViewModel
    @State private var previewSize: WidgetBackgroundKind = .medium
    /// Ảnh nền cho phần xem trước — đọc lại chỉ khi đổi ảnh / cỡ
    @State private var savedBackground: CGImage?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 6) {
                CozyIcon(icon: .kWidget, size: 24)
                Text("Xem trước").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft).accessibilityAddTraits(.isHeader)
            }
            .padding(.horizontal, 4)
            preview
            CozySegmented(options: [(value: WidgetBackgroundKind.small, label: "Nhỏ"), (value: .medium, label: "Vừa")],
                          selection: $previewSize)
        }
    }

    private var preview: some View {
        let style = vm.settings.homeStyle
        let align = vm.settings.textAlign
        return VStack(alignment: .leading, spacing: 8) {
            VStack(alignment: align.horizontal, spacing: 4) {
                Text("resilient")
                    .font(.custom(style.wordWeight.nunitoName, fixedSize: 26))
                    .italic(style.wordItalic)
                    .foregroundStyle(Color(hex: style.wordColorHex))
                Text("kiên cường, mau phục hồi")
                    .font(.custom(style.meaningWeight.nunitoName, fixedSize: 15))
                    .italic(style.meaningItalic)
                    .foregroundStyle(Color(hex: style.meaningColorHex))
            }
            .multilineTextAlignment(align.multiline)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: align.frame)
            .padding(16)
            .frame(height: 150)
            .frame(maxWidth: previewSize == .small ? 150 : .infinity)
            .background {
                if style.hasAnyBackground, let img = savedBackground {
                    Image(decorative: img, scale: 1).resizable().scaledToFill()
                        .overlay(Color.black.opacity(style.backgroundDim))
                } else {
                    LinearGradient(colors: style.backgroundHexes.map { Color(hex: $0) },
                                   startPoint: .topLeading, endPoint: .bottomTrailing)
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: 22))
            .frame(maxWidth: .infinity)
        }
        .padding(.vertical, 8)
        .padding(.horizontal, 4)
        // Xem trước đúng như widget: ảnh người dùng → ảnh theme → nền màu
        .task(id: "\(vm.settings.homeStyle.backgroundVersion)-\(vm.settings.homeStyle.themePhotoId ?? "")-\(previewSize.rawValue)") {
            savedBackground = WidgetBackgroundStore.appGroup(WordlyConfig.appGroup)
                .resolvedBackground(previewSize, style: vm.settings.homeStyle)
        }
    }

}
