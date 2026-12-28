import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  TRANSLATION_CACHE_TTL_DAYS,
  runTranslationCacheCleanup,
  shouldRunHourlyCleanup,
} from "../../src/lib/privacy/translation-cache-ttl.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");

function fakeSupabase(result = { data: 7, error: null }) {
  const calls = [];
  return { calls, rpc: async (fn, args) => { calls.push([fn, args]); return result; } };
}

test("giữ câu đã dịch tối đa 90 ngày", () => {
  assert.equal(TRANSLATION_CACHE_TTL_DAYS, 90);
});

test("chỉ chạy ở lượt cron đầu mỗi giờ (cron 5 phút)", () => {
  assert.equal(shouldRunHourlyCleanup(new Date("2026-12-28T10:00:00Z")), true);
  assert.equal(shouldRunHourlyCleanup(new Date("2026-12-28T10:04:59Z")), true);
  assert.equal(shouldRunHourlyCleanup(new Date("2026-12-28T10:05:00Z")), false);
  assert.equal(shouldRunHourlyCleanup(new Date("2026-12-28T10:55:00Z")), false);
});

test("ngoài phút đầu giờ thì bỏ qua, không gọi DB", async () => {
  const sb = fakeSupabase();
  assert.deepEqual(await runTranslationCacheCleanup(sb, new Date("2026-12-28T10:30:00Z")), { skipped: true });
  assert.equal(sb.calls.length, 0);
});

test("đầu giờ gọi cleanup_translation_cache với số ngày giữ, trả số dòng đã xoá", async () => {
  const sb = fakeSupabase({ data: 7, error: null });
  assert.deepEqual(await runTranslationCacheCleanup(sb, new Date("2026-12-28T10:01:00Z")), { deleted: 7 });
  assert.deepEqual(sb.calls, [["cleanup_translation_cache", { p_keep_days: 90 }]]);
});

test("lỗi DB thì ném ra (runReminderCron gom thành { error })", async () => {
  const sb = fakeSupabase({ data: null, error: { message: "boom" } });
  await assert.rejects(runTranslationCacheCleanup(sb, new Date("2026-12-28T10:01:00Z")), /cleanup_translation_cache: boom/);
});

test("route cron gọi bước dọn translation_cache", () => {
  const src = readFileSync(join(ROOT, "web/src/app/api/cron/send-emails/route.js"), "utf8");
  assert.match(src, /runTranslationCacheCleanup\(supabase\)/);
});

test("migration: hàm cleanup chỉ service_role gọi được", () => {
  const dir = join(ROOT, "supabase/migrations");
  const file = readdirSync(dir).find((f) => f.endsWith("_translation_cache_ttl.sql"));
  assert.ok(file, "thiếu migration *_translation_cache_ttl.sql");
  const sql = readFileSync(join(dir, file), "utf8");
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.cleanup_translation_cache\(p_keep_days integer\)/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.cleanup_translation_cache\(integer\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.cleanup_translation_cache\(integer\) TO service_role/);
});
