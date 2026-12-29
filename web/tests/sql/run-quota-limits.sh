#!/usr/bin/env bash
# Hạn mức do DB quyết định (migration 20261229030000_quota_limits_server):
# áp TOÀN BỘ supabase/migrations lên Postgres TẠM (stub phần Supabase tự có:
# auth, storage, vault, vai trò) rồi kiểm từng ca trong quota_limits.sql.
# RED_ONLY=1 → bỏ qua migration 20261229030000 trở đi: quota_limits.sql phải FAIL.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export LC_ALL="${LC_ALL:-en_US.UTF-8}"
export PGOPTIONS="${PGOPTIONS:---client-min-messages=warning}"
DB=wordly_quota_limits_test_$$
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
P="psql -q -X -v ON_ERROR_STOP=1 -d $DB"
$P <<'SQL'
DO $$ BEGIN CREATE ROLE anon NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE authenticated NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE service_role NOLOGIN BYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE supabase_admin NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE authenticator NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE postgres; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE supabase_auth_admin NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE supabase_storage_admin NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE SCHEMA IF NOT EXISTS storage;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[], owner uuid, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text, owner uuid, metadata jsonb);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $f$ SELECT string_to_array(name, '/') $f$;
CREATE SCHEMA IF NOT EXISTS vault;
CREATE TABLE vault.secrets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text, secret text);
CREATE VIEW vault.decrypted_secrets AS SELECT id, name, secret, secret AS decrypted_secret FROM vault.secrets;
CREATE FUNCTION vault.create_secret(s text, n text DEFAULT NULL, d text DEFAULT NULL) RETURNS uuid LANGUAGE sql AS $f$ INSERT INTO vault.secrets(name, secret) VALUES (n, s) RETURNING id $f$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE TABLE auth.users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text, created_at timestamptz DEFAULT now(),
  raw_app_meta_data jsonb DEFAULT '{}'::jsonb, raw_user_meta_data jsonb DEFAULT '{}'::jsonb, email_confirmed_at timestamptz, last_sign_in_at timestamptz);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $f$ SELECT nullif(current_setting('test.uid', true), '')::uuid $f$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $f$ SELECT '{}'::jsonb $f$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $f$ SELECT current_setting('role', true) $f$;
GRANT USAGE ON SCHEMA public, auth, extensions TO authenticated, anon, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
SQL
for f in supabase/migrations/*.sql; do
  if [ "${RED_ONLY:-}" = "1" ] && [[ "$(basename "$f")" > "20261229030000" ]]; then continue; fi
  # supabase_vault không có trên Postgres thường (đã stub schema vault)
  sed -E 's/^CREATE EXTENSION IF NOT EXISTS supabase_vault.*$/-- (bỏ: stub)/' "$f" \
    | $P 2>&1 | { grep -v 'does not exist, skipping' || true; }
done
if [ "${RED_ONLY:-}" = "1" ]; then
  # Chỉ dựng bảng cấu hình (để qua q0) — hàm hạn mức vẫn là bản CŨ tin p_limit
  # của người gọi → q1 phải FAIL.
  $P <<'SQL'
CREATE TABLE public.quota_limits (kind text PRIMARY KEY, free_limit int NOT NULL);
INSERT INTO public.quota_limits VALUES ('saved_words', 30), ('advanced_translate', 5), ('dictionary', 5), ('image', 1), ('voice', 1);
CREATE TABLE public.quota_settings (enforced boolean NOT NULL);
INSERT INTO public.quota_settings VALUES (true);
SQL
else
  # Idempotent: chạy lần 2 không lỗi, không đổi cấu hình đã chỉnh
  $P -f supabase/migrations/20261229030000_quota_limits_server.sql
fi
psql -X -v ON_ERROR_STOP=1 -d "$DB" -f web/tests/sql/quota_limits.sql
