-- Bảng ghi migration đã chạy trên DB (rà soát NFR 28/12/2026, mục 15).
--
-- Prod KHÔNG có supabase_migrations.schema_migrations (migration chạy tay bằng
-- psql) nên không biết commit đang deploy có cần migration chưa chạy hay không.
-- Từ giờ:
--   • chạy migration bằng infra/vps/supabase/migrate.sh <file> — chạy file rồi
--     INSERT version vào đây;
--   • deploy-sha.sh (infra/vps/web/check-migrations.sh) so danh sách
--     supabase/migrations/*.sql của commit với bảng này, thiếu thì dừng deploy.
-- Chỉ postgres/service role đọc: RLS bật, không policy, thu quyền anon/authenticated.

CREATE TABLE IF NOT EXISTS public.schema_versions (
  version    text PRIMARY KEY CHECK (version ~ '^[0-9]{14}$'),
  applied_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.schema_versions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.schema_versions FROM anon, authenticated;

-- Backfill: mọi migration đã chạy trên prod tới 20261228000200 (28/12/2026),
-- và chính migration này. Migration merge sau đó KHÔNG nằm ở đây — chạy qua migrate.sh.
INSERT INTO public.schema_versions (version) VALUES
  ('00000000000000'),
  ('20260903000100'),
  ('20260903000200'),
  ('20260903000300'),
  ('20260903000400'),
  ('20260903000500'),
  ('20260903000600'),
  ('20260903000700'),
  ('20260903000800'),
  ('20260903000900'),
  ('20260904000100'),
  ('20260904000200'),
  ('20260904001000'),
  ('20260906000100'),
  ('20260907000100'),
  ('20260907000200'),
  ('20260907000300'),
  ('20260907000400'),
  ('20261007000100'),
  ('20261010000100'),
  ('20261010000200'),
  ('20261012000100'),
  ('20261012000200'),
  ('20261013000100'),
  ('20261014000100'),
  ('20261015000100'),
  ('20261016000100'),
  ('20261016000200'),
  ('20261016000300'),
  ('20261016000400'),
  ('20261016000500'),
  ('20261023000100'),
  ('20261023000200'),
  ('20261023000300'),
  ('20261111000100'),
  ('20261114000100'),
  ('20261203000100'),
  ('20261228000100'),
  ('20261228000200'),
  ('20261228040000')
ON CONFLICT (version) DO NOTHING;
