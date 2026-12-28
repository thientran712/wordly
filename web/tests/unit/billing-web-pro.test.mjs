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
  assert.match(b.qr.url, /des=SEVQR\+WDL7KQ3MZ9P/, "VietinBank cần SEVQR ở đầu nội dung");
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

// ── Tạo đơn (POST /api/billing/web-orders) + đọc body có giới hạn ──
import { startWebOrder, readBodyCapped } from "../../src/lib/billing/web-pro.js";
import { readFileSync } from "node:fs";

const ORDER = { id: "o1", plan: "year", amount: 249000, ref_code: "WDL7KQ3MZ9P", status: "pending", created_at: "2026-12-03T10:00:00Z" };
function creator(results) {
  const calls = [];
  return { calls, create: async (args) => { calls.push(args); const r = results.shift(); if (r instanceof Error) throw r; return r; } };
}

test("startWebOrder: chưa cấu hình → 503; gói lạ → 400", async () => {
  const c = creator([ORDER]);
  assert.equal((await startWebOrder({ plan: "year", config: webProConfig({}), entitlement: null, create: c.create })).status, 503);
  assert.equal((await startWebOrder({ plan: "lifetime", config: webProConfig(ENV), entitlement: null, create: c.create })).status, 400);
  assert.equal(c.calls.length, 0);
});

test("startWebOrder: đang có gói Apple tự gia hạn → 409, không tạo đơn", async () => {
  const c = creator([ORDER]);
  const apple = { source: "app_store", expires_at: new Date(Date.now() + 86_400_000).toISOString(), auto_renew: true };
  const r = await startWebOrder({ plan: "year", config: webProConfig(ENV), entitlement: apple, create: c.create });
  assert.equal(r.status, 409);
  assert.equal(r.body.code, "apple_subscription_active");
  assert.equal(c.calls.length, 0);
});

test("startWebOrder: giá do hàm SQL tự tra (NFR A1) — không gửi p_amount; trả đơn + QR", async () => {
  const c = creator([ORDER]);
  const r = await startWebOrder({ plan: "year", config: webProConfig(ENV), entitlement: null, create: c.create });
  assert.equal(r.status, 201);
  assert.equal(c.calls[0].p_plan, "year");
  assert.deepEqual(Object.keys(c.calls[0]).sort(), ["p_plan", "p_ref"]);
  assert.match(c.calls[0].p_ref, /^WDL[2-9A-HJ-NP-Z]{8}$/);
  assert.equal(r.body.order.ref_code, "WDL7KQ3MZ9P");
  assert.match(r.body.qr.url, /amount=249000/);
});

test("startWebOrder: QR + số tiền theo đơn DB, không theo env", async () => {
  const c = creator([{ ...ORDER, amount: 249000 }]);
  const r = await startWebOrder({ plan: "year", config: webProConfig({ ...ENV, WEB_PRO_PRICE_YEAR: "1000" }), entitlement: null, create: c.create });
  assert.equal(r.body.order.amount, 249000);
  assert.match(r.body.qr.url, /amount=249000/);
});

test("startWebOrder: trùng mã (23505) → thử mã mới một lần", async () => {
  const dup = Object.assign(new Error("duplicate"), { code: "23505" });
  const c = creator([dup, ORDER]);
  const r = await startWebOrder({ plan: "month", config: webProConfig(ENV), entitlement: null, create: c.create });
  assert.equal(r.status, 201);
  assert.equal(c.calls.length, 2);
  assert.notEqual(c.calls[0].p_ref, c.calls[1].p_ref);
});

test("readBodyCapped: dừng ở max+1 byte", async () => {
  const big = new Response("x".repeat(100_000)).body;
  assert.equal((await readBodyCapped(big, 10)).length, 11);
  assert.equal(await readBodyCapped(new Response("{\"a\":1}").body, 100), "{\"a\":1}");
  assert.equal(await readBodyCapped(null, 100), "");
});

test("routes: webhook công khai + được phép dùng service role; đơn đọc bằng RLS", () => {
  const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8");
  assert.match(src("middleware.js"), /"\/api\/billing\/sepay"/);
  const hook = src("app/api/billing/sepay/route.js");
  assert.match(hook, /handleSepayWebhook/);
  assert.match(hook, /apply_sepay_transfer/);
  assert.match(hook, /status: 500/);
  const orders = src("app/api/billing/web-orders/route.js");
  assert.match(orders, /startWebOrder/);
  assert.match(orders, /create_web_pro_order/);
  assert.doesNotMatch(orders, /supabase\/admin/, "tạo đơn bằng client người dùng (auth.uid())");
  const one = src("app/api/billing/web-orders/[id]/route.js");
  assert.match(one, /await params/);
  assert.doesNotMatch(one, /supabase\/admin/);
});

// ── VietinBank qua SePay: nội dung phải BẮT ĐẦU bằng "SEVQR" (04/12/2026) ──
import { transferContent } from "../../src/lib/billing/web-pro.js";
import { extractRefCodes } from "../../src/lib/billing/sepay.js";

test("transferContent: SEVQR + mã WDL, đủ ngắn cho VietQR (≤ 25 ký tự)", () => {
  assert.equal(transferContent("WDL7KQ3MZ9P"), "SEVQR WDL7KQ3MZ9P");
  assert.equal(transferContent("WDL7KQ3MZ9P", ""), "WDL7KQ3MZ9P", "tắt tiền tố khi ngân hàng không cần");
  assert.ok(transferContent("WDL7KQ3MZ9P").length <= 25);
});

test("orderBody: QR và nội dung hiển thị đều có tiền tố SEVQR", () => {
  const order = { id: "o1", plan: "month", amount: 29000, ref_code: "WDL7KQ3MZ9P", status: "pending", created_at: "2026-12-04T07:00:00Z" };
  const b = orderBody(order, webProConfig(ENV));
  assert.equal(b.order.transfer_content, "SEVQR WDL7KQ3MZ9P");
  assert.equal(new URL(b.qr.url).searchParams.get("des"), "SEVQR WDL7KQ3MZ9P");
  const custom = orderBody(order, webProConfig({ ...ENV, SEPAY_CONTENT_PREFIX: "" }));
  assert.equal(custom.order.transfer_content, "WDL7KQ3MZ9P");
});

test("mã WDL vẫn tìm được khi ngân hàng dính liền / đổi hoa thường với SEVQR", () => {
  assert.deepEqual(extractRefCodes("SEVQR WDL7KQ3MZ9P"), ["WDL7KQ3MZ9P"]);
  assert.deepEqual(extractRefCodes("sevqrwdl7kq3mz9p"), ["WDL7KQ3MZ9P"]);
  assert.deepEqual(extractRefCodes("142332995931-0765392822-SEVQR WDL7KQ3MZ9P CT tu VCB"), ["WDL7KQ3MZ9P"]);
});

// ── Log mọi lần webhook bị từ chối / bỏ qua, không lộ nội dung CK / số TK / khoá ──
import { sepayRejectFields } from "../../src/lib/billing/sepay.js";

function logDeps() {
  const logs = [];
  return { logs, deps: { ...deps(), log: (m) => logs.push(m) } };
}

test("log webhook: sai khoá, quá lớn, JSON hỏng, thiếu trường — có lý do, không có dữ liệu nhạy cảm", async () => {
  const { logs, deps: d } = logDeps();
  await handleSepayWebhook({ authorization: "Apikey sai-khoa-bi-mat", rawBody: body() }, d);
  await handleSepayWebhook({ authorization: auth, rawBody: "x".repeat(SEPAY_MAX_BODY + 1) }, d);
  await handleSepayWebhook({ authorization: auth, rawBody: "{oops" }, d);
  await handleSepayWebhook({ authorization: auth, rawBody: body({ transferAmount: "29000", transactionDate: "hôm nay" }) }, d);
  assert.deepEqual(logs, [
    "[sepay] rejected 401 bad_apikey",
    `[sepay] rejected 413 bytes=${SEPAY_MAX_BODY + 1}`,
    "[sepay] rejected 400 invalid_json",
    "[sepay] rejected 400 fields=transactionDate,transferAmount id=5",
  ]);
  const all = logs.join("\n");
  assert.doesNotMatch(all, /sai-khoa-bi-mat|0123456789|WDL7KQ3MZ9P/);
});

test("log webhook: bỏ qua tiền ra / không có mã WDL — chỉ ghi id", async () => {
  const { logs, deps: d } = logDeps();
  await handleSepayWebhook({ authorization: auth, rawBody: body({ transferType: "out" }) }, d);
  await handleSepayWebhook({ authorization: auth, rawBody: body({ content: "hoc phi CLSABCDEFGH" }) }, d);
  assert.deepEqual(logs, ["[sepay] ignored 5 outgoing", "[sepay] ignored 5 no_wdl_code"]);
});

test("log webhook: xử lý xong ghi id + kết quả", async () => {
  const { logs, deps: d } = logDeps();
  await handleSepayWebhook({ authorization: auth, rawBody: body() }, d);
  assert.deepEqual(logs, ["[sepay] 5 paid"]);
});

test("sepayRejectFields: tên trường sai, theo thứ tự chữ cái", () => {
  assert.deepEqual(sepayRejectFields({ id: "x", transferType: "in", transferAmount: 1, transactionDate: "2026-12-04 10:00:00" }), ["id"]);
  assert.deepEqual(sepayRejectFields(null), ["(body)"]);
  assert.deepEqual(sepayRejectFields({ id: 1, transferType: "in", transferAmount: 0, transactionDate: "2026-02-30 10:00:00" }), ["transactionDate", "transferAmount"]);
});
