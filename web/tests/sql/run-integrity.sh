#!/usr/bin/env bash
# Chạy migration NFR C8/C9 (20261228010000…010500) trên Postgres TẠM rồi xoá.
# Stub auth + các bảng cần thiết (dạng rút gọn đúng cột), áp migration thật,
# rồi kiểm từng ca trong integrity.sql. RED: chạy integrity.sql trên hàm
# apply_entitlement / quyền profiles CŨ phải lỗi (xem RED_ONLY=1).
set -euo pipefail
cd "$(dirname "$0")/../../.."
DB=wordly_integrity_test_$$
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
P="psql -q -X -v ON_ERROR_STOP=1 -d $DB"
$P <<'SQL'
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
INSERT INTO auth.users VALUES ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222'),
  ('33333333-3333-3333-3333-333333333333');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
DO $$ BEGIN
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT USAGE ON SCHEMA public, auth TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon, service_role;
-- Như Supabase: bảng mới tự GRANT ALL cho anon/authenticated/service_role
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
-- entitlements đúng cột của 20261016000200
CREATE TABLE public.entitlements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('app_store', 'gift')), product_id text,
  original_transaction_id text UNIQUE, expires_at timestamptz, in_grace boolean NOT NULL DEFAULT false,
  grace_expires_at timestamptz, auto_renew boolean, environment text, last_event_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT entitlements_expiry_shape CHECK (source = 'gift' OR expires_at IS NOT NULL));
CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text, skill_level text, learning_goal text, timezone text, current_streak int DEFAULT 0,
  terms_version int, terms_accepted_at timestamptz, updated_at timestamptz DEFAULT now());
INSERT INTO public.profiles (id) SELECT id FROM auth.users;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_sel ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY p_upd ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE TABLE public.translate_history (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, source_text text NOT NULL,
  translated_text text NOT NULL, direction text NOT NULL, saved_at timestamptz NOT NULL DEFAULT now(),
  is_saved boolean NOT NULL DEFAULT false, deleted_at timestamptz);
ALTER TABLE public.translate_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY th_all ON public.translate_history USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TABLE public.push_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE);
SQL
$P -f supabase/migrations/20261203000100_web_pro.sql
$P -f supabase/migrations/20261228000200_web_pro_server_price.sql
# apply_entitlement BẢN CŨ (20261016000200) — để RED thấy được lỗi gift bị hạ cấp
sed -n '/^CREATE FUNCTION public.apply_entitlement/,/^GRANT EXECUTE ON FUNCTION public.apply_entitlement/p' \
  supabase/migrations/20261016000200_pro_billing.sql | $P

if [ "${RED_ONLY:-}" = "1" ]; then
  # Chỉ tạo bảng mới cần cho kịch bản, KHÔNG thay hàm cũ / quyền cũ → phải FAIL
  $P -c "CREATE FUNCTION public.accept_terms(int) RETURNS TABLE (terms_version int, terms_accepted_at timestamptz) LANGUAGE sql AS 'SELECT 1, now()'" 
  psql -X -v ON_ERROR_STOP=1 -d "$DB" -f web/tests/sql/integrity.sql
  exit 0
fi

for f in 20261228010000_quota_reserve 20261228010100_save_limit_atomic 20261228010200_billing_audit \
         20261228010300_integrity_indexes 20261228010400_accept_terms 20261228010500_profiles_column_grants; do
  $P -f "supabase/migrations/$f.sql" 2>&1 | { grep -v 'does not exist, skipping' || true; }
  # Migration idempotent: chạy lần 2 không lỗi
  $P -f "supabase/migrations/$f.sql" 2>&1 | { grep -v 'does not exist, skipping' || true; }
done
psql -X -v ON_ERROR_STOP=1 -d "$DB" -f web/tests/sql/integrity.sql || { [ -n "${DEBUG_SQL:-}" ] && psql -X -d "$DB" -c "$DEBUG_SQL"; exit 1; }
