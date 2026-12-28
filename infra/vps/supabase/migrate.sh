#!/usr/bin/env bash
# Chạy MỘT migration lên DB prod rồi ghi version vào public.schema_versions (deploy-sha.sh kiểm bảng này,
# xem infra/vps/web/check-migrations.sh). Chỉ lấy file từ main đã merge trong src.git — không chạy file tay.
#   migrate.sh 20261228040100_pg_stat_statements.sql     (trên VPS, deploy-wordly, CHỈ khi chủ dự án đồng ý)
# Không dùng --single-transaction: nhiều migration tự BEGIN/COMMIT. ON_ERROR_STOP → lỗi thì KHÔNG ghi version.
set -euo pipefail
f=$(basename "${1:?tên file migration, vd 20261228040100_pg_stat_statements.sql}")
v="${f%%_*}"
[[ "$v" =~ ^[0-9]{14}$ ]] || { echo "tên file phải bắt đầu bằng 14 chữ số" >&2; exit 2; }
SRC=/opt/wordly/prod/web/src.git
git -C "$SRC" fetch --quiet origin "+refs/heads/main:refs/remotes/origin/main"
sql=$(git -C "$SRC" show "origin/main:supabase/migrations/$f")
psql_() { docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"; }
printf '%s\n' "$sql" | psql_
psql_ -c "INSERT INTO public.schema_versions (version) VALUES ('$v') ON CONFLICT DO NOTHING"
psql_ -c "NOTIFY pgrst, 'reload schema'"
echo "migrated $f"
