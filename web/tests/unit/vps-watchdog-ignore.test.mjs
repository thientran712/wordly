// supabase-edge-functions đã tắt CÓ CHỦ Ý trên VPS (rà soát NFR A6, 28/12/2026 —
// không dùng, /functions/v1 bị chặn ở nginx). Watchdog không được báo nó là sự cố,
// nếu không thì email cảnh báo lặp mãi và che mất sự cố thật.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SRC = readFileSync(fileURLToPath(new URL("../../../infra/vps/web/watchdog.sh", import.meta.url)), "utf8");

test("watchdog: danh sách container bỏ qua mặc định có supabase-edge-functions", () => {
  assert.match(SRC, /WATCHDOG_IGNORE_CONTAINERS:-[^}]*supabase-edge-functions/);
});

test("watchdog: lọc tên trong danh sách bỏ qua trước khi xét trạng thái", () => {
  // Chạy đúng đoạn lọc của watchdog với dữ liệu giả
  const block = SRC.match(/# 4\. Container[\s\S]*?done < <\(/)[0].replace(/done < <\($/, "done");
  const out = execFileSync("bash", ["-c", `problems=(); ${block} <<'X'
supabase-edge-functions Exited (15) 7 hours ago
supabase-db Up 3 days (healthy)
supabase-auth Exited (1) 2 minutes ago
X
printf '%s\\n' "\${problems[@]}"`], { encoding: "utf8" });
  assert.equal(out.trim(), "Container supabase-auth: Exited (1) 2 minutes ago");
});
