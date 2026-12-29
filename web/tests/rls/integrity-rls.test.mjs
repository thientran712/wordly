// NFR C8 + C9 (rà soát 28/12/2026) — chạy qua anon key + JWT thật trên
// Supabase local (service role chỉ để dựng/kiểm dữ liệu):
//  - reserve_quota / refund_quota: giữ lượt nguyên tử, request song song không
//    vượt hạn mức, hoàn đúng một lần, không hoàn hộ người khác
//  - save_translation / restore_translations: giới hạn 30 từ nguyên tử
//  - accept_terms + quyền UPDATE theo cột của profiles
//  - billing_events chỉ ghi thêm, gift không bị Apple hạ cấp, xoá tài khoản
//    giữ đơn hàng + nhật ký ẩn danh
// Migration: 20261228010000 … 20261228010500.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { skipReason, createTestUser, cleanupUsers, adminClient } from "../helpers/supabase-test-client.mjs";

const skip = skipReason();
const DAY = 86_400_000;

describe("Toàn vẹn + kiểm toán (NFR C8/C9)", { skip: skip ? `Bỏ qua: ${skip}` : false }, () => {
  let a, b;
  const admin = skip ? null : adminClient();
  const vnDay = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

  before(async () => {
    a = await createTestUser("integA");
    b = await createTestUser("integB");
    // Đồng hồ container Supabase có thể lệch vài trăm ms → "JWT issued at future"
    await new Promise((r) => setTimeout(r, 1500));
  });
  after(async () => {
    await cleanupUsers(a, b);
  });

  // ── Giữ lượt nguyên tử ────────────────────────────────────────────────────
  test("reserve_quota: 6 request song song khi còn 1 lượt ảnh → đúng 1 được giữ", async () => {
    const rs = await Promise.all(Array.from({ length: 6 }, () =>
      a.client.rpc("reserve_quota", { p_kind: "image", p_limit: 1, p_word_key: null })));
    for (const r of rs) assert.ok(!r.error, r.error?.message);
    const allowed = rs.filter((r) => r.data.allowed);
    assert.equal(allowed.length, 1);
    assert.ok(allowed[0].data.charge_id);
    const { data: row } = await admin.from("usage_daily").select("count").eq("user_id", a.id).eq("kind", "image").eq("day", vnDay()).single();
    assert.equal(row.count, 1);
  });

  test("refund_quota: hoàn đúng một lần, chỉ phiếu của mình; sau khi hoàn lại giữ được", async () => {
    const r = await a.client.rpc("reserve_quota", { p_kind: "voice", p_limit: 1, p_word_key: null });
    const id = r.data.charge_id;
    assert.ok(id);
    assert.equal((await b.client.rpc("refund_quota", { p_charge_id: id })).data, false, "người khác không hoàn hộ được");
    assert.equal((await a.client.rpc("refund_quota", { p_charge_id: id })).data, true);
    assert.equal((await a.client.rpc("refund_quota", { p_charge_id: id })).data, false, "hoàn lần 2 không có tác dụng");
    const { data: row } = await admin.from("usage_daily").select("count").eq("user_id", a.id).eq("kind", "voice").eq("day", vnDay()).single();
    assert.equal(row.count, 0);
    assert.equal((await a.client.rpc("reserve_quota", { p_kind: "voice", p_limit: 1, p_word_key: null })).data.allowed, true);
  });

  test("reserve_quota từ điển: hoàn thì xoá từ khỏi dictionary_lookups (không thành 'từ đã biết' miễn phí)", async () => {
    const word = `integ-word-${Date.now()}`;
    const r = await a.client.rpc("reserve_quota", { p_kind: "dictionary", p_limit: 5, p_word_key: word });
    assert.equal(r.data.charged, true);
    assert.equal((await admin.from("dictionary_lookups").select("word_key").eq("user_id", a.id).eq("word_key", word)).data.length, 1);
    await a.client.rpc("refund_quota", { p_charge_id: r.data.charge_id });
    assert.equal((await admin.from("dictionary_lookups").select("word_key").eq("user_id", a.id).eq("word_key", word)).data.length, 0);
  });

  test("reserve_quota: câu đang soạn đã trừ → không trừ thêm, không có phiếu", async () => {
    const key = crypto.randomUUID();
    const first = await a.client.rpc("reserve_quota", { p_kind: "advanced_translate", p_limit: 5, p_word_key: null, p_quota_key: key });
    assert.equal(first.data.charged, true);
    const again = await a.client.rpc("reserve_quota", { p_kind: "advanced_translate", p_limit: 5, p_word_key: null, p_quota_key: key });
    assert.equal(again.data.allowed, true);
    assert.equal(again.data.charge_id, null);
  });

  test("quota_charges: người dùng không đọc/ghi thẳng được", async () => {
    const sel = await a.client.from("quota_charges").select("id");
    assert.ok(sel.error || sel.data.length === 0);
    assert.ok((await a.client.from("quota_charges").insert({ user_id: a.id, day: vnDay(), kind: "image" })).error);
  });

  // ── Lưu từ nguyên tử ──────────────────────────────────────────────────────
  test("save_translation: đã có 28 từ, 5 request lưu song song (giới hạn 30) → đúng 2 được lưu", async () => {
    const rows = Array.from({ length: 28 }, (_, i) => ({
      user_id: b.id, source_text: `seed-${i}`, translated_text: "x", direction: "EN→VI", is_saved: true,
    }));
    assert.ok(!(await admin.from("translate_history").insert(rows)).error);
    const rs = await Promise.all(Array.from({ length: 5 }, (_, i) => b.client.rpc("save_translation", {
      p_source: `race-${i}`, p_translated: "y", p_direction: "EN→VI", p_limit: 30, p_mark_existing: false,
    })));
    for (const r of rs) assert.ok(!r.error, r.error?.message);
    assert.equal(rs.filter((r) => !r.data.limited).length, 2);
    const { count } = await admin.from("translate_history").select("id", { count: "exact", head: true })
      .eq("user_id", b.id).eq("is_saved", true).is("deleted_at", null);
    assert.equal(count, 30);
  });

  test("save_translation PATCH: đủ 30 mà từ đã lưu → trả dòng cũ (không paywall); từ mới → limited", async () => {
    const same = await b.client.rpc("save_translation", { p_source: "seed-3", p_translated: "x", p_direction: "EN→VI", p_limit: 30, p_mark_existing: true });
    assert.equal(same.data.limited, false);
    assert.ok(same.data.id);
    const fresh = await b.client.rpc("save_translation", { p_source: "brand-new", p_translated: "x", p_direction: "EN→VI", p_limit: 30, p_mark_existing: true });
    assert.equal(fresh.data.limited, true);
    // Hạn mức do DB quyết định (20261229030000): người miễn phí truyền p_limit
    // null không thoát giới hạn. Ca Pro: quota-limits-rls.test.mjs.
    const noLimit = await b.client.rpc("save_translation", { p_source: "brand-new", p_translated: "x", p_direction: "EN→VI", p_limit: null, p_mark_existing: true });
    assert.equal(noLimit.data.limited, true, "miễn phí: p_limit null vẫn chặn ở 30");
  });

  test("restore_translations: đủ giới hạn + có từ đã lưu bị xoá mềm → limited; dòng chưa lưu → khôi phục", async () => {
    const { data: del } = await admin.from("translate_history").insert({
      user_id: b.id, source_text: "deleted-saved", translated_text: "x", direction: "EN→VI", is_saved: true, deleted_at: new Date().toISOString(),
    }).select("id").single();
    const { data: hist } = await admin.from("translate_history").insert({
      user_id: b.id, source_text: "deleted-hist", translated_text: "x", direction: "EN→VI", is_saved: false, deleted_at: new Date().toISOString(),
    }).select("id").single();
    const blocked = await b.client.rpc("restore_translations", { p_ids: [del.id], p_limit: 30 });
    assert.deepEqual(blocked.data, { restored: 0, limited: true });
    const ok = await b.client.rpc("restore_translations", { p_ids: [hist.id], p_limit: 30 });
    assert.deepEqual(ok.data, { restored: 1, limited: false });
    // Người khác không khôi phục hộ được (RLS)
    const other = await a.client.rpc("restore_translations", { p_ids: [del.id], p_limit: null });
    assert.equal(other.data.restored, 0);
  });

  // ── Hồ sơ: quyền theo cột + accept_terms ──────────────────────────────────
  test("profiles: người dùng không tự đặt terms_accepted_at / streak; sửa được tên; accept_terms ghi now()", async () => {
    const forged = await a.client.from("profiles").update({ terms_accepted_at: "2020-01-01T00:00:00Z" }).eq("id", a.id);
    assert.ok(forged.error, "phải bị từ chối quyền cột");
    assert.ok((await a.client.from("profiles").update({ current_streak: 999 }).eq("id", a.id)).error);
    const named = await a.client.from("profiles").update({ name: "Tên mới", timezone: "Asia/Ho_Chi_Minh" }).eq("id", a.id).select("name").single();
    assert.ok(!named.error, named.error?.message);
    assert.equal(named.data.name, "Tên mới");

    const t0 = Date.now();
    const r = await a.client.rpc("accept_terms", { p_version: 1 }).maybeSingle();
    assert.ok(!r.error, r.error?.message);
    assert.equal(r.data.terms_version, 1);
    assert.ok(Math.abs(new Date(r.data.terms_accepted_at).getTime() - t0) < 60_000, "thời điểm do DB đặt");
    assert.ok((await a.client.rpc("accept_terms", { p_version: 0 })).error);
  });

  // ── Nhật ký thanh toán + gift ─────────────────────────────────────────────
  const apply = (userId, otid, expires, eventAt = new Date().toISOString()) => admin.rpc("apply_entitlement", {
    p_user_id: userId, p_source: "app_store", p_product_id: "wordly.pro.monthly", p_original_transaction_id: otid,
    p_expires_at: expires, p_in_grace: false, p_grace_expires_at: null, p_auto_renew: true,
    p_environment: "Sandbox", p_event_at: eventAt,
  });

  test("Pro tặng vĩnh viễn không bị gói Apple có hạn ghi đè; có dấu vết billing_events + admin_actions", async () => {
    const g = await admin.rpc("admin_grant_gift", { p_user_id: a.id, p_expires_at: null, p_actor: "rls-test", p_note: "test" });
    assert.ok(!g.error, g.error?.message);
    const otid = `integ-gift-${Date.now()}`;
    const r = await apply(a.id, otid, new Date(Date.now() + DAY).toISOString());
    assert.equal(r.data, "gift_kept");
    const { data: ent } = await admin.from("entitlements").select("source, expires_at, original_transaction_id").eq("user_id", a.id).single();
    assert.deepEqual(ent, { source: "gift", expires_at: null, original_transaction_id: otid });

    const { data: ev } = await admin.from("billing_events").select("source, action, result").eq("user_id", a.id).order("id");
    assert.deepEqual(ev.map((e) => `${e.source}:${e.action}:${e.result}`), ["gift:admin_grant_gift:applied", "apple:apply_entitlement:gift_kept"]);
    const { data: acts } = await admin.from("admin_actions").select("actor, action").eq("target_user_id", a.id);
    assert.deepEqual(acts, [{ actor: "rls-test", action: "grant_gift" }]);
  });

  test("billing_events: người dùng không đọc được; service role không sửa/xoá được (chỉ ghi thêm)", async () => {
    const own = await a.client.from("billing_events").select("id");
    assert.ok(own.error || own.data.length === 0);
    const { data: one } = await admin.from("billing_events").select("id, result").eq("user_id", a.id).order("id").limit(1).single();
    const upd = await admin.from("billing_events").update({ result: "hacked" }).eq("id", one.id);
    assert.ok(upd.error, "UPDATE phải bị từ chối");
    const rm = await admin.from("billing_events").delete().eq("id", one.id);
    assert.ok(rm.error, "DELETE phải bị từ chối");
    const { data: still } = await admin.from("billing_events").select("result").eq("id", one.id).single();
    assert.equal(still.result, one.result);
  });

  test("xoá tài khoản: giữ đơn Pro web + nhật ký ẩn danh; tiền về sau đó → review", async () => {
    const c = await createTestUser("integC");
    const ref = `WDL${Array.from({ length: 8 }, () => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 32)]).join("")}`;
    const order = await c.client.rpc("create_web_pro_order", { p_plan: "month", p_ref: ref });
    assert.ok(!order.error, order.error?.message);
    const otid = `integ-del-${Date.now()}`;
    assert.equal((await apply(c.id, otid, new Date(Date.now() + DAY).toISOString())).data, "applied");

    const del = await admin.auth.admin.deleteUser(c.id);
    assert.ok(!del.error, del.error?.message);

    const { data: kept } = await admin.from("web_pro_orders").select("user_id, status").eq("ref_code", ref).single();
    assert.deepEqual(kept, { user_id: null, status: "pending" });
    const { data: ev } = await admin.from("billing_events").select("user_id").eq("ref", otid);
    assert.ok(ev.length >= 1);
    assert.ok(ev.every((e) => e.user_id === null), "nhật ký ẩn danh");

    const sepayId = Date.now();
    const paid = await admin.rpc("apply_sepay_transfer", { p_sepay_id: sepayId, p_ref: ref, p_amount: 29000, p_account_ok: true, p_transacted_at: new Date().toISOString() });
    assert.equal(paid.data, "review");
    await admin.from("sepay_transactions").delete().eq("sepay_id", sepayId);
    await admin.from("web_pro_orders").delete().eq("ref_code", ref);
  });
});
