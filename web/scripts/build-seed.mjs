// Sinh supabase/seed.sql từ dữ liệu trong repo — `supabase db reset` (và CI)
// nạp file này sau migration: kho từ Oxford + GRE, spinner (IELTS, Deep Talk),
// 2 tài khoản test. Chạy lại sau khi sửa nguồn:  cd web && node scripts/build-seed.mjs
// Test tests/unit/seed-sql.test.mjs báo lỗi nếu seed.sql lệch nguồn.
//
// Chưa có: spinner_vocab + spinner_interview_questions — nguồn gốc nằm ở repo
// speaking-practice ngoài máy (xem seed-spinner-data.mjs), không có trong repo.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  oxfordWordRows,
  greWordRows,
  wordsInsertSql,
  spinnerInsertSql,
  testUsersSql,
  TEST_USERS,
} from "./lib/seed-sql.mjs";
import { PART1, PART2, PART3 } from "./data/spinner-ielts-topics.mjs";
import { CATEGORY_MAP } from "./data/spinner-deep-talk.mjs";
import { CURRENT_TERMS_VERSION } from "../src/lib/legal/terms.js";

const here = (p) => new URL(p, import.meta.url);
const readJson = (p) => JSON.parse(readFileSync(here(p), "utf8"));

export function buildSeedSql() {
  const words = [
    ...oxfordWordRows(readJson("./oxford-5000.json")),
    ...greWordRows(readJson("./gre-words.json")),
  ];
  const topics = [
    ...PART1.map((text) => ({ text, category: "part1" })),
    ...PART2.map((text) => ({ text, category: "part2" })),
    ...PART3.map((text) => ({ text, category: "part3" })),
  ].map((t) => ({ ...t, difficulty: "medium", language: "en" }));
  const deepTalk = Object.entries(CATEGORY_MAP).flatMap(([category, qs]) =>
    qs.map((text) => ({ text, category })),
  );

  return [
    "-- SINH TỰ ĐỘNG bởi web/scripts/build-seed.mjs — KHÔNG sửa tay.",
    "-- Chỉ cho Supabase LOCAL / CI (`supabase db reset`). Không chạy lên production.",
    "",
    `-- Kho từ: Oxford 5000 + GRE (${words.length} từ)`,
    wordsInsertSql(words),
    `-- Spinner: IELTS Speaking (${topics.length} câu)`,
    spinnerInsertSql("spinner_topics", ["text", "difficulty", "category", "language"], topics),
    `-- Spinner: Deep Talk (${deepTalk.length} câu)`,
    spinnerInsertSql("spinner_deep_talk", ["text", "category"], deepTalk),
    "-- Tài khoản test (mật khẩu ở supabase/README.md)",
    testUsersSql(TEST_USERS, { termsVersion: CURRENT_TERMS_VERSION }),
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = here("../../supabase/seed.sql");
  const sql = buildSeedSql();
  writeFileSync(out, sql);
  console.log(`Đã ghi ${fileURLToPath(out)} (${(sql.length / 1024 / 1024).toFixed(2)} MB)`);
}
