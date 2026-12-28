"use client";

// Thông báo nhắc ôn — bản web của PushSettingsView + ReminderSettingsForm iOS.
// Cùng API với app (/api/push/preferences, /api/push/slots); tự lưu 0,8 giây
// sau lần chạm cuối như iOS (spec 2026-10-15 §5.4), không có nút "Lưu".
import { useEffect, useRef, useState } from "react";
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
import {
  DAYS, FREQUENCIES, MAX_SLOTS, DEFAULT_TIME, shortTime, slotTimeOptions, suggestedNewTime, toggleDay,
  slotLimit, isSlotLocked, canAddSlot, canDeleteSlot, slotConflict,
} from "@/lib/reminders/schedule";

const DEFAULT_PREFS = { enabled: false, frequency: "daily", custom_days: [1, 2, 3, 4, 5] };
const AUTOSAVE_MS = 800;

const getJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
const byTime = (a, b) => shortTime(a.send_time).localeCompare(shortTime(b.send_time));

async function send(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function loadAll() {
  return Promise.all([
    getJson("/api/push/preferences"),
    getJson("/api/push/slots"),
    getJson("/api/billing/status").catch(() => null),
  ]).then(([p, s, billing]) => {
    const loaded = p.preferences ? { ...DEFAULT_PREFS, ...p.preferences } : DEFAULT_PREFS;
    if (!loaded.custom_days?.length) loaded.custom_days = DEFAULT_PREFS.custom_days;
    return { prefs: loaded, slots: (s.slots || []).sort(byTime), billing };
  });
}

export default function RemindersPage() {
  const [phase, setPhase] = useState("loading"); // loading | error | ready
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [slots, setSlots] = useState([]);
  const [billing, setBilling] = useState(null);
  const [saved, setSaved] = useState(""); // "Đã lưu" | "Đã tắt nhắc ôn" | ""
  const [error, setError] = useState("");
  const savedPrefs = useRef(DEFAULT_PREFS);
  const timer = useRef(null);
  const toastTimer = useRef(null);

  const apply = ({ prefs: p, slots: s, billing: b }) => {
    savedPrefs.current = p;
    setPrefs(p);
    setSlots(s);
    setBilling(b);
    setPhase("ready");
  };

  useEffect(() => {
    loadAll().then(apply).catch(() => setPhase("error"));
    return () => { clearTimeout(timer.current); clearTimeout(toastTimer.current); };
  }, []);

  const retry = () => { setPhase("loading"); loadAll().then(apply).catch(() => setPhase("error")); };

  const flash = (msg) => {
    setSaved(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setSaved(""), 2000);
  };

  const savePrefs = async (sent) => {
    const r = await send("/api/push/preferences", "PUT", sent).catch(() => ({ ok: false, data: {} }));
    if (!r.ok) {
      setError(r.data?.error || "Lưu thất bại, thử lại nhé.");
      setPrefs(savedPrefs.current); // không để màn hình hiện cài đặt chưa lưu được
      return;
    }
    savedPrefs.current = sent;
    setError("");
    flash(sent.enabled ? "Đã lưu" : "Đã tắt nhắc ôn");
    // Bật lần đầu: server tự tạo khung 20:00
    if (sent.enabled) getJson("/api/push/slots").then((s) => setSlots((s.slots || []).sort(byTime))).catch(() => {});
  };

  const updatePrefs = (next) => {
    setPrefs(next);
    clearTimeout(timer.current);
    if (JSON.stringify(next) === JSON.stringify(savedPrefs.current)) return;
    timer.current = setTimeout(() => savePrefs(next), AUTOSAVE_MS);
  };

  const limit = slotLimit(billing);

  const addSlot = async () => {
    if (!canAddSlot(slots.length, limit)) { openPaywall("limit_push_slots", limit); return; }
    const time = suggestedNewTime(slots.map((s) => s.send_time), DEFAULT_TIME);
    if (!time) return;
    const r = await send("/api/push/slots", "POST", { send_time: time }).catch(() => ({ ok: false, status: 0, data: {} }));
    if (r.status === 402) return; // paywall toàn cục đã mở (lib/web-client.js)
    if (!r.ok) { setError(r.data?.error || "Không thêm được khung giờ."); return; }
    setError("");
    setSlots((list) => [...list, r.data.slot].sort(byTime));
    flash("Đã lưu");
  };

  const changeTime = async (slot, time) => {
    if (!time || shortTime(slot.send_time) === time) return;
    const others = slots.filter((s) => s.id !== slot.id).map((s) => s.send_time);
    const conflict = slotConflict(time, others, slot.send_time);
    if (conflict) { setError(conflict); return; }
    setSlots((list) => list.map((s) => (s.id === slot.id ? { ...s, send_time: time } : s)).sort(byTime));
    setError("");
    const r = await send("/api/push/slots", "PUT", { id: slot.id, send_time: time }).catch(() => ({ ok: false, data: {} }));
    if (!r.ok) {
      setSlots((list) => list.map((s) => (s.id === slot.id ? slot : s)).sort(byTime));
      setError(r.data?.error || "Không đổi được giờ, thử lại nhé.");
      return;
    }
    flash("Đã lưu");
  };

  const deleteSlot = async (slot) => {
    if (!canDeleteSlot(slots.length)) return;
    setSlots((list) => list.filter((s) => s.id !== slot.id));
    const r = await send(`/api/push/slots?id=${encodeURIComponent(slot.id)}`, "DELETE").catch(() => ({ ok: false, data: {} }));
    if (!r.ok) {
      setError(r.data?.error || "Không xoá được khung giờ.");
      getJson("/api/push/slots").then((s) => setSlots((s.slots || []).sort(byTime))).catch(() => {});
      return;
    }
    flash("Đã lưu");
  };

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
