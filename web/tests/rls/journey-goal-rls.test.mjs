// UI Cozy Phase 2 (spec §7.1): cột profiles.journey_goal — anon key + JWT thật trên Supabase local.
// Chính chủ sửa được (quyền UPDATE theo cột), người khác không; DB chặn giá trị ngoài 4 mục tiêu.
// Migration: 20261231000000_journey_goal.sql.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { skipReason, createTestUser, cleanupUsers, adminClient } from "../helpers/supabase-test-client.mjs";

const skip = skipReason();

describe("profiles.journey_goal", { skip: skip ? `Bỏ qua: ${skip}` : false }, () => {
  let a, b;
  const admin = skip ? null : adminClient();

  before(async () => {
    a = await createTestUser("goalA");
    b = await createTestUser("goalB");
    await new Promise((r) => setTimeout(r, 1500));
  });
  after(async () => {
    await cleanupUsers(a, b);
  });

  const goalOf = async (id) =>
    (await admin.from("profiles").select("journey_goal").eq("id", id).single()).data.journey_goal;

  test("người mới: journey_goal trống", async () => {
    assert.equal(await goalOf(a.id), null);
  });

  test("chính chủ đặt được cả 4 mục tiêu", async () => {
    for (const g of ["study", "work", "travel", "daily"]) {
      const { error } = await a.client.from("profiles").update({ journey_goal: g }).eq("id", a.id);
      assert.ifError(error);
      assert.equal(await goalOf(a.id), g);
    }
  });

  test("giá trị ngoài 4 mục tiêu bị DB từ chối", async () => {
    const { error } = await a.client.from("profiles").update({ journey_goal: "business" }).eq("id", a.id);
    assert.ok(error, "phải lỗi CHECK");
    assert.equal(await goalOf(a.id), "daily");
  });

  test("A không sửa được journey_goal của B", async () => {
    await a.client.from("profiles").update({ journey_goal: "work" }).eq("id", b.id);
    assert.equal(await goalOf(b.id), null);
  });

  test("B đọc journey_goal của chính mình, không đọc được của A", async () => {
    await b.client.from("profiles").update({ journey_goal: "travel" }).eq("id", b.id);
    const own = await b.client.from("profiles").select("journey_goal").eq("id", b.id).single();
    assert.equal(own.data.journey_goal, "travel");
    const other = await b.client.from("profiles").select("journey_goal").eq("id", a.id);
    assert.deepEqual(other.data, []);
  });
});
