import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  USAGE_DAILY_KEEP_DAYS,
  APP_ACTIVITY_KEEP_DAYS,
  DAILY_STATS_BATCH,
  DAILY_STATS_MAX_BATCHES,
  runDailyStatsCleanup,
} from "../../src/lib/privacy/daily-stats-ttl.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const TOP_OF_HOUR = new Date("2026-12-29T10:01:00Z");

// rpc trả lần lượt theo hàng đợi của từng hàm; hết hàng đợi → 0 dòng.
function fakeSupabase(queues = {}) {
  const calls = [];
  return {
    calls,
    rpc: async (fn, args) => {
      calls.push([fn, args]);
      const q = queues[fn] ?? [];
      return q.length ? q.shift() : { data: 0, error: null };
    },
  };
}

test("hạn giữ dài hơn khoảng xa nhất tính năng cần đọc", () => {
  // usage_daily: hạn mức chỉ đọc hôm nay; admin_stats_extra đọc 30 ngày.
  assert.equal(USAGE_DAILY_KEEP_DAYS, 90);
  assert.ok(USAGE_DAILY_KEEP_DAYS > 30);
  // app_activity_daily: admin_stats giữ lại D7 đọc tới 37 ngày trước, chuỗi 30 ngày.
  assert.equal(APP_ACTIVITY_KEEP_DAYS, 400);
  assert.ok(APP_ACTIVITY_KEEP_DAYS > 37);
});

test("ngoài phút đầu giờ thì bỏ qua, không gọi DB", async () => {
  const sb = fakeSupabase();
  assert.deepEqual(await runDailyStatsCleanup(sb, new Date("2026-12-29T10:30:00Z")), { skipped: true });
  assert.equal(sb.calls.length, 0);
});

test("đầu giờ gọi hàm dọn từng bảng với số ngày giữ + cỡ lô, trả số dòng đã xoá", async () => {
  const sb = fakeSupabase({
    cleanup_usage_daily: [{ data: 3, error: null }],
    cleanup_app_activity_daily: [{ data: 2, error: null }],
  });
  assert.deepEqual(await runDailyStatsCleanup(sb, TOP_OF_HOUR), { usage_daily: 3, app_activity_daily: 2 });
  assert.deepEqual(sb.calls, [
    ["cleanup_usage_daily", { p_keep_days: 90, p_limit: DAILY_STATS_BATCH }],
    ["cleanup_app_activity_daily", { p_keep_days: 400, p_limit: DAILY_STATS_BATCH }],
  ]);
});

test("lô đầy thì xoá tiếp lô sau, dừng khi lô chưa đầy", async () => {
  const full = { data: DAILY_STATS_BATCH, error: null };
  const sb = fakeSupabase({ cleanup_usage_daily: [full, full, { data: 4, error: null }] });
  const r = await runDailyStatsCleanup(sb, TOP_OF_HOUR);
  assert.equal(r.usage_daily, DAILY_STATS_BATCH * 2 + 4);
  assert.equal(sb.calls.filter(([fn]) => fn === "cleanup_usage_daily").length, 3);
});

test("tối đa DAILY_STATS_MAX_BATCHES lô mỗi bảng mỗi giờ (phần còn lại để giờ sau)", async () => {
  const full = { data: DAILY_STATS_BATCH, error: null };
  const sb = fakeSupabase({ cleanup_app_activity_daily: Array.from({ length: 50 }, () => ({ ...full })) });
  const r = await runDailyStatsCleanup(sb, TOP_OF_HOUR);
  assert.equal(r.app_activity_daily, DAILY_STATS_BATCH * DAILY_STATS_MAX_BATCHES);
  assert.equal(sb.calls.filter(([fn]) => fn === "cleanup_app_activity_daily").length, DAILY_STATS_MAX_BATCHES);
});

test("lỗi DB thì ném ra (runReminderCron gom thành { error })", async () => {
  const sb = fakeSupabase({ cleanup_usage_daily: [{ data: null, error: { message: "boom" } }] });
  await assert.rejects(runDailyStatsCleanup(sb, TOP_OF_HOUR), /cleanup_usage_daily: boom/);
});

test("route cron gọi bước dọn usage_daily/app_activity_daily", () => {
  const src = readFileSync(join(ROOT, "web/src/app/api/cron/send-emails/route.js"), "utf8");
  assert.match(src, /runDailyStatsCleanup\(supabase\)/);
});

test("migration: hai hàm dọn chỉ service_role gọi được, chặn hạn giữ quá ngắn", () => {
  const dir = join(ROOT, "supabase/migrations");
  const file = readdirSync(dir).find((f) => f.endsWith("_daily_stats_ttl.sql"));
  assert.ok(file, "thiếu migration *_daily_stats_ttl.sql");
  const sql = readFileSync(join(dir, file), "utf8");
  for (const fn of ["cleanup_usage_daily", "cleanup_app_activity_daily"]) {
    assert.match(sql, new RegExp(`CREATE OR REPLACE FUNCTION public\\.${fn}\\(p_keep_days integer, p_limit integer\\)`));
    assert.match(sql, new RegExp(`REVOKE ALL ON FUNCTION public\\.${fn}\\(integer, integer\\) FROM PUBLIC, anon, authenticated`));
    assert.match(sql, new RegExp(`GRANT EXECUTE ON FUNCTION public\\.${fn}\\(integer, integer\\) TO service_role`));
  }
  assert.match(sql, /p_keep_days < 40/);
});
