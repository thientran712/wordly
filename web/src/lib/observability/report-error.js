// Báo lỗi tới Sentry qua envelope API (rà soát NFR 28/12/2026, mục C5).
//
// Vì sao không dùng @sentry/nextjs: SDK đổi cấu hình build (instrumentation,
// wrap next.config), nặng hơn nhiều so với nhu cầu hiện tại — biết khi
// cron/billing lỗi. Hàm này: có SENTRY_DSN → POST một event; không có → no-op.
// KHÔNG bao giờ throw, có timeout. Chỉ gửi thông điệp lỗi + tag caller truyền
// — không gửi request, cookie, email người dùng.
import { randomUUID } from "node:crypto";
import { withTimeout } from "../net/fetch-timeout.js";

/** https://<key>@<host>/<project> → { url envelope, key } | null */
export function parseDsn(dsn) {
  try {
    const u = new URL(dsn);
    const project = u.pathname.replace(/^\/+|\/+$/g, "");
    if (!u.username || !project) return null;
    return { url: `${u.protocol}//${u.host}/api/${project}/envelope/`, key: u.username };
  } catch {
    return null;
  }
}

/**
 * @param err   Error | string
 * @param tags  vd { area: "cron", job: "push" } — chuỗi ngắn, không PII
 * @returns true nếu Sentry nhận, false nếu tắt/lỗi
 */
export async function reportError(err, { tags = {}, extra = {}, env = process.env, fetchImpl = fetch } = {}) {
  const dsn = env.SENTRY_DSN && parseDsn(env.SENTRY_DSN);
  if (!dsn) return false;
  const e = err instanceof Error ? err : new Error(String(err));
  const eventId = randomUUID().replace(/-/g, "");
  const event = {
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: "node",
    level: "error",
    environment: env.SENTRY_ENVIRONMENT || "production",
    release: env.GIT_SHA || undefined,
    exception: { values: [{ type: e.name || "Error", value: e.message }] },
    tags,
    extra: { ...extra, stack: e.stack?.split("\n").slice(0, 15).join("\n") },
  };
  const body = [
    JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n") + "\n";
  try {
    const res = await fetchImpl(dsn.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.key}, sentry_client=wordly-report-error/1.0`,
      },
      body,
      signal: withTimeout(3_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
