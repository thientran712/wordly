import test from "node:test";
import assert from "node:assert/strict";
import {
  DAYS, MAX_SLOTS, DEFAULT_TIME, slotTimeOptions, suggestedNewTime, toggleDay, reminderSummary,
  slotLimit, isSlotLocked, canAddSlot, canDeleteSlot, slotConflict, shortTime,
} from "../../src/lib/reminders/schedule.js";

// Bản web của ReminderScheduleLogic.swift (iOS) — cùng luật, cùng câu chữ.

test("DAYS: T2 → CN, value theo custom_days (0 = CN)", () => {
  assert.deepEqual(DAYS.map((d) => d.label), ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
  assert.deepEqual(DAYS.map((d) => d.value), [1, 2, 3, 4, 5, 6, 0]);
  assert.equal(MAX_SLOTS, 10);
  assert.equal(DEFAULT_TIME, "20:00");
});

test("shortTime: bỏ giây từ Postgres", () => {
  assert.equal(shortTime("20:00:00"), "20:00");
  assert.equal(shortTime("08:30"), "08:30");
});

test("slotTimeOptions: 48 mốc trừ giờ khung khác đang dùng", () => {
  const all = slotTimeOptions("20:00:00", []);
  assert.equal(all.length, 48);
  assert.equal(all[0], "00:00");
  assert.equal(all[47], "23:30");
  const opts = slotTimeOptions("20:00", ["08:00:00", "12:30"]);
  assert.equal(opts.length, 46);
  assert.ok(!opts.includes("08:00"));
  assert.ok(!opts.includes("12:30"));
  assert.ok(opts.includes("20:00"), "giờ của chính khung vẫn chọn được");
});

test("slotTimeOptions: giờ lẻ cũ của chính khung đứng đầu để vẫn thấy", () => {
  const opts = slotTimeOptions("08:15:00", []);
  assert.equal(opts[0], "08:15");
  assert.equal(opts.length, 49);
});

test("suggestedNewTime: mốc trống đầu tiên sau khung muộn nhất, vòng qua nửa đêm", () => {
  assert.equal(suggestedNewTime([], "20:00"), "20:00");
  assert.equal(suggestedNewTime(["20:00:00"], "20:00"), "20:30");
  assert.equal(suggestedNewTime(["08:00", "20:00", "20:30"], "20:00"), "21:00");
  assert.equal(suggestedNewTime(["23:30"], "20:00"), "00:00");
  assert.equal(suggestedNewTime(["23:30", "00:00"], "20:00"), "00:30");
  assert.equal(suggestedNewTime(["08:15"], "20:00"), "08:30", "giờ lẻ cũ: mốc kế tiếp");
});

test("suggestedNewTime: hết 48 mốc → null", () => {
  const full = slotTimeOptions(null, []);
  assert.equal(suggestedNewTime(full, "20:00"), null);
});

test("toggleDay: bật/tắt, luôn giữ ít nhất 1 ngày, sắp T2 → CN", () => {
  assert.deepEqual(toggleDay(0, [1, 2]), [1, 2, 0]);
  assert.deepEqual(toggleDay(2, [1, 2, 0]), [1, 0]);
  assert.deepEqual(toggleDay(3, [3]), [3], "không bỏ được ngày cuối cùng");
  assert.deepEqual(toggleDay(1, [0, 6]), [1, 6, 0]);
});

test("reminderSummary: tắt / chưa có cài đặt → Đang tắt", () => {
  assert.equal(reminderSummary(null), "Đang tắt");
  assert.equal(reminderSummary({ enabled: false, frequency: "daily", custom_days: [1] }, ["20:00"]), "Đang tắt");
});

test("reminderSummary: tần suất + giờ gửi", () => {
  const p = (frequency, custom_days = [1, 2, 3, 4, 5]) => ({ enabled: true, frequency, custom_days });
  assert.equal(reminderSummary(p("daily"), ["20:00:00"]), "Mỗi ngày · 20:00");
  assert.equal(reminderSummary(p("weekdays"), ["20:00", "08:00"]), "Thứ 2–6 · 08:00, 20:00");
  assert.equal(reminderSummary(p("custom", [0, 6, 1]), ["20:00"]), "T2, T7, CN · 20:00");
  assert.equal(reminderSummary(p("daily"), ["07:00", "12:00", "20:00"]), "Mỗi ngày · 3 khung giờ");
  assert.equal(reminderSummary(p("daily"), []), "Mỗi ngày");
  assert.equal(reminderSummary(p("daily")), "Mỗi ngày");
});

test("slotLimit: chỉ giới hạn khi server đang chặn và chưa Pro", () => {
  const limits = { push_slots: { limit: 1 } };
  assert.equal(slotLimit({ enforced: true, pro: false, limits }), 1);
  assert.equal(slotLimit({ enforced: false, pro: false, limits }), MAX_SLOTS);
  assert.equal(slotLimit({ enforced: true, pro: true, limits }), MAX_SLOTS);
  assert.equal(slotLimit(null), MAX_SLOTS);
  assert.equal(slotLimit({ enforced: true, pro: false, limits: {} }), MAX_SLOTS);
});

test("isSlotLocked: khung sớm nhất vẫn gửi, các khung sau vượt hạn mức bị khoá", () => {
  const slots = [{ id: "b", send_time: "20:00:00" }, { id: "a", send_time: "08:00:00" }, { id: "c", send_time: "21:00:00" }];
  assert.equal(isSlotLocked(slots[1], slots, 1), false);
  assert.equal(isSlotLocked(slots[0], slots, 1), true);
  assert.equal(isSlotLocked(slots[2], slots, 1), true);
  assert.equal(isSlotLocked(slots[0], slots, 10), false);
});

test("canAddSlot / canDeleteSlot", () => {
  assert.equal(canAddSlot(0, 1), true);
  assert.equal(canAddSlot(1, 1), false);
  assert.equal(canAddSlot(9, 10), true);
  assert.equal(canAddSlot(10, 10), false);
  assert.equal(canDeleteSlot(1), false);
  assert.equal(canDeleteSlot(2), true);
});

test("slotConflict: cùng câu chữ server; chọn lại giờ cũ của chính khung → được", () => {
  assert.equal(slotConflict("08:30", ["20:00"]), null);
  assert.equal(slotConflict("20:00", ["20:00:00"]), "Đã có khung giờ 20:00");
  assert.equal(slotConflict("08:15", []), "Chỉ chọn được giờ tròn hoặc rưỡi (ví dụ 08:00, 08:30)");
  assert.equal(slotConflict("08:15", [], "08:15:00"), null);
});
