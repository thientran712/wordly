// Báo cáo sáng phải idempotent (rà soát NFR 28/12/2026, mục C4): cron chạy
// lại / chạy tay cùng ngày không được gửi email lần 2. Dùng Idempotency-Key
// của Resend (giữ 24 h): trùng key + cùng nội dung → Resend trả lại kết quả cũ,
// không gửi; trùng key + nội dung khác (số liệu đã đổi) → 409.
import test from "node:test";
import assert from "node:assert/strict";
import { reportDateVN, sendDailyReportEmail } from "../../src/lib/admin/daily-report-send.js";

const mail = { apiKey: "k", from: "F", to: "a@b.c", subject: "s", text: "t", html: "h" };

test("ngày báo cáo theo giờ VN", () => {
  assert.equal(reportDateVN(new Date("2026-12-27T17:30:00Z")), "2026-12-28"); // 00:30 VN
  assert.equal(reportDateVN(new Date("2026-12-28T01:00:00Z")), "2026-12-28");
  assert.equal(reportDateVN(new Date("2026-12-27T16:59:00Z")), "2026-12-27");
});

test("gửi kèm Idempotency-Key theo ngày VN + timeout", async () => {
  let init;
  const r = await sendDailyReportEmail({ ...mail, now: new Date("2026-12-28T01:00:00Z"), fetchImpl: async (u, i) => { init = i; return new Response("{}", { status: 200 }); } });
  assert.deepEqual(r, { sent: true });
  assert.equal(init.headers["Idempotency-Key"], "wordly-daily-report/2026-12-28");
  assert.ok(init.signal instanceof AbortSignal);
});

test("chạy lại cùng ngày, Resend trả 409 (đã gửi / đang gửi) → không coi là lỗi", async () => {
  for (const name of ["invalid_idempotent_request", "concurrent_idempotent_requests"]) {
    const r = await sendDailyReportEmail({ ...mail, fetchImpl: async () => new Response(JSON.stringify({ name }), { status: 409 }) });
    assert.deepEqual(r, { duplicate: true });
  }
});

test("lỗi khác → error kèm status", async () => {
  const r = await sendDailyReportEmail({ ...mail, fetchImpl: async () => new Response("boom", { status: 500 }) });
  assert.equal(r.status, 500);
  assert.match(r.error, /boom/);
});
