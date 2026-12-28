// reportError(): gửi lỗi tới Sentry qua envelope API khi có SENTRY_DSN, no-op
// khi không có (rà soát NFR 28/12/2026, mục C5). Không dùng @sentry/nextjs:
// đổi cấu hình build lớn cho nhu cầu chỉ là "biết cron/billing lỗi".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reportError, parseDsn } from "../../src/lib/observability/report-error.js";

const DSN = "https://abc123@o42.ingest.sentry.io/777";

test("parseDsn → URL envelope + khoá; DSN hỏng → null", () => {
  assert.deepEqual(parseDsn(DSN), { url: "https://o42.ingest.sentry.io/api/777/envelope/", key: "abc123" });
  assert.equal(parseDsn("not a dsn"), null);
  assert.equal(parseDsn(""), null);
});

test("không có SENTRY_DSN → không gọi mạng", async () => {
  let called = false;
  const r = await reportError(new Error("x"), { env: {}, fetchImpl: async () => { called = true; } });
  assert.equal(r, false);
  assert.equal(called, false);
});

test("có DSN → POST envelope: header auth, event có message, tags, release, timeout", async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init }; return new Response("{}", { status: 200 }); };
  const ok = await reportError(new Error("push fatal TOKEN"), {
    env: { SENTRY_DSN: DSN, GIT_SHA: "deadbeef", SENTRY_ENVIRONMENT: "production" },
    tags: { area: "cron" }, fetchImpl,
  });
  assert.equal(ok, true);
  assert.equal(seen.url, "https://o42.ingest.sentry.io/api/777/envelope/");
  assert.match(seen.init.headers["X-Sentry-Auth"], /sentry_key=abc123/);
  assert.ok(seen.init.signal instanceof AbortSignal);
  const [header, item, event] = seen.init.body.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(item.type, "event");
  assert.equal(header.event_id, event.event_id);
  assert.match(event.event_id, /^[0-9a-f]{32}$/);
  assert.equal(event.exception.values[0].value, "push fatal TOKEN");
  assert.equal(event.release, "deadbeef");
  assert.equal(event.environment, "production");
  assert.deepEqual(event.tags, { area: "cron" });
});

test("nhận cả chuỗi lỗi; Sentry lỗi/treo → false, không throw", async () => {
  assert.equal(await reportError("boom", { env: { SENTRY_DSN: DSN }, fetchImpl: async () => { throw new Error("net"); } }), false);
  assert.equal(await reportError("boom", { env: { SENTRY_DSN: DSN }, fetchImpl: async () => new Response("", { status: 429 }) }), false);
});

test("gọi ở các catch quan trọng: cron và billing", () => {
  for (const f of [
    "src/app/api/cron/send-emails/route.js",
    "src/app/api/cron/daily-report/route.js",
    "src/app/api/billing/sepay/route.js",
    "src/app/api/billing/sync/route.js",
    "src/app/api/billing/notifications/route.js",
    "src/app/api/billing/web-orders/route.js",
  ]) {
    assert.match(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"), /reportError\(/, f);
  }
});
