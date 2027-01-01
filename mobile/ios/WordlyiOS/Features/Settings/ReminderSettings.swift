import SwiftUI

// Cài đặt lịch nhắc — bật/tắt, tần suất (mỗi ngày / thứ 2–6 / tuỳ chỉnh ngày),
// 1–10 khung giờ theo mốc :00/:30, múi giờ theo máy.
@MainActor
final class ReminderSettingsViewModel: ObservableObject {
    static let defaultTime = "20:00"
    @Published var prefs = EmailPreferences(enabled: false, frequency: "daily", customDays: [1, 2, 3, 4, 5])
    @Published var slots: [EmailSlot] = []
    @Published var state: Loadable<Void> = .idle
    @Published var saving = false
    @Published var toast: String?
    @Published var error: String?
    let timezone = TimeZone.current.identifier
    /// Bản đã lưu trên server — tự lưu chỉ khi `prefs` khác bản này; lỗi thì trả về bản này.
    private(set) var savedPrefs: EmailPreferences?
    private var autosaveTask: Task<Void, Never>?

    /// Tự lưu (spec 2026-10-15 §5.4): 0,8 giây sau lần chạm cuối.
    func scheduleAutosave() {
        guard let savedPrefs, prefs != savedPrefs else { return }
        autosaveTask?.cancel()
        autosaveTask = Task {
            try? await Task.sleep(for: .milliseconds(800))
            guard !Task.isCancelled else { return }
            await save()
        }
    }

    func load() async {
        state = .loading
        do {
            async let p = APIClient.shared.fetchPushPreferences()
            async let s = APIClient.shared.fetchPushSlots()
            if let loaded = try await p {
                prefs = loaded
                if prefs.customDays.isEmpty { prefs.customDays = [1, 2, 3, 4, 5] }
            }
            savedPrefs = prefs
            slots = try await s
            state = .loaded(())
            // Múi giờ theo thiết bị để nhắc đến đúng giờ địa phương
            Task { try? await APIClient.shared.updateTimezone(timezone) }
        } catch {
            state = .failed("Không tải được cài đặt.")
        }
    }

    func save() async {
        saving = true
        error = nil
        defer { saving = false }
        do {
            let sent = prefs
            try await APIClient.shared.savePushPreferences(sent)
            savedPrefs = sent
            if sent.enabled && slots.isEmpty {
                // Bật lần đầu: server tự tạo khung 20:00
                slots = try await APIClient.shared.fetchPushSlots()
            }
            toast = sent.enabled ? "Đã lưu" : "Đã tắt nhắc ôn"
        } catch {
            self.error = (error as? APIError)?.serverMessage ?? "Lưu thất bại, thử lại nhé."
            // Không để màn hình hiện một cài đặt chưa lưu được
            if let savedPrefs { prefs = savedPrefs }
        }
    }

    func addSlot() async {
        guard ReminderScheduleLogic.canAddSlot(count: slots.count),
              let time = ReminderScheduleLogic.suggestedNewTime(existing: slots.map(\.sendTime), fallback: Self.defaultTime)
        else { return }
        do {
            slots.append(try await APIClient.shared.addPushSlot(time: time))
            error = nil
        } catch {
            if ProStore.shared.handle(error) { return }
            self.error = (error as? APIError)?.serverMessage ?? "Không thêm được khung giờ."
        }
    }

    /// Đổi giờ: kiểm ở máy trước (cùng luật server); server từ chối → trả giờ cũ + báo lỗi.
    func update(_ slot: EmailSlot, to time: String) async {
        guard String(slot.sendTime.prefix(5)) != String(time.prefix(5)) else { return } // chọn lại giờ cũ: không đổi gì
        let others = slots.filter { $0.id != slot.id }.map(\.sendTime)
        if let msg = ReminderScheduleLogic.conflict(for: time, others: others, current: slot.sendTime) { error = msg; return }
        guard let i = slots.firstIndex(where: { $0.id == slot.id }) else { return }
        let old = slots[i]
        slots[i] = EmailSlot(id: slot.id, sendTime: time)
        error = nil
        do {
            try await APIClient.shared.updatePushSlot(id: slot.id, time: time)
        } catch {
            if let j = slots.firstIndex(where: { $0.id == slot.id }) { slots[j] = old }
            self.error = (error as? APIError)?.serverMessage ?? "Không đổi được giờ, thử lại nhé."
        }
    }

    func delete(_ slot: EmailSlot) async {
        guard ReminderScheduleLogic.canDeleteSlot(count: slots.count) else { return }
        slots.removeAll { $0.id == slot.id }
        do { try await APIClient.shared.deletePushSlot(id: slot.id) }
        catch { await load() }
    }
}

/// Chọn giờ theo mốc :00/:30 — một dòng; bấm vào mở tấm nhỏ có bánh xe
/// (menu 48 mốc trước đây cao kín màn hình). "Xong" mới áp giờ đã chọn.
struct HalfHourPicker: View {
    let selection: String
    let options: [String]
    let onPick: (String) -> Void
    /// Có khi xoá được khung này (≥ 2 khung) — nút xoá nằm trong tấm chọn giờ (M2)
    var onDelete: (() -> Void)? = nil
    @State private var showing = false
    @State private var draft = ""

    private var current: String { String(selection.prefix(5)) }

    var body: some View {
        Button {
            draft = current
            showing = true
        } label: {
            HStack {
                Text("Gửi lúc").cozyText(.body).foregroundStyle(Cozy.Color.ink)
                Spacer()
                Text(current)
                    .font(.cozy("baloo", weight: 800, size: 17, relativeTo: .headline))
                    .monospacedDigit()
                    .foregroundStyle(Cozy.Color.ink)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 2)
                    .background(Capsule().fill(Cozy.Color.leaf100))
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Gửi lúc \(current)")
        .sheet(isPresented: $showing) {
            VStack(spacing: 0) {
                HStack {
                    Button("Huỷ") { showing = false }
                        .font(.cozy("nunito", weight: 800, size: 16, relativeTo: .callout))
                        .foregroundStyle(Cozy.Color.inkSoft)
                    Spacer()
                    Text("Chọn giờ gửi").cozyText(.title3).foregroundStyle(Cozy.Color.ink)
                    Spacer()
                    Button("Xong") {
                        showing = false
                        if draft != current { onPick(draft) }
                    }
                    .font(.cozy("baloo", weight: 800, size: 17, relativeTo: .headline))
                    .foregroundStyle(Cozy.Color.leaf700)
                }
                .padding(.horizontal, 20)
                .padding(.top, 20)

                Picker("Giờ gửi", selection: $draft) {
                    ForEach(options, id: \.self) { t in
                        Text(t).font(.cozy("baloo", weight: 800, size: 22, relativeTo: .title2)).monospacedDigit().tag(t)
                    }
                }
                .pickerStyle(.wheel)
                .labelsHidden()
                .frame(maxWidth: 220)

                if let onDelete {
                    Button {
                        showing = false
                        onDelete()
                    } label: {
                        HStack(spacing: 6) { CozyIcon(icon: .kTrash, size: 22); Text("Xoá khung giờ này") }
                    }
                    .buttonStyle(CozyButtonStyle(tone: .ghost))
                    .padding(.bottom, 8)
                }
            }
            .presentationDetents([.height(onDelete == nil ? 290 : 350)])
            .presentationDragIndicator(.visible)
            .presentationBackground(Cozy.Color.bg)
        }
    }
}

/// Lịch nhắc (màn Thông báo nhắc ôn): công tắc, khung giờ, ngày gửi — nhóm thẻ Cozy.
struct ReminderSettingsForm: View {
    @ObservedObject var vm: ReminderSettingsViewModel
    let toggleTitle: String
    let toggleSubtitle: String
    /// Chỉ gọi khi NGƯỜI DÙNG gạt công tắc — không gọi khi cài đặt tải về
    /// (màn Thông báo xin quyền iOS ở đây, không phải lúc mở màn).
    var onToggle: ((Bool) -> Void)? = nil
    @ObservedObject private var pro = ProStore.shared

    /// Miễn phí 1 khung, Pro tối đa 10 — chỉ khi server đang chặn (spec Pro §1, §3)
    private var slotLimit: Int { pro.showsLimits ? pro.status.limits.pushSlots.limit : ReminderScheduleLogic.maxSlots }

    /// Hết Pro còn nhiều khung: khung sớm nhất vẫn gửi, các khung sau 🔒 (giữ dữ liệu)
    private func isLocked(_ slot: EmailSlot) -> Bool {
        let order = vm.slots.map(\.sendTime).sorted()
        return ReminderAccess.isLocked(index: order.firstIndex(of: slot.sendTime) ?? 0, limit: slotLimit)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            let next = ReminderScheduleLogic.nextSend(vm.prefs, slots: vm.slots.map(\.sendTime), now: Date())
            MeGroup(nil) {
                CozyToggleRow(icon: .kBell, title: toggleTitle,
                              subtitle: next.map { "Lần tới: \(ReminderScheduleLogic.nextSendLabel($0, now: Date()))" } ?? toggleSubtitle,
                              subtitleTint: next == nil ? Cozy.Color.inkSoft : Cozy.Color.leaf700,
                              isOn: Binding(get: { vm.prefs.enabled }, set: { vm.prefs.enabled = $0; onToggle?($0) }))
            }

            if vm.prefs.enabled {
                // Luật gói đã nằm ở hàng "Thêm khung giờ 🔒Pro" — đầu mục chỉ cần tên (M1)
                MeGroup("Giờ gửi", footer: "Chỉ chọn giờ tròn hoặc rưỡi.") {
                    ForEach(vm.slots) { slot in
                        HStack(spacing: 12) {
                            CozyIcon(icon: .kTimer, size: 28)
                            HalfHourPicker(
                                selection: slot.sendTime,
                                options: ReminderScheduleLogic.options(
                                    current: slot.sendTime,
                                    others: vm.slots.filter { $0.id != slot.id }.map(\.sendTime)),
                                onPick: { t in Task { await vm.update(slot, to: t) } },
                                onDelete: ReminderScheduleLogic.canDeleteSlot(count: vm.slots.count)
                                    ? { Task { await vm.delete(slot) } } : nil)
                            if isLocked(slot) {
                                Button { pro.present(.limit(.pushSlots, slotLimit)) } label: { ProBadge(locked: true) }
                                    .buttonStyle(.plain)
                                    .accessibilityLabel("Khung giờ này chỉ gửi khi có Wordly Pro")
                            }
                        }
                        .cozyRow()
                    }
                    if ReminderScheduleLogic.canAddSlot(count: vm.slots.count) {
                        if ReminderAccess.canAdd(count: vm.slots.count, limit: slotLimit) {
                            Button { Task { await vm.addSlot() } } label: { addSlotLabel(locked: false) }
                                .buttonStyle(.plain)
                        } else {
                            // Khoe: vẫn thấy nút, chạm → paywall
                            Button { pro.present(.limit(.pushSlots, slotLimit)) } label: { addSlotLabel(locked: true) }
                                .buttonStyle(.plain)
                                .accessibilityIdentifier("addSlot.locked")
                        }
                    }
                }

                MeGroup("Ngày gửi") {
                    VStack(spacing: 12) {
                        CozySegmented(options: [(value: "daily", label: "Mỗi ngày"), (value: "weekdays", label: "Thứ 2–6"),
                                                (value: "custom", label: "Tuỳ chọn")],
                                      selection: $vm.prefs.frequency)
                        if vm.prefs.frequency == "custom" {
                            HStack(spacing: 6) {
                                ForEach(ReminderScheduleLogic.days) { day in
                                    let on = vm.prefs.customDays.contains(day.value)
                                    Button {
                                        vm.prefs.customDays = ReminderScheduleLogic.toggle(day: day.value, in: vm.prefs.customDays)
                                    } label: {
                                        Text(day.label)
                                            .font(.cozy("baloo", weight: 800, size: 15, relativeTo: .subheadline))
                                            .frame(maxWidth: .infinity, minHeight: 44)
                                            .foregroundStyle(on ? Cozy.Color.card : Cozy.Color.ink)
                                            .background(RoundedRectangle(cornerRadius: Cozy.Radius.sm, style: .continuous)
                                                .fill(on ? Cozy.Color.leaf600 : Cozy.Color.bg))
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityAddTraits(on ? .isSelected : [])
                                }
                            }
                        }
                    }
                    .cozyRow()
                }
            }

            if let e = vm.error {
                HStack(alignment: .top, spacing: 8) {
                    CozyIcon(icon: .kWarning, size: 24)
                    Text(e).cozyText(.bodySoft).foregroundStyle(Cozy.Color.ink)
                }
                .padding(.horizontal, 4)
            }
        }
    }

    private func addSlotLabel(locked: Bool) -> some View {
        HStack(spacing: 12) {
            CozyIcon(icon: .kPlus, size: 28).foregroundStyle(Cozy.Color.leaf700)
            Text("Thêm khung giờ").cozyText(.body).foregroundStyle(Cozy.Color.leaf700)
            Spacer()
            if locked { ProBadge(locked: true) }
        }
        .cozyRow()
        .contentShape(Rectangle())
    }
}
