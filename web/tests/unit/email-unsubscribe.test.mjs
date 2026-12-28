import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  UNSUB_KINDS,
  signUnsubToken,
  verifyUnsubToken,
  unsubscribeHeaders,
  applyUnsubscribe,
  unsubscribePage,
} from "../../src/lib/email/unsubscribe.js";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SECRET = "s3cret-for-tests";
const UID = "8f8e2a1c-1b2c-4d3e-9f00-0123456789ab";

test("ký rồi kiểm lại ra đúng user + loại", () => {
  const t = signUnsubToken({ userId: UID, kind: "daily", secret: SECRET });
  assert.match(t, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/, "an toàn trong URL");
  assert.deepEqual(verifyUnsubToken(t, SECRET), { userId: UID, kind: "daily" });
});

test("sai khoá, sửa nội dung, sửa chữ ký → từ chối", () => {
  const t = signUnsubToken({ userId: UID, kind: "daily", secret: SECRET });
  assert.equal(verifyUnsubToken(t, "khoa-khac"), null);
  const [payload, sig] = t.split(".");
  const other = Buffer.from(`00000000-0000-4000-8000-000000000000:daily`).toString("base64url");
  assert.equal(verifyUnsubToken(`${other}.${sig}`, SECRET), null);
  assert.equal(verifyUnsubToken(`${payload}.${sig.slice(0, -2)}AA`, SECRET), null);
  assert.equal(verifyUnsubToken(`${payload}.`, SECRET), null);
});

test("token rác / thiếu khoá → null, không ném", () => {
  for (const bad of [null, undefined, "", "abc", "a.b.c", 42, "!!!.???"]) {
    assert.equal(verifyUnsubToken(bad, SECRET), null, String(bad));
  }
  const t = signUnsubToken({ userId: UID, kind: "daily", secret: SECRET });
  assert.equal(verifyUnsubToken(t, ""), null);
  assert.equal(verifyUnsubToken(t, undefined), null);
});

test("loại email lạ hoặc user_id không phải uuid → không ký, không nhận", () => {
  assert.throws(() => signUnsubToken({ userId: UID, kind: "spam", secret: SECRET }));
  assert.throws(() => signUnsubToken({ userId: "x", kind: "daily", secret: SECRET }));
  assert.deepEqual(UNSUB_KINDS, ["daily"]);
});

test("header RFC 8058: URL HTTPS công khai + One-Click", () => {
  const h = unsubscribeHeaders({ appUrl: "https://app.example/", userId: UID, kind: "daily", secret: SECRET });
  const t = signUnsubToken({ userId: UID, kind: "daily", secret: SECRET });
  assert.deepEqual(h, {
    "List-Unsubscribe": `<https://app.example/api/email/unsubscribe?t=${t}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  });
});

test("thiếu secret hoặc user → không gắn header (không vỡ gửi email)", () => {
  assert.deepEqual(unsubscribeHeaders({ appUrl: "https://a", userId: UID, kind: "daily", secret: "" }), {});
  assert.deepEqual(unsubscribeHeaders({ appUrl: "https://a", userId: null, kind: "daily", secret: SECRET }), {});
  assert.deepEqual(unsubscribeHeaders({ appUrl: "https://a", userId: "not-a-uuid", kind: "daily", secret: SECRET }), {});
});

test("huỷ 'daily' = tắt email_preferences.enabled của đúng user", async () => {
  const calls = [];
  const sb = {
    from(t) {
      const q = { t };
      const b = {
        update(v) { q.update = v; return b; },
        eq(c, v) { q.eq = [c, v]; calls.push(q); return Promise.resolve({ error: null }); },
      };
      return b;
    },
  };
  assert.deepEqual(await applyUnsubscribe(sb, { userId: UID, kind: "daily" }), { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].t, "email_preferences");
  assert.equal(calls[0].update.enabled, false);
  assert.deepEqual(calls[0].eq, ["user_id", UID]);
});

test("lỗi DB → ok false", async () => {
  const sb = { from: () => ({ update: () => ({ eq: () => Promise.resolve({ error: { message: "x" } }) }) }) };
  assert.deepEqual(await applyUnsubscribe(sb, { userId: UID, kind: "daily" }), { ok: false, error: "x" });
});

test("trang xác nhận: GET hiện nút POST (không tự huỷ), escape URL", () => {
  const html = unsubscribePage({ state: "confirm", actionUrl: "/api/email/unsubscribe?t=a\"b" });
  assert.match(html, /<form method="post" action="\/api\/email\/unsubscribe\?t=a&quot;b">/);
  assert.match(unsubscribePage({ state: "done" }), /Đã huỷ/);
  assert.match(unsubscribePage({ state: "invalid" }), /không hợp lệ/);
  assert.match(unsubscribePage({ state: "error" }), /thử lại/);
});

test("route công khai: có trong PUBLIC_API_PATHS (khớp chính xác), GET không ghi DB", () => {
  const mw = readFileSync(join(WEB, "src/middleware.js"), "utf8");
  assert.match(mw, /"\/api\/email\/unsubscribe",/);
  const route = readFileSync(join(WEB, "src/app/api/email/unsubscribe/route.js"), "utf8");
  assert.match(route, /export async function GET/);
  assert.match(route, /export async function POST/);
  const getBody = route.split("export async function GET")[1].split("export async function POST")[0];
  assert.doesNotMatch(getBody, /applyUnsubscribe/);
  assert.match(route, /EMAIL_UNSUB_SECRET/);
});

test("email từ vựng gắn header một chạm, bỏ link /profile cũ", () => {
  const src = readFileSync(join(WEB, "src/lib/email/send-email.js"), "utf8");
  assert.match(src, /unsubscribeHeaders\(/);
  assert.doesNotMatch(src, /\/profile>/);
});
