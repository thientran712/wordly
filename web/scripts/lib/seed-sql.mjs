// Logic thuần sinh supabase/seed.sql (xem scripts/build-seed.mjs).
// Tách khỏi script để test được (tests/unit/seed-sql.test.mjs).

export function sqlString(s) {
  if (s === null || s === undefined) return "NULL";
  return `'${String(s).replace(/'/g, "''")}'`;
}

export function sqlTextArray(arr) {
  return `ARRAY[${arr.map(sqlString).join(",")}]::text[]`;
}

const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Bảng words có UNIQUE(word) — giữ dòng đầu tiên của mỗi từ.
function dedupe(rows) {
  const seen = new Set();
  return rows.filter((r) => (seen.has(r.word) ? false : (seen.add(r.word), true)));
}

/** oxford-5000.json → dòng words. Cùng luật lọc với generate-sql.js cũ,
 *  nhưng lấy level từ `cefr` (thay update-levels.sql) và phiên âm IPA
 *  thay cho tên file mp3. */
export function oxfordWordRows(json) {
  return dedupe(
    Object.values(json)
      .filter((w) => w.word && w.definition)
      .map((w) => ({
        word: capitalize(w.word.trim()),
        phonetic: clean(w.phon_n_am || w.phon_br),
        pos: clean((w.type || "noun").split(",")[0]).toLowerCase(),
        level: (w.cefr || "B1").toUpperCase(),
        def_en: clean(w.definition),
        ex_en: clean(w.example),
        synonyms: [],
      }))
      .filter((w) => w.def_en.length > 0),
  );
}

/** gre-words.json → dòng words (luật của generate-gre-sql.js, bỏ lỗi escape 2 lần). */
export function greWordRows(json) {
  return dedupe(
    Object.values(json)
      .filter((w) => w.word && w.definition)
      .map((w) => ({
        word: capitalize(w.word.trim()),
        phonetic: clean(w.phon_n_am),
        pos: clean((w.type || "adjective").split(",")[0]).toLowerCase(),
        level: (w.cefr || "C1").toUpperCase(),
        def_en: clean(w.definition),
        ex_en: clean(w.example),
        synonyms: (w.synonyms || []).slice(0, 5).map(clean).filter(Boolean),
      }))
      .filter((w) => w.def_en.length > 5),
  );
}

export function wordsInsertSql(rows, { chunkSize = 500 } = {}) {
  const out = [];
  for (let i = 0; i < rows.length; i += chunkSize) {
    const values = rows.slice(i, i + chunkSize).map(
      (w) =>
        `(${[w.word, w.phonetic, w.pos, w.level, w.def_en, w.ex_en].map(sqlString).join(", ")}, ${sqlTextArray(w.synonyms)}, 'curated')`,
    );
    out.push(
      "INSERT INTO public.words (word, phonetic, pos, level, def_en, ex_en, synonyms, source) VALUES\n" +
        values.join(",\n") +
        "\nON CONFLICT (word) DO NOTHING;\n",
    );
  }
  return out.join("\n");
}

/** Bảng spinner có id bigint tự tăng — chỉ chèn khi bảng còn trống. */
export function spinnerInsertSql(table, columns, rows) {
  const values = rows.map((r) => `(${columns.map((c) => sqlString(r[c])).join(", ")})`);
  return (
    `INSERT INTO public.${table} (${columns.join(", ")})\n` +
    `SELECT * FROM (VALUES\n${values.join(",\n")}\n) AS v(${columns.join(", ")})\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM public.${table});\n`
  );
}

// Tài khoản CHỈ tồn tại trên Supabase local — mật khẩu công khai, ghi ở
// supabase/README.md. Miền .local không nhận email thật.
export const TEST_USERS = [
  { id: "00000000-0000-4000-a000-000000000001", email: "test1@wordly.local", password: "wordly-local-123", name: "Test Free", pro: false },
  { id: "00000000-0000-4000-a000-000000000002", email: "test2@wordly.local", password: "wordly-local-123", name: "Test Pro", pro: true },
];

export function testUsersSql(users, { termsVersion = 1 } = {}) {
  return users
    .map((u) => {
      const id = sqlString(u.id);
      const email = sqlString(u.email);
      return [
        `-- ${u.email} (${u.pro ? "Pro" : "Free"})`,
        `INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,`,
        `  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,`,
        `  confirmation_token, recovery_token, email_change, email_change_token_new)`,
        `VALUES ('00000000-0000-0000-0000-000000000000', ${id}, 'authenticated', 'authenticated', ${email},`,
        `  extensions.crypt(${sqlString(u.password)}, extensions.gen_salt('bf')), now(),`,
        `  '{"provider":"email","providers":["email"]}', ${sqlString(JSON.stringify({ name: u.name }))}, now(), now(),`,
        `  '', '', '', '')`,
        `ON CONFLICT (id) DO NOTHING;`,
        `INSERT INTO auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)`,
        `VALUES (${id}, ${id}, jsonb_build_object('sub', ${id}, 'email', ${email}, 'email_verified', true), 'email', now(), now(), now())`,
        `ON CONFLICT DO NOTHING;`,
        // Trigger on_auth_user_created đã tạo profile — đánh dấu đã đồng ý
        // điều khoản + onboarding để vào thẳng app.
        `UPDATE public.profiles SET name = ${sqlString(u.name)}, terms_version = ${termsVersion}, terms_accepted_at = now(), onboarded_at = now()`,
        `WHERE id = ${id};`,
        ...(u.pro
          ? [
              `INSERT INTO public.entitlements (user_id, source, product_id, expires_at)`,
              `VALUES (${id}, 'gift', 'local-test', NULL) ON CONFLICT DO NOTHING;`,
            ]
          : []),
        "",
      ].join("\n");
    })
    .join("\n");
}
