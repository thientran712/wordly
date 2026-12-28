// Kiểm nguồn script deploy/cron VPS (rà soát NFR 28/12/2026, mục C3/C4).
// Không chạy thật được ở máy dev/CI (cần docker, nginx, flock của util-linux)
// nên khoá các điểm quan trọng bằng đọc nguồn + `bash -n`.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const path = (f) => fileURLToPath(new URL(`../../../infra/vps/web/${f}`, import.meta.url));
const src = (f) => readFileSync(path(f), "utf8");

test("mọi script VPS web đúng cú pháp bash", () => {
  for (const f of ["swap.sh", "deploy-sha.sh", "send-emails-cron.sh", "daily-report-cron.sh", "watchdog.sh", "cron-log-check.sh"]) {
    execFileSync("bash", ["-n", path(f)]);
  }
});

test("swap.sh chỉ chuyển nginx khi /api/health?deep=1 (có DB) báo đúng commit", () => {
  const s = src("swap.sh");
  assert.match(s, /api\/health\?deep=1/);
  assert.ok(s.indexOf("health?deep=1") < s.indexOf("wordly-switch-upstream"));
});

// Trước: tắt màu cũ ngay sau khi chuyển → lượt cron push (tới 240 s) đang
// chạy trên màu cũ bị cắt, push_log kẹt "sending".
test("swap.sh chờ cron đang gọi màu cũ (khoá .cron.<cổng>.lock) rồi mới tắt", () => {
  const s = src("swap.sh");
  const wait = s.search(/flock -w \d+ \d+/);
  assert.ok(wait > 0, "thiếu flock chờ khoá cron");
  assert.match(s, /\.cron\.\$OLD_PORT\.lock/);
  assert.ok(wait > s.indexOf("wordly-switch-upstream"), "chờ SAU khi chuyển nginx (cron mới đã sang màu mới)");
  assert.ok(wait < s.lastIndexOf(" down"), "chờ TRƯỚC khi tắt màu cũ");
  assert.ok(+s.match(/flock -w (\d+)/)[1] >= 240, "chờ ít nhất bằng ngân sách lượt push 240 s");
  assert.match(s, /down -t \d+/, "cho container cũ thời gian dừng êm (SIGTERM)");
});

test("cron gọi web giữ khoá chia sẻ theo cổng suốt lượt gọi", () => {
  for (const f of ["send-emails-cron.sh", "daily-report-cron.sh"]) {
    const s = src(f);
    assert.match(s, /\.cron\.\$PORT\.lock/, f);
    assert.match(s, /flock -s/, f);
    assert.ok(s.indexOf("flock -s") < s.indexOf("curl"), `${f}: lấy khoá trước khi curl`);
  }
});
