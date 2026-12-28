import test from "node:test";
import assert from "node:assert/strict";
import { healthPayload } from "../../src/lib/health.js";

// /api/health: cổng kiểm của deploy blue/green — container mới phải báo đúng
// commit đang chạy thì nginx mới chuyển sang nó.
test("health trả commit đang chạy", () => {
  assert.deepEqual(healthPayload({ GIT_SHA: "a".repeat(40) }), { ok: true, sha: "a".repeat(40) });
});

test("thiếu GIT_SHA (build tay cũ) → sha 'unknown', vẫn ok", () => {
  assert.deepEqual(healthPayload({}), { ok: true, sha: "unknown" });
});

// /api/health?deep=1 (rà soát NFR 28/12/2026, mục C3): kiểm cả DB — swap.sh
// chỉ chuyển nginx sang container nối được DB. /api/health thường giữ nguyên
// hợp đồng { ok, sha } (watchdog, app iOS không đổi).
import { deepHealth } from "../../src/lib/health.js";

const dbClient = (impl) => ({
  from: (t) => ({ select: () => ({ limit: () => ({ abortSignal: (s) => impl(t, s) }) }) }),
});

test("deep: DB trả lời → ok, db ok", async () => {
  const r = await deepHealth(dbClient(async () => ({ data: [], error: null })), { GIT_SHA: "b" });
  assert.deepEqual(r, { ok: true, sha: "b", db: "ok" });
});

test("deep: DB lỗi → ok false, db error (route trả 503)", async () => {
  const r = await deepHealth(dbClient(async () => ({ data: null, error: { message: "connection refused" } })), {});
  assert.equal(r.ok, false);
  assert.equal(r.db, "error");
});

test("deep: DB treo → hết hạn sau timeoutMs, ok false", async () => {
  // Timer AbortSignal.timeout() là unref — giữ event loop bằng timer ref tới khi abort (Node 22 CI)
  const hang = (t, signal) => new Promise((resolve) => {
    const keepAlive = setTimeout(() => {}, 10_000);
    signal.addEventListener("abort", () => { clearTimeout(keepAlive); resolve({ data: null, error: { message: "aborted" } }); });
  });
  const t0 = Date.now();
  const r = await deepHealth(dbClient(hang), {}, { timeoutMs: 30 });
  assert.equal(r.ok, false);
  assert.ok(Date.now() - t0 < 1000);
});

test("deep: client throw → ok false, không throw ra ngoài", async () => {
  const r = await deepHealth({ from: () => { throw new Error("no env"); } }, {});
  assert.equal(r.ok, false);
});

test("route: ?deep=1 dùng deepHealth + 503; middleware cho /api/health công khai", async () => {
  const { readFileSync } = await import("node:fs");
  const route = readFileSync(new URL("../../src/app/api/health/route.js", import.meta.url), "utf8");
  assert.match(route, /deep/);
  assert.match(route, /503/);
  const mw = readFileSync(new URL("../../src/middleware.js", import.meta.url), "utf8");
  assert.match(mw, /"\/api\/health"/);
});
