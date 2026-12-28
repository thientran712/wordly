import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  EXPORT_TABLES,
  EXPORT_EXCLUDED,
  EXPORT_RATE_LIMIT,
  buildAccountExport,
  exportFilename,
} from "../../src/lib/privacy/account-export.js";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "../..");

// Bảng có cột user_id trên DB (đối chiếu Supabase local 28/12/2026). Thêm
// bảng dữ liệu người dùng mới → phải thêm vào EXPORT_TABLES hoặc
// EXPORT_EXCLUDED (kèm lý do), nếu không test này nhắc.
const USER_TABLES = [
  "app_activity_daily", "dictionary_lookups", "email_log", "email_preferences", "email_slots",
  "entitlements", "journal_entries", "practice_sessions", "push_devices", "push_log",
  "push_preferences", "push_slots", "quiz_attempts", "review_logs", "spinner_history",
  "spinner_preferences", "suggestion_log", "translate_history", "translate_quota_keys",
  "usage_daily", "user_progress", "web_pro", "web_pro_orders", "web_pro_reminders",
  "widget_schedule", "word_source_settings",
];

/** Giả supabase-js: from().select().eq().order()….range() → { data, error }. */
function fakeSupabase(rowsByTable, { errors = {} } = {}) {
  const calls = [];
  return {
    calls,
    from(table) {
      const q = { table, filters: [], orders: [] };
      const b = {
        select(cols) { q.cols = cols; return b; },
        eq(col, val) { q.filters.push([col, val]); return b; },
        order(col) { q.orders.push(col); return b; },
        range(from, to) {
          calls.push({ ...q, from, to });
          if (errors[table]) return Promise.resolve({ data: null, error: { message: errors[table] } });
          const rows = (rowsByTable[table] || []).slice(from, to + 1);
          return Promise.resolve({ data: rows, error: null });
        },
      };
      return b;
    },
  };
}

test("mọi bảng có user_id đều được xuất hoặc ghi lý do loại", () => {
  const covered = new Set([...EXPORT_TABLES.map((t) => t.table), ...Object.keys(EXPORT_EXCLUDED)]);
  for (const t of USER_TABLES) assert.ok(covered.has(t), `chưa xử lý bảng ${t}`);
  assert.ok(EXPORT_TABLES.some((t) => t.table === "profiles" && t.userColumn === "id"));
  for (const t of EXPORT_TABLES) assert.ok(t.keys.length > 0, `${t.table} thiếu cột sắp xếp`);
});

test("lọc theo đúng người gọi, sắp theo khoá, gom kết quả", async () => {
  const sb = fakeSupabase({ journal_entries: [{ id: 1 }, { id: 2 }], profiles: [{ id: "u1", name: "A" }] });
  const out = await buildAccountExport(sb, { id: "u1", email: "a@x" }, { now: new Date("2026-12-28T01:02:03Z") });
  assert.equal(out.exported_at, "2026-12-28T01:02:03.000Z");
  assert.deepEqual(out.user, { id: "u1", email: "a@x" });
  assert.deepEqual(out.tables.journal_entries, [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(out.tables.profiles, [{ id: "u1", name: "A" }]);
  assert.deepEqual(out.tables.translate_history, []);
  assert.deepEqual(out.errors, {});
  const profileCall = sb.calls.find((c) => c.table === "profiles");
  assert.deepEqual(profileCall.filters, [["id", "u1"]]);
  const dl = sb.calls.find((c) => c.table === "dictionary_lookups");
  assert.deepEqual(dl.filters, [["user_id", "u1"]]);
  assert.deepEqual(dl.orders, ["user_id", "word_key"]);
});

test("lật trang khi bảng dài hơn một trang", async () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ id: i }));
  const sb = fakeSupabase({ translate_history: rows });
  const out = await buildAccountExport(sb, { id: "u1" }, { pageSize: 2 });
  assert.deepEqual(out.tables.translate_history, rows);
  assert.equal(sb.calls.filter((c) => c.table === "translate_history").length, 3);
});

test("bảng lỗi ghi vào errors, các bảng khác vẫn xuất", async () => {
  const sb = fakeSupabase({ journal_entries: [{ id: 1 }] }, { errors: { push_slots: "relation missing" } });
  const out = await buildAccountExport(sb, { id: "u1" });
  assert.deepEqual(out.errors, { push_slots: "relation missing" });
  assert.equal("push_slots" in out.tables, false);
  assert.deepEqual(out.tables.journal_entries, [{ id: 1 }]);
});

test("tên file theo ngày", () => {
  assert.equal(exportFilename(new Date("2026-12-28T23:00:00Z")), "wordly-data-2026-12-28.json");
});

test("rate limit 3 lần mỗi giờ", () => {
  assert.deepEqual(EXPORT_RATE_LIMIT, { limit: 3, windowMs: 3_600_000 });
});

test("route export dùng client người dùng (RLS), không service role", () => {
  const src = readFileSync(join(WEB, "src/app/api/account/export/route.js"), "utf8");
  assert.doesNotMatch(src, /@\/lib\/supabase\/admin/);
  assert.match(src, /createClient\(\)/);
  assert.match(src, /checkRateLimitDb/);
  assert.match(src, /attachment; filename=/);
});
