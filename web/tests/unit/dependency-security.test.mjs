// NFR A2 (rà soát 28/12/2026): Next 16.2.6 có CVE critical (RCE không cần đăng
// nhập qua /_next/image, bypass middleware khi build Turbopack) — bản vá ở
// 16.5.3. Inngest chỉ còn job dọn rate limit mà VPS không chạy Inngest → gỡ hẳn
// (kéo theo zod có lỗ hổng); /api/inngest không còn được middleware cho qua.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const WEB = fileURLToPath(new URL("../../", import.meta.url));
const pkg = JSON.parse(readFileSync(WEB + "package.json", "utf8"));
const lock = JSON.parse(readFileSync(WEB + "package-lock.json", "utf8"));

const ver = (s) => String(s).replace(/^[\^~]/, "").split(".").map(Number);
const gte = (a, b) => { for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i]; } return true; };

test("next đã nâng ≥ 16.5.3 (package.json + lock)", () => {
  assert.ok(gte(ver(pkg.dependencies.next), [16, 5, 3]), pkg.dependencies.next);
  assert.ok(gte(ver(lock.packages["node_modules/next"].version), [16, 5, 3]));
  assert.equal(pkg.devDependencies["eslint-config-next"], pkg.dependencies.next, "eslint-config-next cùng bản với next");
});

test("inngest đã gỡ: không dependency, không route, middleware không cho qua /api/inngest", () => {
  assert.equal(pkg.dependencies.inngest, undefined);
  assert.equal(existsSync(WEB + "src/inngest"), false);
  assert.equal(existsSync(WEB + "src/app/api/inngest"), false);
  assert.doesNotMatch(readFileSync(WEB + "src/middleware.js", "utf8"), /\/api\/inngest/);
});
