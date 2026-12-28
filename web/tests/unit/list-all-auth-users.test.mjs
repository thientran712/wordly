// admin/email-status từng gọi listUsers({ perPage: 1000 }) một trang → quá
// 1000 người dùng thì người sau mất email (rà soát NFR 28/12/2026, mục C2).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { listAllAuthUsers } from "../../src/lib/admin/list-all-auth-users.js";

const fakeAdmin = (total, { failOnPage } = {}) => {
  const calls = [];
  return {
    calls,
    auth: { admin: { listUsers: async ({ page, perPage }) => {
      calls.push({ page, perPage });
      if (page === failOnPage) return { data: { users: [] }, error: { message: "boom" } };
      const start = (page - 1) * perPage;
      const users = Array.from({ length: Math.max(0, Math.min(perPage, total - start)) }, (_, i) => ({ id: `u${start + i}` }));
      return { data: { users }, error: null };
    } } },
  };
};

test("gom đủ mọi trang", async () => {
  const a = fakeAdmin(2501);
  const users = await listAllAuthUsers(a, { perPage: 1000 });
  assert.equal(users.length, 2501);
  assert.deepEqual(a.calls.map((c) => c.page), [1, 2, 3]);
});

test("đúng bội số perPage → dừng ở trang rỗng", async () => {
  const a = fakeAdmin(4);
  assert.equal((await listAllAuthUsers(a, { perPage: 2 })).length, 4);
  assert.deepEqual(a.calls.map((c) => c.page), [1, 2, 3]);
});

test("lỗi giữa chừng → throw, không trả danh sách thiếu", async () => {
  await assert.rejects(listAllAuthUsers(fakeAdmin(5000, { failOnPage: 2 }), { perPage: 1000 }), /boom/);
});

test("route email-status dùng listAllAuthUsers", () => {
  const src = readFileSync(new URL("../../src/app/api/admin/email-status/route.js", import.meta.url), "utf8");
  assert.match(src, /listAllAuthUsers\(/);
  assert.doesNotMatch(src, /listUsers\(\{ perPage: 1000 \}\)/);
});
