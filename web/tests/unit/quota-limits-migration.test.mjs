// Hạn mức miễn phí nằm ở HAI nơi: FREE_LIMITS (plan.js — số hiện trên app/web,
// câu báo 402) và bảng quota_limits (migration 20261229030000 — DB quyết định
// khi trừ lượt / lưu từ). Lệch nhau thì app báo một đằng, DB chặn một nẻo.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FREE_LIMITS } from "../../src/lib/billing/plan.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const sql = () => readFileSync(join(ROOT, "supabase/migrations/20261229030000_quota_limits_server.sql"), "utf8");

test("quota_limits mặc định trong migration khớp FREE_LIMITS (trừ push_slots — JS tự đếm)", () => {
  const m = sql().match(/INSERT INTO public\.quota_limits \(kind, free_limit\) VALUES([\s\S]*?)ON CONFLICT/);
  assert.ok(m, "không thấy câu INSERT quota_limits");
  const seeded = Object.fromEntries([...m[1].matchAll(/\('(\w+)',\s*(\d+)\)/g)].map(([, k, v]) => [k, Number(v)]));
  const { push_slots: _ignored, ...expected } = FREE_LIMITS;
  assert.deepEqual(seeded, expected);
});

test("quota_settings mặc định đang chặn (production chạy BILLING_ENFORCE=1)", () => {
  assert.match(sql(), /INSERT INTO public\.quota_settings \(id, enforced\) VALUES \(true, true\)/);
});

test("các hàm hạn mức lấy least(p_limit, hạn mức DB) — người gọi chỉ siết được, không nới", () => {
  const s = sql();
  for (const fn of ["consume_quota", "save_translation", "restore_translations"]) {
    assert.match(s, new RegExp(`CREATE OR REPLACE FUNCTION public\\.${fn}\\(`), fn);
  }
  assert.equal((s.match(/LEAST\(p_limit, (public\.)?effective_quota_limit\(/g) || []).length, 3);
});
