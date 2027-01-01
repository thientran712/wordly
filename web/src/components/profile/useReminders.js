"use client";

// State + API của trang Thông báo nhắc ôn (/api/push/preferences, /api/push/slots), tự lưu
// 0,8 giây sau lần chạm cuối. Tách khỏi page.js để bản cũ (v1) và bản Cozy (v2) dùng chung.
import { useEffect, useRef, useState } from "react";
import { openPaywall } from "@/components/pro/PaywallModal";
import { DEFAULT_TIME, shortTime, suggestedNewTime, slotLimit, canAddSlot, canDeleteSlot, slotConflict } from "@/lib/reminders/schedule";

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

export function useReminders() {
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

  return { phase, prefs, slots, saved, error, limit, retry, updatePrefs, addSlot, changeTime, deleteSlot };
}
