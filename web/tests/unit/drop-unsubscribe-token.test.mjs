// Cột email_preferences.unsubscribe_token (từ baseline) đã thay bằng link ký
// HMAC (src/lib/email/unsubscribe.js, PR #99). Kiểm: migration xoá cột, idempotent,
// và không còn code web/iOS nào đọc/ghi cột này.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));

function files(dir, exts) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p, exts);
    return exts.some((e) => name.endsWith(e)) ? [p] : [];
  });
}

test("migration xoá cột unsubscribe_token, có IF EXISTS", () => {
  const dir = join(root, "supabase/migrations");
  const file = readdirSync(dir).find((f) => f.endsWith("_drop_unsubscribe_token.sql"));
  assert.ok(file, "thiếu migration *_drop_unsubscribe_token.sql");
  const sql = readFileSync(join(dir, file), "utf8");
  assert.match(sql, /ALTER TABLE public\.email_preferences\s+DROP COLUMN IF EXISTS unsubscribe_token/);
});

test("không code web/iOS nào còn dùng unsubscribe_token", () => {
  const hits = [
    ...files(join(root, "web/src"), [".js", ".jsx", ".mjs", ".ts", ".tsx"]),
    ...files(join(root, "mobile/ios"), [".swift"]),
  ].filter((f) => readFileSync(f, "utf8").includes("unsubscribe_token"));
  assert.deepEqual(hits, []);
});
