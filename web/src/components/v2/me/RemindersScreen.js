"use client";

// Tôi › Thông báo nhắc ôn (Cozy). Logic, API, tự lưu, giới hạn khung giờ Free/Pro: useReminders (chung v1).
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import ProBadge from "@/components/ui/cozy/ProBadge";
import SettingRow, { SettingGroup } from "@/components/ui/cozy/SettingRow";
import Switch, { Segmented } from "@/components/ui/cozy/Switch";
import { openPaywall } from "@/components/pro/PaywallModal";
import { useReminders } from "@/components/profile/useReminders";
import { DAYS, FREQUENCIES, MAX_SLOTS, shortTime, slotTimeOptions, toggleDay, isSlotLocked, canAddSlot, canDeleteSlot } from "@/lib/reminders/schedule";
import SubPage, { LoadingRows } from "./SubPage";

export default function RemindersScreen() {
  const { phase, prefs, slots, saved, error, limit, retry, updatePrefs, addSlot, changeTime, deleteSlot } = useReminders();

  return (
    <SubPage title="Thông báo nhắc ôn" saved={saved}>
      {phase === "loading" && <LoadingRows />}
      {phase === "error" && (
        <Card className="flex flex-col gap-3">
          <p className="cz-text-body font-extrabold">Không tải được cài đặt.</p>
          <CozyButton tone="white" onClick={retry}>Thử lại</CozyButton>
        </Card>
      )}
      {phase === "ready" && (
        <>
          <SettingGroup footer="Thông báo gửi tới app Wordly trên iPhone.">
            <SettingRow
              icon="k-bell"
              title="Nhắc ôn từ"
              subtitle="Mỗi thông báo nhắc một từ, bấm vào để xem ngay"
              right={<Switch checked={prefs.enabled} onChange={(on) => updatePrefs({ ...prefs, enabled: on })} label="Nhắc ôn từ" />}
            />
          </SettingGroup>

          {prefs.enabled && (
            <>
              <SettingGroup title="Giờ gửi" footer="Chỉ chọn giờ tròn hoặc rưỡi.">
                {slots.length === 0 && <p className="px-4 py-3 cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Chưa có khung giờ nào.</p>}
                {slots.map((slot) => {
                  const locked = isSlotLocked(slot, slots, limit);
                  const options = slotTimeOptions(slot.send_time, slots.filter((s) => s.id !== slot.id).map((s) => s.send_time));
                  const time = shortTime(slot.send_time);
                  return (
                    <div key={slot.id} className="px-4 py-3 flex flex-col gap-1">
                      <div className="flex items-center gap-3">
                        <Icon name="k-timer" size={32} />
                        <span className="flex-1 cz-text-body font-extrabold">Gửi lúc</span>
                        {locked && (
                          <button type="button" onClick={() => openPaywall("limit_push_slots", limit)} aria-label="Khung giờ này chỉ gửi khi có Wordly Pro" style={{ border: "none", background: "none", padding: 0 }}>
                            <ProBadge size="sm" />
                          </button>
                        )}
                        <select
                          value={time}
                          onChange={(e) => changeTime(slot, e.target.value)}
                          aria-label={`Giờ gửi, đang chọn ${time}`}
                          className="cz-text-action px-3 py-2"
                          style={{ background: "var(--cz-bg)", color: "var(--cz-ink)", borderRadius: "var(--cz-radius-md)", border: "none", boxShadow: "inset 0 0 0 2px var(--cz-line-2)" }}
                        >
                          {options.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        {canDeleteSlot(slots.length) && (
                          <IconButton icon="k-trash" label={`Xoá khung giờ ${time}`} size={40} iconSize={22} onClick={() => deleteSlot(slot)} />
                        )}
                      </div>
                      {locked && <p className="cz-text-body-soft pl-11" style={{ color: "var(--cz-ink-soft)" }}>Khung giờ này chỉ gửi khi có Wordly Pro</p>}
                    </div>
                  );
                })}
                {slots.length < MAX_SLOTS && (
                  <SettingRow icon="k-plus" title="Thêm khung giờ" onClick={addSlot} right={canAddSlot(slots.length, limit) ? null : <ProBadge size="sm" />} />
                )}
              </SettingGroup>

              <SettingGroup title="Ngày gửi">
                <div className="px-4 py-3 flex flex-col gap-3">
                  <Segmented options={FREQUENCIES} value={prefs.frequency} onChange={(f) => updatePrefs({ ...prefs, frequency: f })} label="Tần suất" />
                  {prefs.frequency === "custom" && (
                    <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Ngày gửi">
                      {DAYS.map((d) => {
                        const on = prefs.custom_days.includes(d.value);
                        return (
                          <button
                            key={d.value}
                            type="button"
                            aria-pressed={on}
                            onClick={() => updatePrefs({ ...prefs, custom_days: toggleDay(d.value, prefs.custom_days) })}
                            className="cz-press cz-text-action"
                            style={{ height: 40, borderRadius: "var(--cz-radius-md)", border: "none", background: on ? "var(--cz-leaf-600)" : "var(--cz-bg)", color: on ? "#fff" : "var(--cz-ink-soft)", boxShadow: on ? "0 3px 0 var(--cz-leaf-700)" : "var(--cz-shadow-chip)" }}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </SettingGroup>
            </>
          )}
          {error && <p role="alert" className="cz-text-body-soft px-1" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
        </>
      )}
    </SubPage>
  );
}
