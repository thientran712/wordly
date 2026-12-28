// infra/vps/web/cron-log-check.sh — watchdog đọc log cron nhắc ôn (rà soát
// NFR 28/12/2026, mục C5). Trước chỉ báo khi "fatal" khác null; giờ báo cả khi
// N lượt LIÊN TIẾP có push failed > 0 / budget_exhausted / job lỗi — một lượt
// lẻ không báo (tránh spam). Nội dung báo phải ỔN ĐỊNH giữa các lượt (watchdog
// gửi email khi danh sách sự cố đổi) — không chứa duration_ms hay số đếm.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../../infra/vps/web/cron-log-check.sh", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "cronlog-"));
let n = 0;
function check(lines, runs = 3) {
  const f = join(dir, `log${n++}`);
  writeFileSync(f, lines.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n") + "\n");
  return execFileSync("bash", [SCRIPT, f, String(runs)], { encoding: "utf8" }).split("\n").filter(Boolean);
}
const ok = (extra = {}) => ({ push: { sent: 2, failed: 0, budget_exhausted: false, fatal: null, duration_ms: Math.random() * 1000, ...extra }, widget: { moved: 0 }, renewal: { sent: 0 } });

test("mọi lượt ổn → không báo", () => {
  assert.deepEqual(check([ok(), ok(), ok()]), []);
});

test("lượt cuối fatal → báo ngay, nội dung ổn định", () => {
  const a = check([ok(), ok({ fatal: "TOKEN" })]);
  const b = check([ok({ fatal: "TOKEN", duration_ms: 5 })]);
  assert.equal(a.length, 1);
  assert.match(a[0], /TOKEN/);
  assert.deepEqual(a, b);
});

test("push failed > 0 một lượt lẻ → không báo; 3 lượt liên tiếp → báo", () => {
  assert.deepEqual(check([ok(), ok(), ok({ failed: 1 })]), []);
  assert.deepEqual(check([ok({ failed: 1 }), ok(), ok({ failed: 2 })]), []);
  const r = check([ok({ failed: 1 }), ok({ budget_exhausted: true }), ok({ failed: 3 })]);
  assert.equal(r.length, 1);
  assert.deepEqual(r, check([ok({ failed: 9 }), ok({ failed: 1 }), ok({ budget_exhausted: true })]));
});

test("job khác lỗi liên tiếp (widget/renewal/rate_limit) → báo", () => {
  const bad = { ...ok(), renewal: { error: "boom" } };
  assert.equal(check([bad, bad, bad]).length, 1);
});

test("push lỗi hẳn (job throw) → báo ngay", () => {
  assert.equal(check([ok(), { push: { error: "due_push_slots: x" }, widget: {} }]).length, 1);
});

test("dòng cuối không phải JSON → báo", () => {
  assert.equal(check([ok(), "<html>502</html>"]).length, 1);
});

test("log ít hơn N dòng → chỉ xét lượt cuối", () => {
  assert.deepEqual(check([ok({ failed: 1 })]), []);
});

test("log rỗng (vừa logrotate copytruncate) → không báo; watchdog đã kiểm tuổi log riêng", () => {
  const f = join(dir, "empty");
  writeFileSync(f, "");
  assert.equal(execFileSync("bash", [SCRIPT, f, "3"], { encoding: "utf8" }), "");
});
