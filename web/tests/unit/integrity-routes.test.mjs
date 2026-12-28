// NFR C8 (rà soát 28/12/2026): route ghi dữ liệu "có giá trị bằng chứng" đi
// qua hàm SQL nguyên tử, không ghi thẳng / đếm-rồi-chèn ở JS.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => readFileSync(join(WEB, p), "utf8");

test("/api/consent: thời điểm đồng ý do hàm accept_terms ghi (không update profiles thẳng)", () => {
  const src = read("src/app/api/consent/route.js");
  assert.match(src, /rpc\("accept_terms"/);
  assert.doesNotMatch(src, /terms_accepted_at:\s*new Date/);
});

test("lưu từ: POST/PATCH dùng save_translation, khôi phục dùng restore_translations (giới hạn nguyên tử)", () => {
  const th = read("src/app/api/translate-history/route.js");
  assert.match(th, /rpc\("save_translation"/);
  assert.doesNotMatch(th, /checkSaveAllowed/, "không đếm ở JS rồi mới chèn");
  const rs = read("src/app/api/translate-history/restore/route.js");
  assert.match(rs, /rpc\("restore_translations"/);
  assert.doesNotMatch(rs, /checkSaveAllowed/);
});

test("PUT /api/profile chỉ ghi các cột đã GRANT UPDATE theo cột (migration 20261228010500)", () => {
  const src = read("src/app/api/profile/route.js");
  const m = src.match(/allowedFields = \[([^\]]+)\]/);
  const fields = [...m[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((x) => x[1] || x[2]).sort();
  const sql = readFileSync(join(WEB, "../supabase/migrations/20261228010500_profiles_column_grants.sql"), "utf8");
  const granted = sql.match(/GRANT UPDATE \(([^)]+)\) ON public\.profiles/)[1].split(",").map((s) => s.trim()).sort();
  assert.deepEqual(fields, granted);
});
