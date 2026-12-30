// Trang /dev/design (plan Phase 1 Task 6) chỉ chạy ở `next dev`: production và
// môi trường test phải 404 để người dùng thật không thấy trang nháp.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { devOnlyGuard } from "../../src/lib/design/dev-guard.js";

test("devOnlyGuard: chỉ NODE_ENV=development mới cho xem", () => {
  assert.equal(devOnlyGuard({ NODE_ENV: "development" }), true);
  assert.equal(devOnlyGuard({ NODE_ENV: "production" }), false);
  assert.equal(devOnlyGuard({ NODE_ENV: "test" }), false);
  assert.equal(devOnlyGuard({}), false);
  assert.equal(devOnlyGuard(undefined), false);
  assert.equal(devOnlyGuard({ NODE_ENV: "Development" }), false);
});

test("page.js gọi notFound() khi guard từ chối", () => {
  const src = readFileSync(new URL("../../src/app/dev/design/page.js", import.meta.url), "utf8");
  assert.match(src, /import \{ notFound \} from "next\/navigation"/);
  assert.match(src, /if \(!devOnlyGuard\(process\.env\)\) notFound\(\);/);
});
