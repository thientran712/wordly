import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  sqlString,
  sqlTextArray,
  oxfordWordRows,
  greWordRows,
  wordsInsertSql,
  testUsersSql,
  TEST_USERS,
} from "../../scripts/lib/seed-sql.mjs";

// supabase/seed.sql sinh từ dữ liệu trong repo (scripts/build-seed.mjs) để
// `supabase db reset` dựng đủ kho từ + spinner + tài khoản test. Các file
// oxford-*.sql cũ còn cột def_vi/ex_vi đã bỏ → không dùng lại được.

test("sqlString nhân đôi dấu nháy, null → NULL", () => {
  assert.equal(sqlString("one's"), "'one''s'");
  assert.equal(sqlString(""), "''");
  assert.equal(sqlString(null), "NULL");
});

test("sqlTextArray", () => {
  assert.equal(sqlTextArray([]), "ARRAY[]::text[]");
  assert.equal(sqlTextArray(["a", "b'c"]), "ARRAY['a','b''c']::text[]");
});

test("oxfordWordRows: viết hoa chữ đầu, level từ cefr, phiên âm IPA, bỏ trùng từ", () => {
  const rows = oxfordWordRows({
    0: { word: "about", type: "adverb, preposition", cefr: "a1", phon_n_am: "/əˈbaʊt/", definition: "a  little\nmore", example: "It costs about $10.", us: "about_us.mp3" },
    1: { word: "about", type: "preposition", cefr: "a1", definition: "on the subject of" },
    2: { word: "nodef", type: "noun", cefr: "b1" },
    3: { word: "able", type: "adjective", phon_br: "/ˈeɪbl/", definition: "can do" },
  });
  assert.deepEqual(rows, [
    { word: "About", phonetic: "/əˈbaʊt/", pos: "adverb", level: "A1", def_en: "a little more", ex_en: "It costs about $10.", synonyms: [] },
    { word: "Able", phonetic: "/ˈeɪbl/", pos: "adjective", level: "B1", def_en: "can do", ex_en: "", synonyms: [] },
  ]);
});

test("greWordRows: tối đa 5 từ đồng nghĩa, không escape hai lần", () => {
  const rows = greWordRows({
    0: { word: "abysmal", type: "adjective", cefr: "c2", phon_n_am: "/əˈbɪz.məl/", definition: "Pertaining to an abyss's depth.", example: "", synonyms: ["a", "b", "c", "d", "e", "f"] },
    1: { word: "short", definition: "tiny" }, // định nghĩa quá ngắn → bỏ (giống generate-gre-sql.js)
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].def_en, "Pertaining to an abyss's depth.");
  assert.equal(rows[0].level, "C2");
  assert.deepEqual(rows[0].synonyms, ["a", "b", "c", "d", "e"]);
});

test("wordsInsertSql: chia lô, ON CONFLICT (word) DO NOTHING, đúng cột hiện tại", () => {
  const rows = Array.from({ length: 3 }, (_, i) => ({
    word: `W${i}`, phonetic: "", pos: "noun", level: "B1", def_en: `d${i}`, ex_en: "", synonyms: [],
  }));
  const sql = wordsInsertSql(rows, { chunkSize: 2 });
  assert.equal(sql.match(/INSERT INTO public\.words/g).length, 2);
  assert.equal(sql.match(/ON CONFLICT \(word\) DO NOTHING;/g).length, 2);
  assert.match(sql, /\(word, phonetic, pos, level, def_en, ex_en, synonyms, source\)/);
  assert.doesNotMatch(sql, /def_vi|ex_vi/);
});

test("2 tài khoản test: miền .local, mật khẩu ghi trong README, user 2 có Pro (gift)", () => {
  assert.equal(TEST_USERS.length, 2);
  for (const u of TEST_USERS) assert.match(u.email, /@wordly\.local$/);
  const sql = testUsersSql(TEST_USERS);
  assert.match(sql, /INSERT INTO auth\.users/);
  assert.match(sql, /INSERT INTO auth\.identities/);
  assert.match(sql, /extensions\.crypt\(/);
  assert.match(sql, /INSERT INTO public\.entitlements[\s\S]*'gift'/);
  // Bỏ qua cổng điều khoản/onboarding để vào app ngay
  assert.match(sql, /terms_version/);
  const readme = readFileSync(new URL("../../../supabase/README.md", import.meta.url), "utf8");
  for (const u of TEST_USERS) {
    assert.ok(readme.includes(u.email), `README thiếu ${u.email}`);
    assert.ok(readme.includes(u.password), "README thiếu mật khẩu test");
  }
});

test("supabase/seed.sql đã sinh lại khớp dữ liệu nguồn (chạy scripts/build-seed.mjs)", async () => {
  const { buildSeedSql } = await import("../../scripts/build-seed.mjs");
  const committed = readFileSync(new URL("../../../supabase/seed.sql", import.meta.url), "utf8");
  assert.equal(committed, buildSeedSql(), "seed.sql lệch nguồn — chạy: node scripts/build-seed.mjs");
});
