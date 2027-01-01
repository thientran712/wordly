import SwiftUI

/// Sửa tên, trình độ, mục tiêu học. Tự lưu như màn Thông báo nhắc ôn (review UI
/// 11/11, P4): đổi picker là lưu ngay; tên lưu khi bấm Xong trên bàn phím hoặc rời màn.
struct EditProfileView: View {
    @ObservedObject var vm: ProfileViewModel
    @State private var name = ""
    @State private var skillLevel = "B1"
    @State private var learningGoal = "daily"
    @State private var loaded = false
    @State private var errorMsg: String?
    @State private var justSaved = false

    private var hasChanges: Bool {
        name.trimmingCharacters(in: .whitespaces) != vm.name || skillLevel != vm.skillLevel || learningGoal != vm.learningGoal
    }

    @FocusState private var nameFocused: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                MeGroup("Tên hiển thị") {
                    TextField("Tên của bạn", text: $name)
                        .focused($nameFocused)
                        .textInputAutocapitalization(.words)
                        .submitLabel(.done)
                        .onSubmit { Task { await save() } }
                        .wordlyInputStyle(focused: nameFocused)
                        .cozyRow()
                }
                MeGroup("Trình độ") {
                    FlowLayout(spacing: 8) {
                        ForEach(ProfileViewModel.levels, id: \.self) { lv in
                            FilterChip(label: VocabCatalog.levelLabels[lv] ?? lv, isSelected: skillLevel == lv) { skillLevel = lv }
                        }
                    }
                    .cozyRow()
                }
                // "Mục tiêu" giờ là mục tiêu Hành trình (Tôi → Mục tiêu); learning_goal chỉ chọn chủ đề kho từ
                MeGroup("Chủ đề từ mới",
                        footer: "Wordly dùng trình độ và chủ đề để chọn từ mới phù hợp xen vào widget của bạn.") {
                    FlowLayout(spacing: 8) {
                        ForEach(ProfileViewModel.goals, id: \.0) { g in
                            FilterChip(label: g.1, isSelected: learningGoal == g.0) { learningGoal = g.0 }
                        }
                    }
                    .cozyRow()
                }
                if let errorMsg {
                    HStack(alignment: .top, spacing: 8) {
                        CozyIcon(icon: .kWarning, size: 24)
                        Text(errorMsg).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
                    }
                }
            }
            .padding(16)
        }
        .scrollDismissesKeyboard(.interactively)
        .screenBackground()
        .navigationTitle("Hồ sơ học tập")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Cozy.Color.bg, for: .navigationBar)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                if vm.isSaving {
                    CozyPulse { CozyIcon(icon: .kSpinner, size: 22) }
                } else if justSaved {
                    HStack(spacing: 4) { CozyIcon(icon: .kCheck, size: 20); Text("Đã lưu") }
                        .font(.cozy("nunito", weight: 800, size: 14, relativeTo: .footnote))
                        .foregroundStyle(Cozy.Color.leaf700)
                }
            }
        }
        .onAppear {
            guard !loaded else { return }
            loaded = true
            name = vm.name
            skillLevel = vm.skillLevel
            learningGoal = vm.learningGoal
        }
        .onChange(of: skillLevel) { if loaded { Task { await save() } } }
        .onChange(of: learningGoal) { if loaded { Task { await save() } } }
        // Rời màn khi đang sửa tên dở → vẫn lưu
        .onDisappear { if hasChanges { Task { await save() } } }
    }

    private func save() async {
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        guard hasChanges, !trimmed.isEmpty else { return }   // tên rỗng: giữ tên cũ, không lưu
        errorMsg = nil
        if await vm.save(name: trimmed, skillLevel: skillLevel, learningGoal: learningGoal) {
            justSaved = true
            try? await Task.sleep(for: .seconds(2))
            justSaved = false
        } else {
            errorMsg = "Không lưu được, kiểm tra kết nối rồi thử lại."
        }
    }
}
