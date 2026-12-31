// NFR C8 (rà soát 28/12/2026): route ghi dữ liệu "có giá trị bằng chứng" đi
// qua hàm SQL nguyên tử, không ghi thẳng / đếm-rồi-chèn ở JS.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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

test("PUT /api/profile chỉ ghi các cột đã GRANT UPDATE theo cột (migration 20261228010500 trở đi)", () => {
  // Danh sách cột nằm ở lib/profile/journey-goal.js (UI Cozy Phase 2 tách validate khỏi route).
  assert.match(read("src/app/api/profile/route.js"), /validateProfileUpdate\(/);
  const src = read("src/lib/profile/journey-goal.js");
  const m = src.match(/ALLOWED_FIELDS = \[([^\]]+)\]/);
  const fields = [...m[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((x) => x[1] || x[2]).sort();
  const dir = join(WEB, "../supabase/migrations");
  const granted = readdirSync(dir)
    .filter((f) => f.endsWith(".sql") && f >= "20261228010500")
    .flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/GRANT UPDATE \(([^)]+)\) ON public\.profiles/g)])
    .flatMap((x) => x[1].split(",").map((c) => c.trim()))
    .sort();
  assert.deepEqual(fields, granted);
});
