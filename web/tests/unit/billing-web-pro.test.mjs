import test from "node:test";
import assert from "node:assert/strict";
import {
  PLAN_MONTHS, ORDER_TTL_MS, webProConfig, extendWebPro, sepayQrUrl, orderBody, handleSepayWebhook, SEPAY_MAX_BODY,
} from "../../src/lib/billing/web-pro.js";

const ENV = { SEPAY_WEBHOOK_KEY: "k".repeat(64), SEPAY_BANK: "VietinBank", SEPAY_ACCOUNT_NUMBER: "0123456789", SEPAY_ACCOUNT_NAME: "NGUYEN VAN A" };

test("webProConfig: giá mặc định bằng App Store, env ghi đè, ready khi đủ cấu hình", () => {
  const c = webProConfig(ENV);
  assert.deepEqual(c.prices, { month: 29000, year: 249000 });
  assert.equal(c.ready, true);
  assert.deepEqual(webProConfig({ ...ENV, WEB_PRO_PRICE_MONTH: "39000", WEB_PRO_PRICE_YEAR: "299000" }).prices, { month: 39000, year: 299000 });
  assert.deepEqual(webProConfig({ ...ENV, WEB_PRO_PRICE_MONTH: "abc" }).prices.month, 29000);
  for (const k of Object.keys(ENV)) assert.equal(webProConfig({ ...ENV, [k]: "" }).ready, false, `thiếu ${k}`);
  assert.deepEqual(PLAN_MONTHS, { month: 1, year: 12 });
  assert.equal(ORDER_TTL_MS, 30 * 60_000);
});

test("extendWebPro: hết hạn/chưa có → tính từ bây giờ; còn hạn → nối tiếp (bản JS của SQL)", () => {
  const now = new Date("2026-12-03T10:00:00Z");
  assert.equal(extendWebPro(null, "month", now).toISOString(), "2027-01-03T10:00:00.000Z");
  assert.equal(extendWebPro("2026-11-01T00:00:00Z", "year", now).toISOString(), "2027-12-03T10:00:00.000Z");
  assert.equal(extendWebPro("2027-01-03T10:00:00Z", "year", now).toISOString(), "2028-01-03T10:00:00.000Z");
});

test("sepayQrUrl: đủ tham số, mã hoá đúng", () => {
  const u = new URL(sepayQrUrl({ bank: "VietinBank", accountNumber: "0123456789", amount: 249000, ref: "WDL7KQ3MZ9P" }));
  assert.equal(u.origin + u.pathname, "https://qr.sepay.vn/img");
  assert.equal(u.searchParams.get("acc"), "0123456789");
  assert.equal(u.searchParams.get("bank"), "VietinBank");
  assert.equal(u.searchParams.get("amount"), "249000");
  assert.equal(u.searchParams.get("des"), "WDL7KQ3MZ9P");
});

test("orderBody: đơn + QR + hạn giữ mã 30 phút", () => {
  const order = { id: "o1", plan: "year", amount: 249000, ref_code: "WDL7KQ3MZ9P", status: "pending", created_at: "2026-12-03T10:00:00Z", paid_at: null, user_id: "u" };
  const b = orderBody(order, webProConfig(ENV));
  assert.equal(b.order.expires_at, "2026-12-03T10:30:00.000Z");
  assert.equal(b.order.user_id, undefined, "không lộ user_id");
  assert.equal(b.qr.account_number, "0123456789");
  assert.equal(b.qr.account_name, "NGUYEN VAN A");
  assert.match(b.qr.url, /des=WDL7KQ3MZ9P/);
});

const body = (o = {}) => JSON.stringify({ id: 5, transactionDate: "2026-12-03 14:02:37", accountNumber: "0123456789", content: "WDL7KQ3MZ9P", transferType: "in", transferAmount: 249000, ...o });
function deps() {
  const calls = [];
  return { calls, key: ENV.SEPAY_WEBHOOK_KEY, accountNumber: "0123456789", apply: async (a) => { calls.push(a); return "paid"; } };
}
const auth = `Apikey ${ENV.SEPAY_WEBHOOK_KEY}`;

test("webhook: sai khoá → 401 và không đọc body", async () => {
  const d = deps();
  const r = await handleSepayWebhook({ authorization: "Apikey sai", rawBody: "{not json" }, d);
  assert.equal(r.status, 401);
  assert.equal(d.calls.length, 0);
});

test("webhook: body quá lớn → 413; JSON hỏng / thiếu trường → 400", async () => {
  const d = deps();
  assert.equal((await handleSepayWebhook({ authorization: auth, rawBody: "x".repeat(SEPAY_MAX_BODY + 1) }, d)).status, 413);
  assert.equal((await handleSepayWebhook({ authorization: auth, rawBody: "{oops" }, d)).status, 400);
  assert.equal((await handleSepayWebhook({ authorization: auth, rawBody: body({ transferAmount: -1 }) }, d)).status, 400);
  assert.equal(d.calls.length, 0);
});

test("webhook: tiền ra / không có mã WDL (học phí Classora) → 200, không ghi gì", async () => {
  const d = deps();
  const out = await handleSepayWebhook({ authorization: auth, rawBody: body({ transferType: "out" }) }, d);
  const cls = await handleSepayWebhook({ authorization: auth, rawBody: body({ content: "hoc phi CLSABCDEFGH" }) }, d);
  assert.deepEqual([out.status, cls.status], [200, 200]);
  assert.equal(cls.body.success, true);
  assert.equal(d.calls.length, 0);
});

test("webhook: có mã → apply với tham số đúng", async () => {
  const d = deps();
  const r = await handleSepayWebhook({ authorization: auth, rawBody: body({ content: "wdl 7kq3 mz9p" }) }, d);
  assert.equal(r.status, 200);
  assert.deepEqual(d.calls[0], {
    p_sepay_id: 5, p_ref: "WDL7KQ3MZ9P", p_amount: 249000, p_account_ok: true, p_transacted_at: "2026-12-03T07:02:37.000Z",
  });
});

test("webhook: tài khoản nhận khác → p_account_ok false; không có số TK → coi là đúng", async () => {
  const d = deps();
  await handleSepayWebhook({ authorization: auth, rawBody: body({ accountNumber: "999" }) }, d);
  await handleSepayWebhook({ authorization: auth, rawBody: body({ accountNumber: null }) }, d);
  assert.equal(d.calls[0].p_account_ok, false);
  assert.equal(d.calls[1].p_account_ok, true);
});

test("webhook: lỗi DB → ném ra để route trả 500 (SePay gửi lại)", async () => {
  const d = { ...deps(), apply: async () => { throw new Error("db down"); } };
  await assert.rejects(handleSepayWebhook({ authorization: auth, rawBody: body() }, d), /db down/);
});
