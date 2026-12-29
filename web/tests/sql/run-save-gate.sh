#!/usr/bin/env bash
# Chạy migration 20261229010000_translate_history_save_gate trên Postgres TẠM
# rồi xoá. Stub auth + translate_history (đúng cột dùng tới), áp migration
# save_limit_atomic (hàm save_translation/restore_translations) rồi migration
# mới, kiểm từng ca trong save_gate.sql.
# RED_ONLY=1 → KHÔNG áp migration mới: save_gate.sql phải FAIL.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export LC_ALL="${LC_ALL:-en_US.UTF-8}"
DB=wordly_save_gate_test_$$
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
P="psql -q -X -v ON_ERROR_STOP=1 -d $DB"
$P <<'SQL'
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
INSERT INTO auth.users VALUES ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
DO $$ BEGIN
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT USAGE ON SCHEMA public, auth TO authenticated, anon, service_role;
ALTER ROLE service_role BYPASSRLS;  -- như Supabase
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon, service_role;
-- translate_history như baseline + 20261007000100 (cột dùng tới), GRANT ALL như Supabase
CREATE TABLE public.translate_history (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, source_text text NOT NULL,
  translated_text text NOT NULL, direction text NOT NULL, saved_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL DEFAULT 'new', due_at timestamptz, review_count int NOT NULL DEFAULT 0,
  last_reviewed_at timestamptz, last_emailed_at timestamptz,
  is_saved boolean NOT NULL DEFAULT false, deleted_at timestamptz);
ALTER TABLE public.translate_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own history" ON public.translate_history
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
GRANT ALL ON TABLE public.translate_history TO anon, authenticated, service_role;
SQL
$P -f supabase/migrations/20261228010100_save_limit_atomic.sql
if [ "${RED_ONLY:-}" != "1" ]; then
  # Idempotent: chạy 2 lần không lỗi
  $P -f supabase/migrations/20261229010000_translate_history_save_gate.sql 2>&1 | { grep -v 'does not exist, skipping' || true; }
  $P -f supabase/migrations/20261229010000_translate_history_save_gate.sql 2>&1 | { grep -v 'does not exist, skipping' || true; }
fi
psql -X -v ON_ERROR_STOP=1 -d "$DB" -f web/tests/sql/save_gate.sql
