"use client";

// Thông báo nhắc ôn — bản web của PushSettingsView + ReminderSettingsForm iOS.
// Cùng API với app (/api/push/preferences, /api/push/slots); tự lưu 0,8 giây
// sau lần chạm cuối như iOS (spec 2026-10-15 §5.4), không có nút "Lưu".
import { Check, Clock, Lock, Plus, Trash2 } from "lucide-react";
import BackButton from "@/components/ui/BackButton";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Dropdown from "@/components/ui/Dropdown";
import HubTabs from "@/components/ui/HubTabs";
import Switch from "@/components/ui/Switch";
import SettingRow, { SettingGroup } from "@/components/ui/SettingRow";
import { openPaywall } from "@/components/pro/PaywallModal";
import { useReminders } from "@/components/profile/useReminders";
import { DAYS, FREQUENCIES, MAX_SLOTS, shortTime, slotTimeOptions, toggleDay, isSlotLocked, canAddSlot, canDeleteSlot } from "@/lib/reminders/schedule";

export default function RemindersV1() {
  const { phase, prefs, slots, saved, error, limit, retry, updatePrefs, addSlot, changeTime, deleteSlot } = useReminders();

  return (
    <main className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 py-8 pb-16">
      <div className="flex items-center gap-3 mb-6">
        <BackButton fallbackHref="/profile" />
        <h1 className="text-xl font-bold flex-1" style={{ color: "var(--ink)" }}>Thông báo nhắc ôn</h1>
        {saved && (
          <span role="status" className="flex items-center gap-1 text-[13px] font-semibold" style={{ color: "var(--electric-text)" }}>
            <Check size={14} /> {saved}
          </span>
        )}
      </div>

      {phase === "loading" && (
        <div className="grid gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-2xl animate-pulse" style={{ background: "var(--hover-bg)" }} />)}
        </div>
      )}

      {phase === "error" && (
        <Card padding="1.25rem">
          <p className="font-semibold mb-3" style={{ color: "var(--ink)" }}>Không tải được cài đặt.</p>
          <Button variant="secondary" onClick={retry}>Thử lại</Button>
        </Card>
      )}

      {phase === "ready" && (
        <>
          <SettingGroup footer="Thông báo gửi tới app Wordly trên iPhone.">
            <SettingRow
              title="Nhắc ôn từ"
              subtitle="Mỗi thông báo nhắc một từ, bấm vào để xem ngay"
              right={<Switch checked={prefs.enabled} onChange={(on) => updatePrefs({ ...prefs, enabled: on })} label="Nhắc ôn từ" />}
            />
          </SettingGroup>

          {prefs.enabled && (
            <>
              <SettingGroup title="Giờ gửi" footer="Chỉ chọn giờ tròn hoặc rưỡi.">
                {slots.length === 0 && (
                  <p className="px-4 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>Chưa có khung giờ nào.</p>
                )}
                {slots.map((slot) => {
                  const locked = isSlotLocked(slot, slots, limit);
                  const options = slotTimeOptions(slot.send_time, slots.filter((s) => s.id !== slot.id).map((s) => s.send_time));
                  return (
                    <div key={slot.id} className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Clock size={16} className="shrink-0" style={{ color: "var(--electric-text)" }} />
                        <span className="flex-1 text-[15px]" style={{ color: "var(--ink)" }}>Gửi lúc</span>
                        {locked && (
                          <button type="button" onClick={() => openPaywall("limit_push_slots", limit)} className="no-min-h"
                            aria-label="Khung giờ này chỉ gửi khi có Wordly Pro">
                            <Badge tone="pro"><Lock size={10} /> PRO</Badge>
                          </button>
                        )}
                        <Dropdown
                          value={shortTime(slot.send_time)}
                          onChange={(t) => changeTime(slot, t)}
                          options={options.map((t) => ({ value: t, label: t }))}
                          allLabel={null}
                          ariaLabel={`Giờ gửi, đang chọn ${shortTime(slot.send_time)}`}
                        />
                        {canDeleteSlot(slots.length) && (
                          <Button variant="ghost" size="sm" iconOnly icon={Trash2} onClick={() => deleteSlot(slot)}
                            aria-label={`Xoá khung giờ ${shortTime(slot.send_time)}`} title="Xoá khung giờ này" />
                        )}
                      </div>
                      {locked && (
                        <p className="text-xs mt-1.5 pl-7" style={{ color: "var(--ink-soft)" }}>Khung giờ này chỉ gửi khi có Wordly Pro</p>
                      )}
                    </div>
                  );
                })}
                {slots.length < MAX_SLOTS && (
                  <SettingRow
                    icon={Plus}
                    title="Thêm khung giờ"
                    onClick={addSlot}
                    right={canAddSlot(slots.length, limit) ? null : <Badge tone="pro"><Lock size={10} /> PRO</Badge>}
                  />
                )}
              </SettingGroup>

              <SettingGroup title="Ngày gửi">
                <div className="px-4 py-3 grid gap-3">
                  <HubTabs tabs={FREQUENCIES} value={prefs.frequency} onChange={(f) => updatePrefs({ ...prefs, frequency: f })} label="Tần suất" />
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
                            className="no-min-h h-9 rounded-xl text-[13px] font-bold transition-colors"
                            style={{ background: on ? "var(--electric)" : "var(--hover-bg)", color: on ? "var(--on-electric)" : "var(--ink-soft)" }}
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

          {error && <p role="alert" className="text-sm px-1" style={{ color: "var(--error-text)" }}>{error}</p>}
        </>
      )}
    </main>
  );
}
