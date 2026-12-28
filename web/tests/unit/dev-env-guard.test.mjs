import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isLocalSupabaseUrl, devEnvGuardError } from "../../src/lib/env/dev-env-guard.mjs";

// `next dev` mà trỏ Supabase production = sửa code trên máy ghi thẳng vào dữ
// liệu người dùng thật. Chốt chặn: dev chỉ chạy với Supabase local, trừ khi
// cố ý đặt ALLOW_PROD_IN_DEV=1.

test("nhận diện URL Supabase local", () => {
  assert.equal(isLocalSupabaseUrl("http://127.0.0.1:54321"), true);
  assert.equal(isLocalSupabaseUrl("http://localhost:54321"), true);
  assert.equal(isLocalSupabaseUrl("http://supabase.local:8000"), true);
  assert.equal(isLocalSupabaseUrl("http://[::1]:54321"), true);
});

test("URL production / lạ / hỏng không phải local", () => {
  assert.equal(isLocalSupabaseUrl("https://api.wordly.example.com"), false);
  assert.equal(isLocalSupabaseUrl("https://abc.supabase.co"), false);
  // Đuôi giống nhưng không phải host local
  assert.equal(isLocalSupabaseUrl("https://localhost.evil.com"), false);
  assert.equal(isLocalSupabaseUrl("https://127.0.0.1.nip.io"), false);
  assert.equal(isLocalSupabaseUrl("không phải url"), false);
  assert.equal(isLocalSupabaseUrl(""), false);
  assert.equal(isLocalSupabaseUrl(undefined), false);
});

test("dev + URL local → cho chạy", () => {
  assert.equal(devEnvGuardError({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" }), null);
});

test("dev + URL production → từ chối, thông báo nêu host và cách xử lý", () => {
  const msg = devEnvGuardError({ NEXT_PUBLIC_SUPABASE_URL: "https://api.wordly.example.com" });
  assert.ok(msg, "phải trả lỗi");
  assert.match(msg, /api\.wordly\.example\.com/);
  assert.match(msg, /ALLOW_PROD_IN_DEV=1/);
  assert.match(msg, /\.env\.development\.local/);
});

test("ALLOW_PROD_IN_DEV=1 → cố ý cho chạy với production", () => {
  assert.equal(
    devEnvGuardError({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", ALLOW_PROD_IN_DEV: "1" }),
    null,
  );
  // Chỉ đúng "1" mới tính — "true"/"yes" gõ nhầm vẫn bị chặn
  assert.ok(devEnvGuardError({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", ALLOW_PROD_IN_DEV: "true" }));
});

test("thiếu URL → từ chối (không đoán được đang trỏ đâu)", () => {
  assert.match(devEnvGuardError({}), /NEXT_PUBLIC_SUPABASE_URL/);
});

test("next.config gắn chốt chặn ở phase dev server", () => {
  const src = readFileSync(new URL("../../next.config.mjs", import.meta.url), "utf8");
  assert.match(src, /PHASE_DEVELOPMENT_SERVER/);
  assert.match(src, /devEnvGuardError/);
});
