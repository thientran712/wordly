import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  RENEWAL_WINDOW_DAYS, needsRenewalReminder, renewalNotice, renewalCopy, renewalEmail, buildRenewalPush,
  runRenewalReminders,
} from "../../src/lib/billing/renewal-reminder.js";

const NOW = new Date("2027-01-26T03:00:00Z"); // 10:00 giờ VN
const WEB = { expires_at: "2027-01-28T03:21:37Z" }; // còn ~2 ngày
const apple = (o) => ({ source: "app_store", product_id: "wordly.pro.monthly", in_grace: false, grace_expires_at: null, auto_renew: true, ...o });

test("cửa sổ nhắc = 3 ngày", () => assert.equal(RENEWAL_WINDOW_DAYS, 3));

test("needsRenewalReminder: chỉ khi Pro web hết hạn trong 3 ngày tới", () => {
  assert.equal(needsRenewalReminder({ webPro: WEB, now: NOW }), true);
  assert.equal(needsRenewalReminder({ webPro: null, now: NOW }), false);
  assert.equal(needsRenewalReminder({ webPro: { expires_at: "2027-01-30T03:00:01Z" }, now: NOW }), false, "còn hơn 3 ngày");
  assert.equal(needsRenewalReminder({ webPro: { expires_at: "2027-01-29T03:00:00Z" }, now: NOW }), true, "đúng mốc 3 ngày");
  assert.equal(needsRenewalReminder({ webPro: { expires_at: "2027-01-26T02:59:59Z" }, now: NOW }), false, "đã hết hạn");
});

test("needsRenewalReminder: gói Apple/gift che phủ thì không nhắc (khớp mergeWebPro)", () => {
  // Apple tự gia hạn đang chạy → Apple tự trừ tiền, không nhắc
  assert.equal(needsRenewalReminder({ webPro: WEB, entitlement: apple({ expires_at: "2027-01-27T00:00:00Z" }), now: NOW }), false);
  // Apple đang ân hạn, vẫn tự gia hạn → không nhắc
  assert.equal(needsRenewalReminder({ webPro: WEB, entitlement: apple({ expires_at: "2027-01-20T00:00:00Z", in_grace: true, grace_expires_at: "2027-01-27T00:00:00Z" }), now: NOW }), false);
  // gift vĩnh viễn
  assert.equal(needsRenewalReminder({ webPro: WEB, entitlement: { source: "gift", expires_at: null }, now: NOW }), false);
  // Apple đã huỷ tự gia hạn nhưng còn hạn dài hơn web → không nhắc
  assert.equal(needsRenewalReminder({ webPro: WEB, entitlement: apple({ auto_renew: false, expires_at: "2027-02-10T00:00:00Z" }), now: NOW }), false);
  // Apple đã huỷ tự gia hạn, hết trước web → nhắc
  assert.equal(needsRenewalReminder({ webPro: WEB, entitlement: apple({ auto_renew: false, expires_at: "2027-01-27T00:00:00Z" }), now: NOW }), true);
  // Apple hết hạn từ lâu (dù auto_renew còn ghi true) → nhắc
  assert.equal(needsRenewalReminder({ webPro: WEB, entitlement: apple({ expires_at: "2026-12-15T00:00:00Z" }), now: NOW }), true);
});

test("renewalNotice (web + app): chỉ khi trạng thái là Pro mua trên web sắp hết", () => {
  const status = { pro: true, source: "web", expires_at: WEB.expires_at, has_active_subscription: false };
  assert.deepEqual(renewalNotice(status, NOW), { date: "28/01/2027", daysLeft: 2 });
  assert.equal(renewalNotice({ ...status, source: "app_store" }, NOW), null);
  assert.equal(renewalNotice({ ...status, pro: false }, NOW), null);
  assert.equal(renewalNotice({ ...status, expires_at: "2027-03-01T00:00:00Z" }, NOW), null);
  assert.equal(renewalNotice(null, NOW), null);
  // đếm theo ngày lịch giờ VN: cùng ngày = 0, 23:30 VN hôm nay vẫn là 0, 00:30 VN mai là 1
  assert.equal(renewalNotice({ ...status, expires_at: "2027-01-26T16:30:00Z" }, NOW).daysLeft, 0);
  assert.equal(renewalNotice({ ...status, expires_at: "2027-01-26T17:30:00Z" }, NOW).daysLeft, 1);
});

test("renewalCopy: tiêu đề + nội dung có ngày hết hạn giờ VN, không nhắc chuyển khoản", () => {
  const c = renewalCopy({ expiresAt: WEB.expires_at, now: NOW });
  assert.match(c.title, /Wordly Pro/);
  assert.match(c.body, /28\/01/);
  assert.match(c.body, /2 ngày/);
  assert.match(renewalCopy({ expiresAt: "2027-01-26T16:30:00Z", now: NOW }).body, /hôm nay/);
  assert.match(renewalCopy({ expiresAt: "2027-01-27T10:00:00Z", now: NOW }).body, /ngày mai/);
  assert.doesNotMatch(c.title + c.body, /chuyển khoản|web|QR/i, "push hiện trong app iPhone — không hướng ra thanh toán ngoài");
});

test("renewalEmail: có link /pro, có text + html, thoát ký tự HTML", () => {
  const e = renewalEmail({ expiresAt: WEB.expires_at, appUrl: "https://app.example", name: "<b>An</b>", now: NOW });
  assert.match(e.subject, /Wordly Pro/);
  assert.match(e.text, /https:\/\/app\.example\/pro/);
  assert.match(e.html, /href="https:\/\/app\.example\/pro"/);
  assert.match(e.html, /28\/01\/2027/);
  assert.ok(!e.html.includes("<b>An</b>"));
  assert.ok(e.html.includes("&lt;b&gt;An&lt;/b&gt;"));
});

test("buildRenewalPush: link wordly://pro, thread riêng, hết hiệu lực sau 1 ngày", () => {
  const m = buildRenewalPush({ token: "tok", copy: { title: "T", body: "B" }, now: NOW });
  assert.equal(m.token, "tok");
  assert.equal(m.data.link, "wordly://pro");
  assert.deepEqual(m.apns.payload.aps.alert, { title: "T", body: "B" });
  assert.equal(m.apns.payload.aps["thread-id"], "wordly-pro");
  assert.equal(m.apns.headers["apns-expiration"], String(Math.floor(NOW.getTime() / 1000) + 86400));
});

// ── Lượt cron ────────────────────────────────────────────────────────────────
function fakeDb({ due = [], devices = {}, claimed = new Set() } = {}) {
  const calls = { rpc: [], inserts: [], updates: [], deletes: [] };
  const db = {
    calls,
    rpc: async (name, args) => { calls.rpc.push({ name, args }); return { data: due, error: null }; },
    from(table) {
      return {
        insert: async (row) => {
          calls.inserts.push({ table, row });
          const key = `${row.user_id}|${row.expires_at}`;
          if (claimed.has(key)) return { error: { code: "23505", message: "dup" } };
          claimed.add(key);
          return { error: null };
        },
        select: () => ({ eq: async (_c, uid) => ({ data: devices[uid] ?? [], error: null }) }),
        update: (fields) => ({
          eq: (_c1, v1) => ({ eq: async (_c2, v2) => { calls.updates.push({ table, fields, user_id: v1, expires_at: v2 }); return { error: null }; } }),
        }),
        delete: () => ({ eq: async (_c, id) => { calls.deletes.push({ table, id }); return { error: null }; } }),
      };
    },
  };
  return db;
}

const DUE = [
  { user_id: "u1", email: "a@x.vn", name: "An", expires_at: "2027-01-28T03:21:37+00:00" },
  { user_id: "u2", email: null, name: null, expires_at: "2027-01-27T00:00:00+00:00" },
];

test("runRenewalReminders: gọi due_web_pro_reminders với cửa sổ 3 ngày, gửi email + push, ghi kết quả", async () => {
  const db = fakeDb({ due: DUE, devices: { u1: [{ id: 1, token: "t1" }], u2: [{ id: 2, token: "t2" }, { id: 3, token: "dead" }] } });
  const emails = [];
  const pushes = [];
  const r = await runRenewalReminders(db, {
    now: NOW, appUrl: "https://app.example",
    sendEmail: async (m) => { emails.push(m); return { ok: true }; },
    sendPush: async (msg) => { pushes.push(msg.token); return msg.token === "dead" ? { ok: false, dead: true, code: "UNREGISTERED" } : { ok: true }; },
  });
  assert.deepEqual(db.calls.rpc, [{ name: "due_web_pro_reminders", args: { p_now: NOW.toISOString(), p_days: 3 } }]);
  assert.deepEqual(db.calls.inserts.map((i) => [i.table, i.row.user_id, i.row.expires_at]),
    [["web_pro_reminders", "u1", DUE[0].expires_at], ["web_pro_reminders", "u2", DUE[1].expires_at]]);
  assert.deepEqual(emails.map((e) => e.to), ["a@x.vn"], "không email thì bỏ qua email");
  assert.deepEqual(pushes, ["t1", "t2", "dead"]);
  assert.deepEqual(db.calls.deletes, [{ table: "push_devices", id: 3 }], "token chết bị xoá");
  const u1 = db.calls.updates.find((u) => u.user_id === "u1");
  assert.deepEqual(u1.fields, { status: "sent", email_ok: true, push_devices: 1, error: null });
  const u2 = db.calls.updates.find((u) => u.user_id === "u2");
  assert.deepEqual(u2.fields, { status: "sent", email_ok: null, push_devices: 1, error: null });
  assert.deepEqual({ due: r.due, sent: r.sent, failed: r.failed, claimed_elsewhere: r.claimed_elsewhere }, { due: 2, sent: 2, failed: 0, claimed_elsewhere: 0 });
});

test("runRenewalReminders: đã có lượt khác giành → không gửi lại", async () => {
  const db = fakeDb({ due: [DUE[0]], claimed: new Set([`u1|${DUE[0].expires_at}`]) });
  let sent = 0;
  const r = await runRenewalReminders(db, { now: NOW, appUrl: "x", sendEmail: async () => { sent++; return { ok: true }; }, sendPush: async () => { sent++; return { ok: true }; } });
  assert.equal(sent, 0);
  assert.equal(r.claimed_elsewhere, 1);
});

test("runRenewalReminders: cả email lẫn push đều hỏng → failed, có lỗi", async () => {
  const db = fakeDb({ due: [DUE[0]], devices: { u1: [{ id: 1, token: "t1" }] } });
  const r = await runRenewalReminders(db, {
    now: NOW, appUrl: "x",
    sendEmail: async () => ({ ok: false, error: "resend 500" }),
    sendPush: async () => ({ ok: false, code: "INTERNAL" }),
  });
  assert.equal(r.failed, 1);
  const u = db.calls.updates[0];
  assert.equal(u.fields.status, "failed");
  assert.equal(u.fields.email_ok, false);
  assert.equal(u.fields.push_devices, 0);
  assert.match(u.fields.error, /resend 500/);
});

test("runRenewalReminders: không có kênh gửi nào (không email, không máy, push tắt) → skipped", async () => {
  const db = fakeDb({ due: [DUE[1]] });
  const r = await runRenewalReminders(db, { now: NOW, appUrl: "x", sendEmail: async () => ({ ok: true }), sendPush: null });
  assert.equal(r.skipped, 1);
  assert.equal(db.calls.updates[0].fields.status, "skipped");
});

test("runRenewalReminders: lỗi RPC ném ra (cron ghi lỗi, không nuốt)", async () => {
  const db = fakeDb();
  db.rpc = async () => ({ data: null, error: { message: "boom" } });
  await assert.rejects(() => runRenewalReminders(db, { now: NOW, appUrl: "x", sendEmail: async () => ({ ok: true }), sendPush: null }), /boom/);
});

test("route cron chạy cả lượt nhắc gia hạn", () => {
  const WEB_DIR = join(dirname(fileURLToPath(import.meta.url)), "../..");
  const route = readFileSync(join(WEB_DIR, "src/app/api/cron/send-emails/route.js"), "utf8");
  assert.ok(route.includes("runRenewalReminders"));
});

test("migration: bảng nhắc bật RLS, hàm chỉ service role gọi được", () => {
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
  const sql = readFileSync(join(ROOT, "supabase/migrations/20261228000100_web_pro_reminders.sql"), "utf8");
  assert.match(sql, /ALTER TABLE public\.web_pro_reminders ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /PRIMARY KEY \(user_id, expires_at\)/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.due_web_pro_reminders\(timestamptz, integer\) FROM public, anon, authenticated/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.due_web_pro_reminders\(timestamptz, integer\) TO service_role/);
});

// ── Bên gửi thật (Resend + FCM) ─────────────────────────────────────────────
import { renewalSenders } from "../../src/lib/billing/renewal-senders.js";

test("renewalSenders: thiếu RESEND_API_KEY → không gửi email; thiếu FCM → push tắt", () => {
  const s = renewalSenders({ env: {}, fcmConfig: null });
  assert.equal(s.sendEmail, null);
  assert.equal(s.sendPush, null);
});

test("renewalSenders.sendEmail: gọi Resend đúng người gửi, lỗi HTTP → ok false", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return calls.length === 1 ? { ok: true } : { ok: false, status: 422, text: async () => "bad to" }; };
  const s = renewalSenders({ env: { RESEND_API_KEY: "re_x" }, fcmConfig: null, fetchImpl });
  assert.deepEqual(await s.sendEmail({ to: "a@x.vn", subject: "S", text: "T", html: "H" }), { ok: true });
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].init.headers.Authorization, "Bearer re_x");
  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body.to, ["a@x.vn"]);
  assert.match(body.from, /^Wordly <noreply@wordly\.skillproof\.work>$/);
  const bad = await s.sendEmail({ to: "a@x.vn", subject: "S", text: "T", html: "H" });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /422/);
});

test("renewalSenders.sendPush: token chết → dead; thành công → ok", async () => {
  const replies = [{ ok: true }, { ok: false, status: 404, code: "UNREGISTERED", message: "" }];
  const s = renewalSenders({
    env: {}, fcmConfig: { projectId: "p" },
    tokenProvider: { get: async () => "at", invalidate() {} },
    sendFcm: async ({ projectId, accessToken, message }) => { assert.equal(projectId, "p"); assert.equal(accessToken, "at"); assert.ok(message.token); return replies.shift(); },
  });
  assert.deepEqual(await s.sendPush({ token: "a" }), { ok: true });
  const dead = await s.sendPush({ token: "b" });
  assert.equal(dead.ok, false);
  assert.equal(dead.dead, true);
});

import { renewalNoticeText } from "../../src/lib/billing/renewal-reminder.js";
test("renewalNoticeText: chữ cho thanh nhắc web", () => {
  assert.equal(renewalNoticeText({ date: "28/01/2027", daysLeft: 2 }), "Hết hạn sau 2 ngày (28/01) — gói web không tự gia hạn");
  assert.equal(renewalNoticeText({ date: "28/01/2027", daysLeft: 1 }), "Hết hạn ngày mai (28/01) — gói web không tự gia hạn");
  assert.equal(renewalNoticeText({ date: "28/01/2027", daysLeft: 0 }), "Hết hạn hôm nay (28/01) — gói web không tự gia hạn");
  assert.equal(renewalNoticeText(null), null);
});
