// rate_limit_counters không bao giờ được dọn từ khi bỏ Inngest (rà soát NFR
// 28/12/2026, mục C2) → cron VPS 5 phút/lần gọi cleanup_rate_limit_counters,
// nhưng chỉ lượt đầu mỗi giờ (phút 0-4) — dọn mỗi giờ là đủ.
import test from "node:test";
import assert from "node:assert/strict";
import { runRateLimitCleanup } from "../../src/lib/security/rate-limit-cleanup.js";

const fake = (result) => {
  const calls = [];
  return { calls, rpc: async (fn, args) => { calls.push([fn, args]); return result; } };
};

test("phút 0-4 → gọi cleanup_rate_limit_counters, trả số dòng đã xoá", async () => {
  const sb = fake({ data: 42, error: null });
  assert.deepEqual(await runRateLimitCleanup(sb, new Date("2026-12-28T10:03:00Z")), { deleted: 42 });
  assert.deepEqual(sb.calls, [["cleanup_rate_limit_counters", undefined]]);
});

test("các lượt khác trong giờ → bỏ qua, không chạm DB", async () => {
  const sb = fake({ data: 0, error: null });
  assert.deepEqual(await runRateLimitCleanup(sb, new Date("2026-12-28T10:05:00Z")), { skipped: true });
  assert.equal(sb.calls.length, 0);
});

test("lỗi DB → throw (runReminderCron ghi { error } cho job này, job khác vẫn chạy)", async () => {
  const sb = fake({ data: null, error: { message: "boom" } });
  await assert.rejects(runRateLimitCleanup(sb, new Date("2026-12-28T10:00:00Z")), /boom/);
});

test("route cron gọi job dọn rate limit", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../../src/app/api/cron/send-emails/route.js", import.meta.url), "utf8");
  assert.match(src, /runRateLimitCleanup\(supabase\)/);
});
