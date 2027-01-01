import SwiftUI

/// Giá trị chọn sẵn cho cổng mục tiêu, lấy từ hồ sơ đã tải.
struct GoalSeed: Equatable {
    var journeyGoal: String?
    var learningGoal: String?
    var skill: String?

    init(_ profile: UserProfile?) {
        journeyGoal = profile?.journeyGoal
        learningGoal = profile?.learningGoal
        skill = profile?.skillLevel
    }
}

/// ⓪ Chọn mục tiêu sau đăng nhập (spec §4.1) — toàn màn, không có đường bỏ qua.
/// Người mới: "Bạn học tiếng Anh để…?"; người cũ: một lần, chọn sẵn theo learning_goal
/// ("Mình đoán bạn học để…"). Ghi qua PUT /api/profile (journey_goal + skill_level nếu đổi mức).
struct GoalGateView: View {
    let seed: GoalSeed
    let onDone: () -> Void

    @State private var saving = false
    @State private var error: String?

    var body: some View {
        ZStack {
            Cozy.Color.bg.ignoresSafeArea()
            ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                StepDots(current: 0, total: 2)
                    .frame(maxWidth: .infinity)
                    .padding(.top, 8)
                Text("Chọn mục tiêu").cozyText(.title1).foregroundStyle(Cozy.Color.ink)
                GoalPickerContent(journeyGoal: seed.journeyGoal, learningGoal: seed.learningGoal, skill: seed.skill,
                                  submitLabel: "Bắt đầu", saving: saving, error: error, submitID: "goalGate.start") { goal, comfort in
                    Task { await save(goal, comfort) }
                }
                Text("Đổi lại bất cứ lúc nào ở Tôi → Mục tiêu.")
                    .cozyText(.bodySoft).foregroundStyle(Cozy.Color.inkSoft)
                    .frame(maxWidth: .infinity)
                    .multilineTextAlignment(.center)
            }
            .padding(20)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("goalGate")
    }

    private func save(_ goal: JourneyGoal, _ comfort: ComfortLevel?) async {
        saving = true
        error = nil
        do {
            _ = try await APIClient.shared.updateProfile(
                name: nil, skillLevel: ComfortLevel.skillToSave(current: seed.skill, chosen: comfort),
                learningGoal: nil, journeyGoal: goal.rawValue)
            onDone()
        } catch {
            self.error = "Chưa lưu được, thử lại nhé."
        }
        saving = false
    }
}

/// Chấm bước (mục tiêu → thiết lập): chấm hiện tại dài, màu lá.
struct StepDots: View {
    let current: Int
    let total: Int

    var body: some View {
        HStack(spacing: 6) {
            ForEach(0..<total, id: \.self) { i in
                Capsule()
                    .fill(i == current ? Cozy.Color.leaf600 : Cozy.Color.line2)
                    .frame(width: i == current ? 24 : 8, height: 8)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Bước \(current + 1) trên \(total)")
    }
}
