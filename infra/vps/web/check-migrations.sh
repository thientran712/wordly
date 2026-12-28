#!/usr/bin/env bash
# Dừng deploy khi commit có migration chưa chạy trên DB prod (rà soát NFR 28/12/2026, mục 15).
# Prod không có supabase_migrations.schema_migrations (migration chạy tay) → bảng public.schema_versions,
# ghi bởi infra/vps/supabase/migrate.sh sau mỗi lần chạy một migration.
#   check-migrations.sh <git-dir> <sha>      (deploy-sha.sh gọi, trên VPS bằng deploy-wordly)
# DB_VERSIONS_CMD: lệnh in danh sách version đã chạy (mặc định đọc qua docker exec, như backup-age.sh) — test thay bằng printf.
set -euo pipefail
GIT_DIR_="$1"; SHA="$2"
DB_VERSIONS_CMD=${DB_VERSIONS_CMD:-"docker exec supabase-db psql -U postgres -d postgres -Atc 'select version from public.schema_versions'"}

want=$(git -C "$GIT_DIR_" ls-tree --name-only "$SHA" supabase/migrations/ \
  | sed -n 's#^supabase/migrations/\([0-9]\{14\}\)_.*\.sql$#\1#p' | sort -u)
if ! have=$(bash -c "$DB_VERSIONS_CMD" 2>/dev/null); then
  echo "refused: không đọc được public.schema_versions (chưa chạy migration 20261228040000_schema_versions.sql? DB không chạy?)" >&2
  exit 4
fi
missing=$(comm -23 <(printf '%s\n' "$want") <(printf '%s\n' "$have" | sort -u) | sed '/^$/d')
if [ -n "$missing" ]; then
  echo "refused: migration của $SHA chưa chạy trên DB — chạy infra/vps/supabase/migrate.sh <file> trước:" >&2
  printf '  %s\n' $missing >&2
  exit 4
fi
echo "migrations ok ($(printf '%s\n' "$want" | sed '/^$/d' | wc -l | tr -d ' ') file)"
