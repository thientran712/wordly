// Xuất dữ liệu (GET /api/account/export): chạy buildAccountExport bằng client
// NGƯỜI DÙNG thật trên Supabase local — mọi bảng trong EXPORT_TABLES đọc được
// (không lỗi quyền/thiếu cột) và chỉ ra dữ liệu của chính người gọi.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { skipReason, createTestUser, cleanupUsers } from "../helpers/supabase-test-client.mjs";
import { buildAccountExport } from "../../src/lib/privacy/account-export.js";

const skip = skipReason();

describe("Xuất dữ liệu cá nhân qua RLS", { skip: skip ? `Bỏ qua: ${skip}` : false }, () => {
  let a, b;

  before(async () => {
    a = await createTestUser("exportA");
    b = await createTestUser("exportB");
    for (const u of [a, b]) {
      const r = await u.client.from("journal_entries").insert({ user_id: u.id, content: "riêng tư" });
      assert.ok(!r.error, r.error?.message);
    }
  });
  after(async () => cleanupUsers(a, b));

  test("mọi bảng đọc được, chỉ thấy hàng của chính mình", async () => {
    const out = await buildAccountExport(a.client, { id: a.id });
    assert.deepEqual(out.errors, {});
    assert.equal(out.tables.journal_entries.length, 1);
    assert.equal(out.tables.profiles.length, 1);
    for (const [table, rows] of Object.entries(out.tables)) {
      for (const r of rows) {
        const owner = table === "profiles" ? r.id : r.user_id;
        assert.equal(owner, a.id, `${table} lộ hàng của người khác`);
      }
    }
    assert.ok(!JSON.stringify(out).includes(b.id), "không có dấu vết người dùng B");
  });
});
