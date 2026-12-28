import test from "node:test";
import assert from "node:assert/strict";
import { rlsSkipReason } from "../helpers/supabase-test-client.mjs";

// CI chạy Supabase thật (supabase start) → test RLS PHẢI chạy. Trước đây thiếu
// env thì test lặng lẽ "bỏ qua" và CI vẫn xanh — 53 test RLS chưa từng chạy ở CI.
const LOCAL = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "svc",
};

test("đủ env local → chạy", () => {
  assert.equal(rlsSkipReason(LOCAL), null);
});

test("thiếu env, không bắt buộc → bỏ qua kèm lý do", () => {
  assert.match(rlsSkipReason({}), /thiếu NEXT_PUBLIC_SUPABASE_URL/);
});

test("REQUIRE_RLS_TESTS=1 mà thiếu env → ném lỗi thay vì bỏ qua", () => {
  assert.throws(() => rlsSkipReason({ REQUIRE_RLS_TESTS: "1" }), /REQUIRE_RLS_TESTS/);
});

test("REQUIRE_RLS_TESTS=1 không cho phép chạy lên URL production", () => {
  assert.throws(
    () => rlsSkipReason({ ...LOCAL, NEXT_PUBLIC_SUPABASE_URL: "https://prod.example.com", REQUIRE_RLS_TESTS: "1" }),
    /KHÔNG phải local/,
  );
});
