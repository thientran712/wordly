// Bỏ CORS * cho /api/* (rà soát NFR 28/12): app iOS là client native (URLSession
// không áp CORS), web gọi cùng origin; không có trang/extension nào gọi API từ
// origin khác. Mở * chỉ cho phép trang lạ đọc phản hồi API bằng Bearer token.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("next.config.mjs không mở Access-Control-Allow-Origin", () => {
  const s = readFileSync(new URL("../../next.config.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(s, /Access-Control-Allow-Origin/);
});
