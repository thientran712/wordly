// Dọn code chết sau khi rời Vercel + bỏ B2B (rà soát NFR 28/12). Đã grep: không
// web/iOS/test/script nào tham chiếu các file này.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const gone = [
  "vercel.json",                                   // crons rỗng; web chạy Docker trên VPS
  "public/vercel.svg", "public/next.svg", "public/file.svg", "public/globe.svg", "public/window.svg", // mẫu create-next-app
  "src/lib/email/send-org-email.js",               // email B2B (mời tổ chức, báo cáo phụ huynh)
  "src/lib/email/templates/OrgInviteEmail.js",
  "src/lib/email/templates/ParentReportEmail.js",
  "../migrations",                                 // SQL chạy tay cũ — đã nằm trong supabase/migrations (baseline)
];

for (const p of gone) {
  test(`đã xoá: ${p}`, () => {
    assert.equal(existsSync(new URL(`../../${p}`, import.meta.url)), false);
  });
}

test("send-email không còn fallback VERCEL_URL", () => {
  const s = readFileSync(new URL("../../src/lib/email/send-email.js", import.meta.url), "utf8");
  assert.doesNotMatch(s, /VERCEL_URL/);
});
