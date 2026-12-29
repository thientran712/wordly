// Hạn mức do DB quyết định (migration 20261229030000_quota_limits_server) —
// chạy qua anon key + JWT thật trên Supabase local (service role chỉ để dựng
// dữ liệu). Hàm hạn mức tự tính giới hạn cho chính người gọi từ quota_limits /
// quota_settings + is_pro(); p_limit của người gọi chỉ siết thêm được.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { skipReason, createTestUser, cleanupUsers, adminClient } from "../helpers/supabase-test-client.mjs";

const skip = skipReason();

describe("Hạn mức do DB quyết định", { skip: skip ? `Bỏ qua: ${skip}` : false }, () => {
  let free, pro;
  const admin = skip ? null : adminClient();
  const seedSaved = (userId, n) => admin.from("translate_history").insert(Array.from({ length: n }, (_, i) => ({
    user_id: userId, source_text: `ql-seed-${i}`, translated_text: "x", direction: "EN→VI", is_saved: true,
  })));

  before(async () => {
    free = await createTestUser("quotaFree");
    pro = await createTestUser("quotaPro");
    const g = await admin.rpc("admin_grant_gift", { p_user_id: pro.id, p_expires_at: null, p_actor: "rls-test", p_note: "quota-limits" });
    assert.ok(!g.error, g.error?.message);
    assert.ok(!(await seedSaved(free.id, 30)).error);
    assert.ok(!(await seedSaved(pro.id, 30)).error);
    await new Promise((r) => setTimeout(r, 1500));
  });
  after(async () => {
    await cleanupUsers(free, pro);
  });

  test("miễn phí: p_limit NULL / lớn không vượt hạn mức ảnh (1/ngày)", async () => {
    const first = await free.client.rpc("reserve_quota", { p_kind: "image", p_limit: 999999, p_word_key: null });
    assert.ok(!first.error, first.error?.message);
    assert.equal(first.data.allowed, true);
    const again = await free.client.rpc("reserve_quota", { p_kind: "image", p_limit: null, p_word_key: null });
    assert.equal(again.data.allowed, false);
    const direct = await free.client.rpc("consume_quota", { p_kind: "image", p_limit: 999999 });
    assert.equal(direct.data.allowed, false);
  });

  test("miễn phí: hết lượt từ điển thì không đăng ký thêm từ mới dù p_limit NULL", async () => {
    for (let i = 0; i < 5; i++) {
      const r = await free.client.rpc("consume_quota", { p_kind: "dictionary", p_limit: null, p_word_key: `ql-word-${i}` });
      assert.equal(r.data.allowed, true, `từ ${i}`);
    }
    const sixth = await free.client.rpc("consume_quota", { p_kind: "dictionary", p_limit: null, p_word_key: "ql-word-6" });
    assert.equal(sixth.data.allowed, false);
    const { data } = await admin.from("dictionary_lookups").select("word_key").eq("user_id", free.id).eq("word_key", "ql-word-6");
    assert.equal(data.length, 0);
  });

  test("miễn phí: đủ 30 từ thì save_translation / restore_translations với p_limit NULL vẫn bị chặn", async () => {
    const s = await free.client.rpc("save_translation", {
      p_source: "ql-extra", p_translated: "x", p_direction: "EN→VI", p_limit: null, p_mark_existing: false,
    });
    assert.ok(!s.error, s.error?.message);
    assert.equal(s.data.limited, true);
    const { data: gone } = await admin.from("translate_history").insert({
      user_id: free.id, source_text: "ql-gone", translated_text: "x", direction: "EN→VI", is_saved: true, deleted_at: new Date().toISOString(),
    }).select("id").single();
    const r = await free.client.rpc("restore_translations", { p_ids: [gone.id], p_limit: 999999 });
    assert.deepEqual(r.data, { restored: 0, limited: true });
  });

  test("Pro: không bị chặn lưu từ / lượt AI khi không truyền hạn mức", async () => {
    const s = await pro.client.rpc("save_translation", {
      p_source: "ql-pro-extra", p_translated: "x", p_direction: "EN→VI", p_limit: null, p_mark_existing: false,
    });
    assert.ok(!s.error, s.error?.message);
    assert.equal(s.data.limited, false);
    for (let i = 0; i < 2; i++) {
      const r = await pro.client.rpc("consume_quota", { p_kind: "image", p_limit: null });
      assert.equal(r.data.allowed, true);
    }
  });

  test("người dùng không sửa được cấu hình hạn mức, không gọi thẳng hàm tính hạn mức", async () => {
    const read = await free.client.from("quota_limits").select("kind, free_limit");
    assert.ok(!read.error, read.error?.message);
    assert.equal(read.data.find((r) => r.kind === "saved_words")?.free_limit, 30);
    await free.client.from("quota_limits").update({ free_limit: 999999 }).eq("kind", "image");
    await free.client.from("quota_settings").update({ enforced: false }).eq("id", true);
    const { data: lim } = await admin.from("quota_limits").select("free_limit").eq("kind", "image").single();
    assert.equal(lim.free_limit, 1);
    const { data: st } = await admin.from("quota_settings").select("enforced").single();
    assert.equal(st.enforced, true);
    assert.ok((await free.client.rpc("effective_quota_limit", { p_kind: "image" })).error);
  });
});
