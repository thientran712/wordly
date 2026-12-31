import SwiftUI

/// Luôn giao diện sáng (spec §9-D3, bỏ hẳn chế độ tối 29/12).
enum AppAppearance {
    static let colorScheme: ColorScheme = .light
}

/// Hành trình (Phase 4 làm thật). Phase 2: "sắp có" + Luyện nói tự do đặt tạm ở đây (spec §4.3, §8).
struct JourneyTabView: View {
    var body: some View {
        NavigationStack {
            ComingSoonView(
                title: "Hành trình",
                line: "Mình đang vẽ bản đồ các chặng: sân bay, quán cà phê, phỏng vấn… Sắp xong rồi!"
            ) {
                NavigationLink { SpeakSpinnerView() } label: {
                    ShortcutCard(icon: .kSpinner, title: "Luyện nói tự do",
                                 detail: "Quay chủ đề IELTS, phỏng vấn, Deep Talk rồi nói thử.")
                }
                .buttonStyle(.plain)
                .accessibilityIdentifier("journeyFreeSpeak")
            }
            .toolbar(.hidden, for: .navigationBar)
        }
    }
}

/// Thi đấu (Phase 6, spec riêng). Phase 2: "sắp có".
struct ArenaTabView: View {
    var body: some View {
        ComingSoonView(
            title: "Thi đấu",
            line: "Giải đấu tuần đang được chuẩn bị. Bạn cứ lưu từ và ôn đều, tới lúc mở là có lợi thế ngay.",
            character: .cCat
        ) { EmptyView() }
    }
}

/// Ôn tập: tạm gồm phần ôn (quiz, sổ tay câu) và Sổ từ (màn cũ). Lát C vẽ lại thành hộp thư + Sổ từ 3 đoạn.
struct ReviewTabView: View {
    @EnvironmentObject private var router: AppRouter

    var body: some View {
        // Xếp dọc (không dùng safeAreaInset): hub cũ tự có safeAreaInset picker → hai lớp chồng nhau bị cắt.
        VStack(spacing: 0) {
            if !router.tabBarHidden {
                CozyFilterChips(options: AppRouter.ReviewSection.allCases.map { (value: $0, label: $0.title) },
                                selection: $router.reviewSection)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Cozy.Color.bg)
                    .accessibilityIdentifier("reviewSection")
            }
            Group {
                switch router.reviewSection {
                case .practice: ReviewHubView()
                case .notebook: VocabularyHubView()
                }
            }
            .frame(maxHeight: .infinity)
        }
    }
}

struct ComingSoonView<Extra: View>: View {
    let title: String
    let line: String
    var character: WordlyIcon = .cMochi
    @ViewBuilder let extra: () -> Extra

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Text(title).cozyText(.title1).accessibilityAddTraits(.isHeader)
                SpeechBubble(character: character, animate: true) { Text(line) }
                extra()
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
    }
}

struct ShortcutCard: View {
    let icon: WordlyIcon
    let title: String
    let detail: String

    var body: some View {
        CozyCard {
            HStack(spacing: 14) {
                CozyIcon(icon: icon, size: 36)
                    .frame(width: 56, height: 56)
                    .background(RoundedRectangle(cornerRadius: Cozy.Radius.md, style: .continuous).fill(Cozy.Color.lilac100))
                VStack(alignment: .leading, spacing: 4) {
                    Text(title).cozyText(.title3)
                    Text(detail).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }
                Spacer(minLength: 0)
                CozyIcon(icon: .kChevron, size: 22).foregroundStyle(Cozy.Color.inkSoft)
            }
        }
        .accessibilityElement(children: .combine)
    }
}
