#!/usr/bin/env bash
# Chạy migration web_pro trên một database Postgres TẠM rồi xoá nó.
set -euo pipefail
cd "$(dirname "$0")/../../.."
DB=wordly_webpro_test_$$
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
psql -q -X -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
INSERT INTO auth.users VALUES ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
DO $$ BEGIN
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT USAGE ON SCHEMA public, auth TO authenticated, anon, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon, service_role;
-- entitlements + is_pro bản gốc (20261016000200) — chỉ phần migration mới cần
CREATE TABLE public.entitlements (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  source text NOT NULL, expires_at timestamptz, in_grace boolean NOT NULL DEFAULT false, grace_expires_at timestamptz);
SQL
psql -q -X -v ON_ERROR_STOP=1 -d "$DB" -f supabase/migrations/20261203000100_web_pro.sql
psql -q -X -v ON_ERROR_STOP=1 -d "$DB" -c "GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, anon, service_role;" 
psql -X -v ON_ERROR_STOP=1 -d "$DB" -f web/tests/sql/web_pro.sql

# ── NFR A1 (28/12/2026): giá do server quyết ──
# Đơn pending giá rẻ tạo bằng hàm CŨ (trước migration) → sau migration phải 'review'.
psql -q -X -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
SELECT set_config('test.uid', '22222222-2222-2222-2222-222222222222', false);
SELECT create_web_pro_order('year', 1000, 'WDLKKKKKKKK');
-- Như Supabase: bảng mới tự GRANT ALL cho anon/authenticated → migration phải REVOKE
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
SQL
psql -q -X -v ON_ERROR_STOP=1 -d "$DB" -f supabase/migrations/20261228000200_web_pro_server_price.sql
psql -q -X -v ON_ERROR_STOP=1 -d "$DB" -tAc "SELECT CASE WHEN status = 'review' THEN 'cleanup ok' ELSE 'FAIL cleanup ' || status END FROM web_pro_orders WHERE ref_code = 'WDLKKKKKKKK'" | grep -qx 'cleanup ok' || { echo "FAIL: đơn giá rẻ cũ vẫn pending"; exit 1; }
psql -X -v ON_ERROR_STOP=1 -d "$DB" -f web/tests/sql/web_pro_price.sql
