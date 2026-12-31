import SwiftUI

// Mảnh giao diện màn Dịch Cozy ①②③ (spec §4.2, plan Phase 2 lát B). Chỉ trình bày —
// logic ở TranslateViewModel / TranslateCozy, giống web components/v2/translate.

/// Đầu màn: linh vật + "Wordly Dịch / Tra gì nè?".
struct TranslateHeader: View {
    var body: some View {
        HStack(spacing: 12) {
            CozyIcon(icon: .cMochi, size: 52)
            VStack(alignment: .leading, spacing: 0) {
                Text("Wordly Dịch").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                Text("Tra gì nè?").cozyText(.title1).foregroundStyle(Cozy.Color.ink)
            }
            Spacer()
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }
}

/// Đổi chiều dịch: nhãn EN/VI + nút k-swap.
struct CozyLangSwitch: View {
    let source: String
    let target: String
    let sourceCode: String
    let targetCode: String
    let onFlip: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            pill(sourceCode, source, strong: false)
            CozyIconButton(.kSwap, label: "Đổi chiều dịch", action: onFlip)
            pill(targetCode, target, strong: true)
        }
    }

    private func pill(_ code: String, _ name: String, strong: Bool) -> some View {
        HStack(spacing: 6) {
            Text(code)
                .cozyText(.label)
                .padding(.horizontal, 6).padding(.vertical, 1)
                .background(RoundedRectangle(cornerRadius: 8).fill(strong ? Cozy.Color.leaf100 : Cozy.Color.sky100))
                .accessibilityHidden(true)
            Text(name).cozyText(.title3)
        }
        .foregroundStyle(strong ? Cozy.Color.leaf700 : Cozy.Color.ink)
        .frame(maxWidth: .infinity)
    }
}

/// Nút công cụ (Dán / Nói / Ảnh): hết lượt → k-lock, bấm mở paywall đúng mã (gọi ở ngoài).
struct CozyToolButton: View {
    let icon: WordlyIcon
    let title: String
    let accessibility: String
    var locked = false
    var busy = false
    var active = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 6) {
                if busy {
                    ProgressView().frame(width: 24, height: 24)
                } else {
                    CozyIcon(icon: icon, size: 24)
                }
                Text(title).font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
            }
            .foregroundStyle(active ? Cozy.Color.coral600 : Cozy.Color.ink)
            .padding(.leading, 8).padding(.trailing, 14)
            .frame(minHeight: 44)
            .background(Capsule().fill(active ? Cozy.Color.coral100 : Cozy.Color.bg))
            .overlay(Capsule().stroke(Cozy.Color.line, lineWidth: 2))
            .overlay(alignment: .topTrailing) {
                if locked {
                    CozyIcon(icon: .kLock, size: 16)
                        .frame(width: 22, height: 22)
                        .background(Circle().fill(Cozy.Color.butter100))
                        .offset(x: 6, y: -6)
                }
            }
        }
        .buttonStyle(.plain)
        .disabled(busy)
        .accessibilityLabel(accessibility)
        .accessibilityValue(locked ? "Hết lượt hôm nay, mở khoá với Pro" : "")
    }
}

/// Thẻ mục tiêu ngày "Lưu 3 từ mới hôm nay" — chỉ thanh tiến độ (XP từ Phase 5).
struct DailyGoalCard: View {
    let savedToday: Int

    var body: some View {
        let g = TranslateCozy.dailyGoalProgress(savedToday: savedToday)
        CozyCard {
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 12) {
                    CozyIcon(icon: g.complete ? .kTrophy : .kTarget, size: 36)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Lưu \(g.target) từ mới hôm nay").cozyText(.title3)
                        Text(g.complete ? "Xong mục tiêu hôm nay rồi, giỏi quá!" : "Đã lưu \(g.done)/\(g.target) từ")
                            .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    }
                }
                CozyProgressBar(value: Double(g.done), max: Double(g.target),
                                label: "Mục tiêu lưu từ hôm nay", toneKey: g.complete ? "mint-600" : "leaf")
            }
        }
        .accessibilityIdentifier("dailyGoal")
    }
}

/// Chip "Vừa tra" + "Xem hết" mở sheet Lịch sử.
struct RecentLookupsCard: View {
    let items: [TranslateCozy.Recent]
    let onPick: (TranslateCozy.Recent) -> Void
    let onSeeAll: () -> Void

    var body: some View {
        CozyCard {
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 8) {
                    CozyIcon(icon: .kHistory, size: 28)
                    Text("Vừa tra").cozyText(.title3)
                    Spacer()
                    Button("Xem hết", action: onSeeAll)
                        .font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
                        .foregroundStyle(Cozy.Color.leaf700)
                        .frame(minHeight: 44)
                        .accessibilityIdentifier("historySeeAll")
                }
                if items.isEmpty {
                    Text("Từ bạn tra sẽ hiện ở đây.").cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                } else {
                    RecentChipRow(items: items, onPick: onPick)
                }
            }
        }
    }
}

private struct RecentChipRow: View {
    let items: [TranslateCozy.Recent]
    let onPick: (TranslateCozy.Recent) -> Void

    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(items, id: \.self) { r in
                    Button { onPick(r) } label: {
                        Text(r.text)
                            .lineLimit(1)
                            .font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
                            .foregroundStyle(Cozy.Color.ink)
                            .padding(.horizontal, 14)
                            .frame(minHeight: 44)
                            .background(Capsule().fill(Cozy.Color.bg))
                            .overlay(Capsule().stroke(Cozy.Color.line, lineWidth: 2))
                    }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("recent.\(r.text)")
                }
            }
            .padding(.vertical, 2)
        }
    }
}

/// ② Thẻ từ: từ + nghĩa chính, IPA US/UK có nút phát, từ loại, nghĩa đánh số + ví dụ.
/// "Hỏi Alex" ẩn (§9-D4) — bật lại theo cờ alexPracticeEnabled.
struct CozyWordCard: View {
    let detail: DictionaryDetail
    let meaning: String
    @ObservedObject var tts: TTSManager

    var body: some View {
        CozyCard {
            VStack(alignment: .leading, spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(detail.word).cozyText(.display).foregroundStyle(Cozy.Color.ink)
                    if !meaning.isEmpty {
                        Text(meaning).cozyText(.title3).foregroundStyle(Cozy.Color.leaf700)
                    }
                }
                HStack(spacing: 8) {
                    ipa("US", detail.phoneticUs, lang: "en-US")
                    ipa("UK", detail.phoneticUk, lang: "en-GB")
                }
                ForEach(detail.meanings) { m in
                    VStack(alignment: .leading, spacing: 8) {
                        Text(Self.posLabel(m.pos))
                            .cozyText(.label)
                            .foregroundStyle(Cozy.Color.lilac600)
                            .padding(.horizontal, 10).padding(.vertical, 1)
                            .background(Capsule().fill(Cozy.Color.lilac100))
                        ForEach(Array(m.defs.enumerated()), id: \.offset) { i, sense in
                            HStack(alignment: .top, spacing: 8) {
                                Text("\(i + 1).").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft).frame(minWidth: 18, alignment: .leading)
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(sense.defVi.isEmpty ? sense.def : sense.defVi).cozyText(.body)
                                    if !sense.defVi.isEmpty {
                                        Text(sense.def).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                                    }
                                    if !sense.example.isEmpty {
                                        Text("“\(sense.example)”")
                                            .cozyText(.bodySoft).italic()
                                            .foregroundStyle(Cozy.Color.inkSoft)
                                            .padding(.leading, 8)
                                            .overlay(alignment: .leading) { Rectangle().fill(Cozy.Color.leaf100).frame(width: 3) }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        .accessibilityIdentifier("wordCard")
    }

    @ViewBuilder
    private func ipa(_ accent: String, _ text: String, lang: String) -> some View {
        Button { tts.toggle(detail.word, lang: lang) } label: {
            HStack(spacing: 6) {
                CozyIcon(icon: .kSpeaker, size: 22)
                Text(accent).cozyText(.label)
                if !text.isEmpty { Text(text).font(.system(size: 14, design: .monospaced)) }
            }
            .foregroundStyle(Cozy.Color.ink)
            .padding(.leading, 6).padding(.trailing, 12)
            .frame(minHeight: 44)
            .background(Capsule().fill(Cozy.Color.sky100))
        }
        .buttonStyle(.plain)
        .speakLocked(tts, text: detail.word, lang: lang)
        .accessibilityLabel("Phát âm giọng \(accent == "US" ? "Mỹ" : "Anh")")
    }

    static func posLabel(_ pos: String) -> String {
        switch pos {
        case "noun": "Danh từ"
        case "verb": "Động từ"
        case "adjective": "Tính từ"
        case "adverb": "Trạng từ"
        case "pronoun": "Đại từ"
        case "preposition": "Giới từ"
        case "conjunction": "Liên từ"
        case "interjection", "exclamation": "Thán từ"
        default: pos
        }
    }
}

/// Hết lượt tra từ mới (Free): phần nghĩa mờ + "Mở khoá với Pro".
struct LockedWordCard: View {
    let onUnlock: () -> Void

    var body: some View {
        Button(action: onUnlock) {
            CozyCard {
                VStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("/ˈsæmpəl/ · noun").cozyText(.body)
                        Text("1. Nghĩa chi tiết, ví dụ và cách dùng…").cozyText(.body)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .blur(radius: 5).opacity(0.5)
                    .accessibilityHidden(true)
                    CozyIcon(icon: .kLock, size: 32)
                    Text("Hết lượt tra từ mới hôm nay").cozyText(.body)
                    Text("Mở khoá với Pro").cozyText(.title3).foregroundStyle(Cozy.Color.leaf700)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("dictionary.locked")
    }
}

/// Sheet Lịch sử: đủ chức năng cũ (mở lại, xoá, xoá hết, hoàn tác) — dùng lại HistoryView.
struct TranslateHistorySheet: View {
    let reloadToken: Int
    let onPick: (TranslateHistoryEntry) -> Void

    var body: some View {
        ScrollView {
            HistoryView(isEmbedded: true, reloadToken: reloadToken, onPick: onPick)
                .padding(.horizontal, 16)
                .padding(.top, 24)
        }
        .accessibilityIdentifier("historySheet")
        .background(Cozy.Color.bg.ignoresSafeArea())
        .presentationDetents([.large])
        .presentationDragIndicator(.visible)
    }
}
