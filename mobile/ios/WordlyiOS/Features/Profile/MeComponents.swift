import SwiftUI

/// Danh thiếp (spec §4.5). Trước phase 5/6 chỉ có tên, CEFR, mục tiêu (+ Pro); không streak.
struct MeIdCard: View {
    let card: MeLogic.Card
    let email: String
    let isPro: Bool

    var body: some View {
        HStack(spacing: 12) {
            CozyIcon(icon: .cMochi, size: 62)
                .frame(width: 70, height: 70)
                .background(RoundedRectangle(cornerRadius: 24, style: .continuous).fill(Cozy.Color.card))
            VStack(alignment: .leading, spacing: 4) {
                Text(card.name).cozyText(.title2).lineLimit(1).minimumScaleFactor(0.8)
                    .opacity(card.named ? 1 : 0.85)
                if !email.isEmpty {
                    Text(email).cozyText(.bodySoft).lineLimit(1).opacity(0.9)
                }
                HStack(spacing: 6) {
                    if let cefr = card.cefr { meta(.kTarget, cefr) }
                    meta(.kPath, card.goal.title)
                    if isPro { CozyProBadge(small: true) }
                }
            }
            Spacer(minLength: 36)
        }
        .foregroundStyle(.white)
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            ZStack(alignment: .topTrailing) {
                RoundedRectangle(cornerRadius: 26, style: .continuous)
                    .fill(LinearGradient(colors: [Cozy.Color.leaf600, Cozy.Color.leaf700], startPoint: .topLeading, endPoint: .bottomTrailing))
                Circle().fill(.white.opacity(0.12)).frame(width: 150, height: 150).offset(x: 30, y: -40)
            }
            .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
        )
        .background(RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Cozy.Color.leaf700).offset(y: 6))
        .overlay(alignment: .topTrailing) {
            CozyIcon(icon: .kPencil, size: 24)
                .frame(width: 40, height: 40)
                .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(Cozy.Color.card))
                .padding(10)
                .accessibilityHidden(true)
        }
        .padding(.bottom, 6)
    }

    private func meta(_ icon: WordlyIcon, _ text: String) -> some View {
        HStack(spacing: 3) {
            CozyIcon(icon: icon, size: 18)
            Text(text).lineLimit(1)
        }
        .font(.cozy("baloo", weight: 800, size: 12, relativeTo: .caption))
        .foregroundStyle(Cozy.Color.ink)
        .padding(.leading, 3)
        .padding(.trailing, 8)
        .padding(.vertical, 1)
        .background(Capsule().fill(Cozy.Color.card))
    }
}

/// Nhóm dòng cài đặt: tiêu đề nhỏ + thẻ trắng, vạch ngăn giữa các dòng.
struct MeGroup<Content: View>: View {
    let title: String?
    var icon: WordlyIcon?
    var footer: String?
    /// Id cho UI test tìm đầu mục (staticText).
    var headerID: String?
    @ViewBuilder let content: () -> Content

    init(_ title: String?, icon: WordlyIcon? = nil, footer: String? = nil, headerID: String? = nil,
         @ViewBuilder content: @escaping () -> Content) {
        self.title = title
        self.icon = icon
        self.footer = footer
        self.headerID = headerID
        self.content = content
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if let title {
                HStack(spacing: 6) {
                    if let icon { CozyIcon(icon: icon, size: 24) }
                    Text(title).cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
                        .accessibilityAddTraits(.isHeader)
                        .accessibilityIdentifier(headerID ?? "")
                }
                .padding(.horizontal, 4)
            }
            _VariadicView.Tree(Divided()) { content() }
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Color.card))
                .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY))
                .padding(.bottom, Cozy.Shadow.cardY)
            if let footer {
                Text(footer).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft).padding(.horizontal, 4)
            }
        }
    }

    /// Chèn vạch ngăn giữa các dòng con.
    private struct Divided: _VariadicView_MultiViewRoot {
        func body(children: _VariadicView.Children) -> some View {
            VStack(spacing: 0) {
                ForEach(children) { child in
                    if child.id != children.first?.id {
                        Rectangle().fill(Cozy.Color.line).frame(height: 2)
                    }
                    child
                }
            }
        }
    }
}

/// Nội dung một dòng cài đặt (dùng trong NavigationLink / Link / Button).
struct MeRowLabel: View {
    let icon: WordlyIcon
    let title: String
    let subtitle: String?
    var danger = false
    var busy = false
    var chevron = true

    init(_ icon: WordlyIcon, _ title: String, _ subtitle: String?, danger: Bool = false, busy: Bool = false, chevron: Bool = true) {
        self.icon = icon
        self.title = title
        self.subtitle = subtitle
        self.danger = danger
        self.busy = busy
        self.chevron = chevron
    }

    var body: some View {
        HStack(spacing: 12) {
            CozyIcon(icon: icon, size: 32)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).cozyText(.body).fontWeight(.heavy)
                    .foregroundStyle(danger ? Cozy.Color.coral600 : Cozy.Color.ink)
                if let subtitle, !subtitle.isEmpty {
                    Text(subtitle).cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                }
            }
            .multilineTextAlignment(.leading)
            Spacer(minLength: 4)
            if busy {
                CozyPulse { CozyIcon(icon: .kSpinner, size: 22) }
            } else if chevron && !danger {
                CozyIcon(icon: .kChevron, size: 20)
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .frame(minHeight: 56)
        .contentShape(Rectangle())
    }
}

/// Dòng cài đặt bấm được (hành động).
struct MeRow: View {
    let label: MeRowLabel
    let action: () -> Void

    init(_ icon: WordlyIcon, _ title: String, _ subtitle: String?, danger: Bool = false, busy: Bool = false, action: @escaping () -> Void) {
        label = MeRowLabel(icon, title, subtitle, danger: danger, busy: busy)
        self.action = action
    }

    var body: some View {
        Button(action: action) { label }.buttonStyle(.plain)
    }
}

/// ⓪ Chọn mục tiêu (spec §4.1) trong sheet — Tôi → Mục tiêu. Lát F dùng lại `GoalPickerContent` cho người mới.
struct GoalPickerSheet: View {
    @ObservedObject var vm: ProfileViewModel
    @Environment(\.dismiss) private var dismiss
    @State private var error: String?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack {
                    Text("Mục tiêu").cozyText(.title2)
                    Spacer()
                    CozyIconButton(.kClose, label: "Đóng") { dismiss() }
                }
                GoalPickerContent(journeyGoal: vm.journeyGoal, learningGoal: vm.learningGoal, skill: vm.skillLevel,
                                  submitLabel: "Lưu mục tiêu", saving: vm.isSaving, error: error) { goal, comfort in
                    Task {
                        error = nil
                        if await vm.saveGoal(goal, comfort: comfort) { dismiss() } else { error = "Chưa lưu được, thử lại nhé." }
                    }
                }
            }
            .padding(20)
        }
        .background(Cozy.Color.bg.ignoresSafeArea())
        .presentationDetents([.large])
        .presentationDragIndicator(.visible)
    }
}

/// 4 con đường + 3 mức trình độ + nút lưu. Chọn sẵn theo JourneyGoal.choice (đoán từ learning_goal).
struct GoalPickerContent: View {
    let submitLabel: String
    let saving: Bool
    let error: String?
    let onSubmit: (JourneyGoal, ComfortLevel?) -> Void
    /// Mã accessibility cho nút lưu (cổng mục tiêu: "goalGate.start")
    var submitID: String?
    private let guessed: Bool
    @State private var goal: JourneyGoal?
    @State private var comfort: ComfortLevel?

    init(journeyGoal: String?, learningGoal: String?, skill: String?, submitLabel: String, saving: Bool, error: String?,
         submitID: String? = nil, onSubmit: @escaping (JourneyGoal, ComfortLevel?) -> Void) {
        self.submitID = submitID
        let c = JourneyGoal.choice(journeyGoal: journeyGoal, learningGoal: learningGoal, skill: skill)
        guessed = c.guessed
        _goal = State(initialValue: c.picked)
        _comfort = State(initialValue: c.comfort)
        self.submitLabel = submitLabel
        self.saving = saving
        self.error = error
        self.onSubmit = onSubmit
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            SpeechBubble {
                Text(guessed && goal != nil ? "Mình đoán bạn học để \(goal!.title.lowercased()), đúng không?" : "Bạn học tiếng Anh để…?")
            }
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                ForEach(JourneyGoal.allCases) { g in
                    let on = g == goal
                    Button { goal = g } label: {
                        VStack(spacing: 4) {
                            CozyIcon(icon: g.icon, size: 56)
                            Text(g.title).font(.cozy("nunito", weight: 800, size: 14, relativeTo: .subheadline))
                                .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.85)
                        }
                        .foregroundStyle(Cozy.Color.ink)
                        .frame(maxWidth: .infinity, minHeight: 104)
                        .padding(8)
                        .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(on ? Cozy.Color.leaf100 : Cozy.Color.card))
                        .overlay(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).stroke(on ? Cozy.Color.leaf600 : .clear, lineWidth: 3))
                        .background(RoundedRectangle(cornerRadius: Cozy.Radius.lg, style: .continuous).fill(Cozy.Shadow.cardColor).offset(y: Cozy.Shadow.cardY))
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? .isSelected : [])
                    .accessibilityIdentifier("goal.\(g.rawValue)")
                }
            }
            Text("Bạn nói tiếng Anh thế nào?").cozyText(.label).foregroundStyle(Cozy.Color.inkSoft)
            HStack(spacing: 8) {
                ForEach(ComfortLevel.allCases) { l in
                    let on = l == comfort
                    Button { comfort = l } label: {
                        Text(l.label).lineLimit(2).minimumScaleFactor(0.75).multilineTextAlignment(.center)
                    }
                    .buttonStyle(CozyButtonStyle(tone: on ? .primary : .white, block: true))
                    .accessibilityAddTraits(on ? .isSelected : [])
                }
            }
            if let error {
                Text(error).cozyText(.bodySoft).foregroundStyle(Cozy.Color.coral600)
            }
            Button(submitLabel) { if let goal { onSubmit(goal, comfort) } }
                .buttonStyle(CozyButtonStyle(tone: .primary, block: true, loading: saving))
                .disabled(goal == nil || saving)
                .accessibilityIdentifier(submitID ?? "goalPicker.submit")
        }
    }
}
