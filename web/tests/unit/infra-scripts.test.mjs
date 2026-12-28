// Script hạ tầng không cứng IP máy chủ (droplet DigitalOcean đã xoá 23/12/2026 —
// chạy nhầm sẽ ssh/scp vào IP có thể đã cấp cho người khác).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("../../../infra/vps/web/", import.meta.url));
const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;

test("infra/vps/web/*.sh không chứa địa chỉ IPv4 công khai cứng", () => {
  const hits = [];
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".sh"))) {
    const s = readFileSync(DIR + f, "utf8");
    for (const ip of s.match(IPV4) || []) {
      if (!/^(127\.|0\.0\.0\.0)/.test(ip)) hits.push(`${f}: ${ip}`);
    }
  }
  assert.deepEqual(hits, []);
});

// Không chạy script trong test (nó ssh/scp thật) — kiểm nguồn: host đọc từ
// tham số/biến và chặn rỗng TRƯỚC lệnh ssh/scp đầu tiên.
test("setup-ci-deploy.sh: host từ tham số hoặc DEPLOY_HOST, rỗng thì dừng trước mọi ssh/scp", () => {
  const s = readFileSync(DIR + "setup-ci-deploy.sh", "utf8");
  assert.match(s, /HOST="\$\{1:-\$\{DEPLOY_HOST:-\}\}"/);
  const guard = s.search(/if \[ -z "\$HOST" \]/);
  assert.ok(guard > 0, "thiếu kiểm HOST rỗng");
  const firstRemote = Math.min(...["\nscp ", "\nssh "].map((k) => s.indexOf(k)).filter((i) => i >= 0));
  assert.ok(guard < firstRemote, "kiểm HOST phải đứng trước ssh/scp đầu tiên");
});
