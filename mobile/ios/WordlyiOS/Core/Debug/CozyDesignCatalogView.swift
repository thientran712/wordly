#if DEBUG
import SwiftUI

// Màn xem thử UI Cozy Journey (plan Phase 1 Task 9), bản iOS của /dev/design web.
// Mở bằng `-WordlyUIPreview design`. Chỉ bản Debug, không vào TestFlight.
struct CozyDesignCatalogView: View {
    /// 17 icon vẽ mới ở Phase 1 (Q4), viền lá để chủ dự án dễ thấy.
    private static let newIcons: Set<WordlyIcon> = [
        .kSettings, .kBell, .kWidget, .kSearch, .kTrash, .kUndo, .kHistory, .kPin, .kImage,
        .kLogout, .kPro, .kQr, .kRefresh, .kSpinner, .kChevron, .kBack, .kCheckbox,
    ]
    private static let sample = "Kiểm Ổn Ỗ Ữ Ặ — Tra gì nè?"

    @State private var filter = "all"
    @State private var showToast = true
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("UI Cozy: xem thử").cozyText(.title1)
                Text("Phase 1: token, chữ, icon, component dùng chung. Chưa màn nào dùng.")
                    .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                colors
                typography
                icons
                buttons
                cards
                mascots
                radii
            }
            .foregroundStyle(Cozy.Color.ink)
            .padding(Cozy.Space.screen)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
    }

    private func heading(_ text: String) -> some View {
        Text(text).cozyText(.title2).padding(.top, 4)
    }

    // MARK: Màu
    private var colors: some View {
        VStack(alignment: .leading, spacing: 10) {
            heading("Màu")
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 104), spacing: 10)], spacing: 10) {
                ForEach(Cozy.ColorHex.all.keys.sorted(), id: \.self) { key in
                    VStack(alignment: .leading, spacing: 2) {
                        RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous)
                            .fill(Cozy.Color.token(key))
                            .frame(height: 44)
                            .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.sm).stroke(Cozy.Color.line2, lineWidth: 1))
                        Text(key).cozyText(.bodySoft)
                        Text(Cozy.ColorHex.all[key] ?? "").font(.cozy("nunito", weight: 700, size: 11, relativeTo: .caption2))
                            .foregroundStyle(Cozy.Color.inkSoft)
                    }
                }
            }
        }
    }

    // MARK: Chữ
    private var typography: some View {
        VStack(alignment: .leading, spacing: 10) {
            heading("Chữ")
            ForEach(CozyTextRole.allCases, id: \.self) { role in
                VStack(alignment: .leading, spacing: 0) {
                    Text("\(role.rawValue) · \(Int(role.style.size))/\(Int(role.style.lineHeight)) · \(CozyFont.name(role))")
                        .font(.cozy("nunito", weight: 700, size: 11, relativeTo: .caption2))
                        .foregroundStyle(Cozy.Color.inkSoft)
                    Text(Self.sample).cozyText(role)
                        .background(Cozy.Color.leaf100.opacity(0.5))
                }
            }
        }
    }

    // MARK: Icon
    private var icons: some View {
        VStack(alignment: .leading, spacing: 10) {
            heading("Icon")
            Text("\(WordlyIcon.allCases.count) icon · viền lá = vẽ mới · icon nét nhuộm theo màu chữ")
                .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 76), spacing: 8)], spacing: 8) {
                ForEach(WordlyIcon.allCases, id: \.self) { icon in
                    let isNew = Self.newIcons.contains(icon)
                    VStack(spacing: 4) {
                        CozyIcon(icon: icon, size: 40).foregroundStyle(Cozy.Color.ink)
                        Text(icon.rawValue).font(.cozy("nunito", weight: 700, size: 10, relativeTo: .caption2))
                            .lineLimit(1).minimumScaleFactor(0.7)
                        if isNew {
                            Text("mới").font(.cozy("nunito", weight: 900, size: 9, relativeTo: .caption2))
                                .foregroundStyle(Cozy.Color.leaf700)
                        }
                    }
                    .padding(6)
                    .frame(maxWidth: .infinity, minHeight: 84)
                    .background(RoundedRectangle(cornerRadius: Cozy.Radius.sm).fill(Cozy.Color.card))
                    .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.sm)
                        .stroke(isNew ? Cozy.Color.leaf : Cozy.Color.line, lineWidth: isNew ? 2 : 1))
                }
            }
        }
    }

    // MARK: Nút
    private var buttons: some View {
        VStack(alignment: .leading, spacing: 12) {
            heading("Nút")
            ForEach(CozyButtonTone.allCases, id: \.self) { tone in
                Button(tone == .primary ? "Lưu từ này" : "Nút \(tone.rawValue)") {}
                    .buttonStyle(CozyButtonStyle(tone: tone, block: tone == .primary))
            }
            Button("Bắt đầu ôn (lg)") {}.buttonStyle(CozyButtonStyle(tone: .primary, size: .lg, block: true))
            HStack(spacing: 12) {
                Button("Đang lưu") {}.buttonStyle(CozyButtonStyle(tone: .primary, loading: true))
                Button("Tắt") {}.buttonStyle(CozyButtonStyle(tone: .sky)).disabled(true)
            }
            HStack(spacing: 12) {
                CozyIconButton(.kClose, label: "Đóng") {}
                CozyIconButton(.kSettings, label: "Cài đặt") {}
                CozyIconButton(.kSearch, label: "Tìm từ") {}
                CozyIconButton(.kBack, label: "Quay lại", size: 34, iconSize: 20) {}
            }
            Text(reduceMotion ? "Giảm chuyển động: BẬT, nút không lún, linh vật đứng yên"
                              : "Nhấn giữ nút để thấy lún; bật Giảm chuyển động thì tắt")
                .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
        }
    }

    // MARK: Thẻ, chip, CEFR, tiến độ
    private var cards: some View {
        VStack(alignment: .leading, spacing: 12) {
            heading("Thẻ, chip, CEFR, tiến độ")
            CozyCard {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Text("serendipity").cozyText(.title3)
                        CefrTag(level: "C1", showName: true)
                        Spacer()
                        CozyProBadge(small: true)
                    }
                    Text("sự tình cờ may mắn").cozyText(.body)
                    HStack(spacing: 6) {
                        Text("Độ nhớ").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        MemoryBar(reviewCount: 3, state: "review")
                        MemoryBar(reviewCount: 4, state: "relearning")
                    }
                    CozyProgressBar(value: 3, max: 5, label: "Tiến độ bài ôn")
                }
            }
            HStack(spacing: 8) {
                CozyChip(text: "12", icon: .kFlame)
                CozyChip(text: "Từ của tôi")
                CozyPill(text: "30 từ", icon: .kBook)
                CozyProBadge()
            }
            HStack(spacing: 6) {
                ForEach(["A1", "A2", "B1", "B2", "C1", "C2"], id: \.self) { CefrTag(level: $0) }
            }
            CozyFilterChips(options: [("all", "Tất cả"), ("new", "Mới"), ("review", "Cần ôn"), ("known", "Đã thuộc")],
                            selection: $filter)
        }
    }

    // MARK: Linh vật, toast
    private var mascots: some View {
        VStack(alignment: .leading, spacing: 12) {
            heading("Linh vật, toast")
            SpeechBubble(character: .cMochi, characterLabel: "Mochi", animate: true) {
                Text("Hôm nay ôn 5 từ thôi nè!")
            }
            SpeechBubble(character: .cBun) { Text("Tra gì nè?") }
            if showToast {
                CozyToast(message: "Đã xoá 1 từ", actionLabel: "Hoàn tác") { showToast = false }
                    .transition(.cozyToast(reduceMotion: reduceMotion))
            } else {
                Button("Hiện lại toast") {
                    withAnimation(CozyMotion.animation(.spring(duration: 0.3), reduceMotion: reduceMotion)) { showToast = true }
                }
                .buttonStyle(CozyButtonStyle(tone: .white))
            }
            CozyToast(icon: .kStar, message: "Đã lưu vào Từ của tôi")
        }
    }

    // MARK: Bo góc
    private var radii: some View {
        VStack(alignment: .leading, spacing: 10) {
            heading("Bo góc")
            HStack(spacing: 10) {
                ForEach([("sm", Cozy.Radius.sm), ("md", Cozy.Radius.md), ("lg", Cozy.Radius.lg), ("xl", Cozy.Radius.xl)], id: \.0) { r in
                    VStack {
                        RoundedRectangle(cornerRadius: r.1, style: .continuous).fill(Cozy.Color.leaf100).frame(width: 64, height: 64)
                        Text("\(r.0) \(Int(r.1))").cozyText(.bodySoft)
                    }
                }
            }
        }
        .padding(.bottom, 40)
    }
}
#endif
