// Các route của người dùng đã bỏ service role, giờ đi qua anon key + JWT
// (createClient). Test xác nhận đúng những thao tác route cần đều làm được
// trên dữ liệu CỦA MÌNH, và không chạm được dữ liệu người khác.

import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { skipReason, createTestUser, cleanupUsers } from "../helpers/supabase-test-client.mjs";

const skip = skipReason();

describe("Route người dùng chạy được qua RLS", { skip: skip ? `Bỏ qua: ${skip}` : false }, () => {
  let a, b;

  before(async () => {
    a = await createTestUser("routeA");
    b = await createTestUser("routeB");
  });
  after(() => cleanupUsers(a, b));

  test("spinner_preferences: upsert + đọc của mình, người khác không thấy", async () => {
    const { error } = await a.client.from("spinner_preferences")
      .upsert({ user_id: a.id, language: "en", difficulty: "easy", updated_at: new Date().toISOString() });
    assert.ok(!error, error?.message);
    const { data: own } = await a.client.from("spinner_preferences").select("difficulty").eq("user_id", a.id).maybeSingle();
    assert.equal(own?.difficulty, "easy");
    const { data: other } = await b.client.from("spinner_preferences").select("user_id").eq("user_id", a.id);
    assert.deepEqual(other, []);
  });

  test("spinner_preferences: không ghi hộ người khác", async () => {
    const { error } = await b.client.from("spinner_preferences")
      .upsert({ user_id: a.id, language: "vi", difficulty: "hard", updated_at: new Date().toISOString() });
    assert.ok(error, "phải bị RLS chặn");
  });

  test("spinner_history: thêm, đọc, xoá của mình; người khác không thấy/xoá được", async () => {
    const ins = await a.client.from("spinner_history").insert({ user_id: a.id, item_id: 1, item_type: "topic" });
    assert.ok(!ins.error, ins.error?.message);
    const { data: own } = await a.client.from("spinner_history").select("item_id").eq("user_id", a.id);
    assert.equal(own.length, 1);

    const { data: seenByB } = await b.client.from("spinner_history").select("id").eq("user_id", a.id);
    assert.deepEqual(seenByB, []);
    await b.client.from("spinner_history").delete().eq("user_id", a.id);
    const { data: still } = await a.client.from("spinner_history").select("id").eq("user_id", a.id);
    assert.equal(still.length, 1, "B không xoá được lịch sử của A");

    const forged = await b.client.from("spinner_history").insert({ user_id: a.id, item_id: 2, item_type: "topic" });
    assert.ok(forged.error, "B không ghi hộ A được");

    const del = await a.client.from("spinner_history").delete().eq("user_id", a.id).eq("item_id", 1);
    assert.ok(!del.error, del.error?.message);
  });

  test("email_slots: thêm, đếm, sửa, xoá của mình; người khác không sửa được", async () => {
    const { data: slot, error } = await a.client.from("email_slots")
      .insert({ user_id: a.id, send_time: "08:00", enabled: true }).select().single();
    assert.ok(!error, error?.message);
    const { count } = await a.client.from("email_slots").select("id", { count: "exact", head: true }).eq("user_id", a.id);
    assert.equal(count, 1);

    const { data: changedByB } = await b.client.from("email_slots").update({ enabled: false }).eq("id", slot.id).select("id");
    assert.deepEqual(changedByB, []);
    const forged = await b.client.from("email_slots").insert({ user_id: a.id, send_time: "09:00" });
    assert.ok(forged.error, "B không tạo slot hộ A được");

    const { data: changed } = await a.client.from("email_slots").update({ enabled: false }).eq("id", slot.id).select("enabled");
    assert.deepEqual(changed, [{ enabled: false }]);
    const del = await a.client.from("email_slots").delete().eq("id", slot.id);
    assert.ok(!del.error, del.error?.message);
  });

  test("practice_sessions: tạo, đổi tên, đọc của mình; người khác không thấy", async () => {
    const { data: s, error } = await a.client.from("practice_sessions")
      .insert({ user_id: a.id, messages: [] }).select("id").single();
    assert.ok(!error, error?.message);
    const { data: renamed } = await a.client.from("practice_sessions").update({ title: "Coffee" }).eq("id", s.id).select("title");
    assert.deepEqual(renamed, [{ title: "Coffee" }]);
    const { data: seenByB } = await b.client.from("practice_sessions").select("id").eq("id", s.id);
    assert.deepEqual(seenByB, []);
  });

  test("translate_history: thêm, lưu, xoá mềm, hoàn tác của mình; người khác không đụng được", async () => {
    const { data: row, error } = await a.client.from("translate_history")
      .insert({ user_id: a.id, source_text: "hello", translated_text: "xin chào", direction: "EN→VI", is_saved: false })
      .select("id").single();
    assert.ok(!error, error?.message);

    const { data: hiddenByB } = await b.client.from("translate_history")
      .update({ deleted_at: new Date().toISOString() }).eq("id", row.id).select("id");
    assert.deepEqual(hiddenByB, []);

    // Dòng lịch sử CHƯA lưu: lịch ôn, xoá mềm, hoàn tác ghi thẳng được
    for (const patch of [{ state: "review" }, { deleted_at: new Date().toISOString() }, { deleted_at: null }]) {
      const { data, error: e } = await a.client.from("translate_history").update(patch).eq("id", row.id).eq("user_id", a.id).select("id");
      assert.ok(!e, `${JSON.stringify(patch)}: ${e?.message}`);
      assert.equal(data.length, 1, JSON.stringify(patch));
    }

    // Lưu từ phải qua save_translation (20261229010000): bật is_saved thẳng bị chặn
    const direct = await a.client.from("translate_history").update({ is_saved: true }).eq("id", row.id).select("id");
    assert.equal(direct.error?.code, "42501", "bật is_saved thẳng phải bị chặn");
    const saved = await a.client.rpc("save_translation", {
      p_source: "hello", p_translated: "xin chào", p_direction: "EN→VI", p_limit: 30, p_mark_existing: true,
    });
    assert.ok(!saved.error, saved.error?.message);
    assert.equal(saved.data.id, row.id, "PATCH lưu đánh dấu đúng dòng lịch sử");
  });

  test("translate_history: ghi thẳng không làm tăng số từ đã lưu (phải qua hàm có hạn mức)", async () => {
    const ins = await a.client.from("translate_history")
      .insert({ user_id: a.id, source_text: "direct", translated_text: "x", direction: "EN→VI", is_saved: true });
    assert.equal(ins.error?.code, "42501", "chèn dòng đã lưu thẳng phải bị chặn");

    const { data: s } = await a.client.rpc("save_translation", {
      p_source: "kept", p_translated: "x", p_direction: "EN→VI", p_limit: null, p_mark_existing: false,
    });
    // Xoá mềm từ đã lưu: được (route DELETE)
    const del = await a.client.from("translate_history").update({ deleted_at: new Date().toISOString() }).eq("id", s.id).select("id");
    assert.ok(!del.error, del.error?.message);
    assert.equal(del.data.length, 1);
    // Khôi phục thẳng từ đã lưu: bị chặn; qua restore_translations: được
    const back = await a.client.from("translate_history").update({ deleted_at: null }).eq("id", s.id).select("id");
    assert.equal(back.error?.code, "42501", "khôi phục từ đã lưu thẳng phải bị chặn");
    const r = await a.client.rpc("restore_translations", { p_ids: [s.id], p_limit: 30 });
    assert.deepEqual(r.data, { restored: 1, limited: false });
    // Cập nhật lịch ôn trên từ đã lưu (learning/schedule, quiz): vẫn được
    const sched = await a.client.from("translate_history").update({ due_at: new Date().toISOString(), state: "relearning" })
      .eq("id", s.id).eq("is_saved", true).select("id");
    assert.ok(!sched.error, sched.error?.message);
    assert.equal(sched.data.length, 1);
  });

  test("journal_entries: cập nhật lịch ôn của mình (learning/schedule)", async () => {
    const { data: j, error } = await a.client.from("journal_entries")
      .insert({ user_id: a.id, content: "note" }).select("id, review_count").single();
    assert.ok(!error, error?.message);
    const { data } = await a.client.from("journal_entries")
      .update({ review_count: 1, last_reviewed_at: new Date().toISOString() }).eq("id", j.id).eq("user_id", a.id).select("review_count");
    assert.deepEqual(data, [{ review_count: 1 }]);
    const { data: byB } = await b.client.from("journal_entries").update({ review_count: 9 }).eq("id", j.id).select("id");
    assert.deepEqual(byB, []);
  });

  test("profiles: đọc hồ sơ của mình, không đọc của người khác (email/test)", async () => {
    const { data: own } = await a.client.from("profiles").select("id").eq("id", a.id).maybeSingle();
    assert.equal(own?.id, a.id);
    const { data: other } = await a.client.from("profiles").select("id").eq("id", b.id);
    assert.deepEqual(other, []);
  });
});
