import SwiftUI

/// Chọn phần ảnh hiện trên widget nhỏ (vuông) và vừa (ngang): kéo để di chuyển,
/// chụm để phóng to — luôn phủ kín khung. Lưu = xuất 2 file đúng cỡ pixel
/// (WidgetImageIO.renderJPEG) rồi mới trỏ cài đặt sang bản mới.
struct WidgetBackgroundEditorView: View {
    /// Ảnh đã thu nhỏ ≤ 2048 px (không bao giờ là ảnh gốc)
    let source: CGImage
    @ObservedObject var vm: WidgetSettingsViewModel
    let onDone: () -> Void

    @State private var kind: WidgetBackgroundKind = .small
    @State private var frames: [WidgetBackgroundKind: CropFrame] = [.small: CropFrame(), .medium: CropFrame()]
    @State private var gestureStart: CropFrame?
    @State private var previewWidth: CGFloat = 220
    @State private var dim: Double = 0.3
    @State private var isSaving = false
    @State private var saveError: String?

    private var imageSize: CGSize { CGSize(width: source.width, height: source.height) }

    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                CozySegmented(options: [(value: WidgetBackgroundKind.small, label: "Nhỏ"), (value: .medium, label: "Vừa")],
                              selection: $kind)

                preview
                    .gesture(dragGesture.simultaneously(with: zoomGesture))

                CozyCard(padding: 16) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Làm tối").cozyText(.body)
                        Slider(value: $dim, in: 0...WidgetSettings.HomeStyle.maxDim).tint(Cozy.Color.leaf600)
                    }
                }
                SpeechBubble { Text("Kéo để di chuyển, chụm hai ngón để phóng to. Mỗi cỡ widget chỉnh riêng.") }
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let saveError {
                    HStack(alignment: .top, spacing: 8) {
                        CozyIcon(icon: .kWarning, size: 22)
                        Text(saveError).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
                    }
                }
                Spacer()
            }
            .padding(20)
            .screenBackground()
            .navigationTitle("Ảnh nền widget")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Huỷ", action: onDone)
                        .font(.cozy("nunito", weight: 800, size: 16, relativeTo: .callout))
                        .foregroundStyle(Cozy.Color.inkSoft)
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Lưu") { save() }
                        .font(.cozy("baloo", weight: 800, size: 17, relativeTo: .headline))
                        .foregroundStyle(Cozy.Color.leaf700)
                        .disabled(isSaving)
                }
            }
            .onAppear {
                let style = vm.settings.homeStyle
                guard style.hasBackgroundImage else { return }
                dim = style.backgroundDim
                // Mở lại ảnh đang dùng → khung cũ; ảnh mới chọn thì khung giữa.
                if let saved = WidgetBackgroundStore.appGroup(WordlyConfig.appGroup).loadSource(version: style.backgroundVersion),
                   saved.width == source.width, saved.height == source.height {
                    for k in WidgetBackgroundKind.allCases {
                        if let f = style.crop(for: k) { frames[k] = f.clamped(imageSize: imageSize, aspect: k.aspect) }
                    }
                }
            }
        }
    }

    /// Xem trước đúng phần sẽ cắt, có chữ mẫu đè lên giống widget thật.
    private var preview: some View {
        let crop = CropFrame.rect(imageSize: imageSize, aspect: kind.aspect, frame: frames[kind] ?? CropFrame())
        let style = vm.settings.homeStyle
        let align = vm.settings.textAlign
        return GeometryReader { geo in
            ZStack {
                if let cropped = source.cropping(to: crop.integral) {
                    Image(decorative: cropped, scale: 1).resizable().scaledToFill()
                        .frame(width: geo.size.width, height: geo.size.height).clipped()
                }
                Color.black.opacity(dim)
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
            }
            .onAppear { previewWidth = geo.size.width }
            .onChange(of: geo.size.width) { _, w in previewWidth = w }
        }
        .aspectRatio(kind.aspect, contentMode: .fit)
        .frame(maxWidth: kind == .small ? 220 : .infinity)
        .clipShape(RoundedRectangle(cornerRadius: 22))
        .contentShape(Rectangle())
        .accessibilityIdentifier("widgetBackgroundPreview")
    }

    private var dragGesture: some Gesture {
        DragGesture().onChanged { g in
            let start = beginGesture()
            let crop = CropFrame.rect(imageSize: imageSize, aspect: kind.aspect, frame: start)
            // Kéo ảnh sang phải = khung lùi sang trái
            let imagePerPoint = crop.width / max(previewWidth, 1)
            var f = start
            f.center.x -= g.translation.width * imagePerPoint / imageSize.width
            f.center.y -= g.translation.height * imagePerPoint / imageSize.height
            frames[kind] = f.clamped(imageSize: imageSize, aspect: kind.aspect)
        }
        .onEnded { _ in gestureStart = nil }
    }

    private var zoomGesture: some Gesture {
        MagnifyGesture().onChanged { g in
            var f = beginGesture()
            f.zoom *= g.magnification
            frames[kind] = f.clamped(imageSize: imageSize, aspect: kind.aspect)
        }
        .onEnded { _ in gestureStart = nil }
    }

    private func beginGesture() -> CropFrame {
        if let gestureStart { return gestureStart }
        let start = frames[kind] ?? CropFrame()
        gestureStart = start
        return start
    }

    private func save() {
        isSaving = true
        saveError = nil
        let store = WidgetBackgroundStore.appGroup(WordlyConfig.appGroup)
        var files: [WidgetBackgroundKind: Data] = [:]
        for k in WidgetBackgroundKind.allCases {
            let crop = CropFrame.rect(imageSize: imageSize, aspect: k.aspect, frame: frames[k] ?? CropFrame())
            guard let data = WidgetImageIO.renderJPEG(source, crop: crop, kind: k) else {
                saveError = "Không lưu được ảnh, thử lại."
                isSaving = false
                return
            }
            files[k] = data
        }
        do {
            let v = try store.save(files, source: source, previous: vm.settings.homeStyle.backgroundVersion)
            // Đổi cài đặt (didSet lưu App Group + reload widget) rồi mới dọn bản cũ
            var style = vm.settings.homeStyle
            style.backgroundVersion = v
            style.backgroundDim = dim
            for k in WidgetBackgroundKind.allCases { style.setCrop(frames[k], for: k) }
            vm.settings.homeStyle = style
            store.removeAll(except: v)
            onDone()
        } catch {
            saveError = "Không lưu được ảnh, thử lại."
            isSaving = false
        }
    }
}
