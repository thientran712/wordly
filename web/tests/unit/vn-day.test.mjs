// Nhãn "Hôm nay/Hôm qua" lịch sử dịch theo giờ VN, không theo UTC (rà soát NFR
// 28/12: 0h–7h sáng VN, bản dịch vừa lưu bị xếp vào "Hôm qua").
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { vnDayKey, vnDayLabel } from "../../src/lib/ui/vn-day.js";

test("vnDayKey: timestamp UTC 18:30 = 01:30 sáng hôm sau ở VN", () => {
  assert.equal(vnDayKey("2026-12-27T18:30:00Z"), "2026-12-28");
  assert.equal(vnDayKey("2026-12-27T16:59:59Z"), "2026-12-27");
  assert.equal(vnDayKey("2026-12-27T17:00:00+00:00"), "2026-12-28");
});

test("vnDayKey: chuỗi ngày thuần giữ nguyên; rỗng/lỗi → ''", () => {
  assert.equal(vnDayKey("2026-12-20"), "2026-12-20");
  assert.equal(vnDayKey(""), "");
  assert.equal(vnDayKey(null), "");
  assert.equal(vnDayKey("rác"), "");
});

test("vnDayLabel: 1:30 sáng VN (18:30 UTC hôm trước) — bản lưu lúc đó là Hôm nay", () => {
  const now = new Date("2026-12-27T18:30:00Z");
  const fmt = (d) => `F:${d}`;
  assert.equal(vnDayLabel(vnDayKey("2026-12-27T18:00:00Z"), now, fmt), "Hôm nay");
  assert.equal(vnDayLabel(vnDayKey("2026-12-27T10:00:00Z"), now, fmt), "Hôm qua");
  assert.equal(vnDayLabel("2026-12-20", now, fmt), "F:2026-12-20");
});

test("TranslateHistory không còn tính ngày bằng toISOString().slice(0, 10)", () => {
  const s = readFileSync(new URL("../../src/components/home/TranslateHistory.js", import.meta.url), "utf8");
  assert.doesNotMatch(s, /toISOString\(\)\.slice\(0, 10\)/);
  assert.match(s, /vnDayKey\(/);
});

test("/api/stats/streak (tính ngày UTC) đã xoá: web + iOS không gọi", () => {
  assert.equal(existsSync(new URL("../../src/app/api/stats/streak/route.js", import.meta.url)), false);
});
