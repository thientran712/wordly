// NFR A1 (rà soát 28/12/2026): người dùng gọi thẳng /rest/v1/rpc/create_web_pro_order
// với p_amount=1000 → đơn 1.000đ → chuyển 1.000đ là có Pro 12 tháng.
// Kiểm qua đúng đường tấn công: anon key + JWT người dùng thật, qua PostgREST.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { skipReason, createTestUser, cleanupUsers, adminClient } from "../helpers/supabase-test-client.mjs";

const skip = skipReason();

describe("Pro web: giá do server quyết", { skip: skip ? `Bỏ qua: ${skip}` : false }, () => {
  let a;
  const admin = skip ? null : adminClient();
  before(async () => { a = await createTestUser("webprice"); });
  after(async () => {
    if (a) await admin.from("web_pro_orders").delete().eq("user_id", a.id);
    await cleanupUsers(a);
  });

  test("gọi RPC kiểu cũ với p_amount=1000 → đơn vẫn đúng giá bảng", async () => {
    const r = await a.client.rpc("create_web_pro_order", { p_plan: "year", p_amount: 1000, p_ref: "WDLRRRRRRR2" });
    assert.ok(!r.error, r.error?.message);
    assert.equal(r.data.amount, 249000);
  });

  test("RPC mới (không p_amount) → giá từ web_pro_prices", async () => {
    const r = await a.client.rpc("create_web_pro_order", { p_plan: "month", p_ref: "WDLRRRRRRR3" });
    assert.ok(!r.error, r.error?.message);
    assert.equal(r.data.amount, 29000);
  });

  test("người dùng không sửa được bảng giá", async () => {
    await a.client.from("web_pro_prices").update({ amount: 1 }).eq("plan", "year");
    const ins = await a.client.from("web_pro_prices").insert({ plan: "month", amount: 1 });
    assert.ok(ins.error, "INSERT phải bị chặn");
    const { data } = await admin.from("web_pro_prices").select("plan, amount").order("plan");
    assert.deepEqual(data, [{ plan: "month", amount: 29000 }, { plan: "year", amount: 249000 }]);
  });
});
