#!/usr/bin/env bash
# Diễn tập khôi phục backup production (rà soát NFR 28/12/2026, mục B5) — chạy trên MAC.
#
# Chứng minh bản sao lưu mã hoá (backup-age.sh: db-<stamp>.dump.age = pg_dump -Fc
# mã hoá age) khôi phục được, và thử migration đang chờ trên dữ liệu thật mà
# không cần staging. Khôi phục vào một container Postgres TẠM (cùng image
# supabase/postgres như production), KHÔNG đụng Supabase local đang dùng.
#
#   infra/vps/supabase/restore-drill.sh [tuỳ chọn]
#     --file <db-*.dump.age>   bản backup đã tải (bỏ trống: tự tải bản mới nhất bằng rclone)
#     --key <file>             khoá riêng age (mặc định ~/Documents/keys/wordly-backup-age.key)
#     --since <version>        áp các migration supabase/migrations/<version>_* MỚI HƠN version này
#                              (production chạy migration bằng psql, không có bảng lịch sử)
#     --image <image>          mặc định public.ecr.aws/supabase/postgres:17.6.1.136 (bản trên VPS)
#     --port <port>            cổng 127.0.0.1 của DB tạm (mặc định 54399)
#     --keep                   giữ container sau khi xong để soi tiếp (psql cổng trên, user supabase_admin)
#
# Tự tải cần rclone + remote "r2" trỏ bucket backup (giống trên VPS):
#   RCLONE_REMOTE=r2:wordly-backups/prod
# Dữ liệu giải mã chỉ nằm trong thư mục tạm quyền 700 và bị xoá khi thoát.
set -euo pipefail

FILE=""
KEY="${HOME}/Documents/keys/wordly-backup-age.key"
SINCE=""
IMAGE="public.ecr.aws/supabase/postgres:17.6.1.136"
PORT=54399
KEEP=0
REMOTE="${RCLONE_REMOTE:-r2:wordly-backups/prod}"
NAME="wordly-restore-drill"
REPO=$(cd "$(dirname "$0")/../../.." && pwd)

die() { echo "restore-drill: $*" >&2; exit 1; }
while [ $# -gt 0 ]; do
  case "$1" in
    --file) FILE="$2"; shift 2 ;;
    --key) KEY="$2"; shift 2 ;;
    --since) SINCE="$2"; shift 2 ;;
    --image) IMAGE="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --keep) KEEP=1; shift ;;
    -h|--help) sed -n '2,24p' "$0"; exit 0 ;;
    *) die "tuỳ chọn lạ: $1" ;;
  esac
done

for c in age docker; do command -v "$c" >/dev/null || die "thiếu $c (brew install $c)"; done
docker info >/dev/null 2>&1 || die "Docker chưa chạy"
[ -f "$KEY" ] || die "không thấy khoá age: $KEY"
if grep -qx "$NAME" <<< "$(docker ps -a --format '{{.Names}}')"; then
  die "container $NAME đang tồn tại (lần trước --keep?) — docker rm -f $NAME rồi chạy lại"
fi

WORK=$(mktemp -d); chmod 700 "$WORK"
cleanup() {
  rm -rf "$WORK"
  if [ "$KEEP" = 1 ]; then
    echo "Giữ container: psql postgresql://supabase_admin:postgres@127.0.0.1:$PORT/postgres  (xoá: docker rm -f $NAME)"
  else
    docker rm -f "$NAME" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

# 1) Lấy bản backup
if [ -z "$FILE" ]; then
  command -v rclone >/dev/null || die "không có --file và không có rclone để tự tải"
  latest=$(rclone lsf "$REMOTE" --include 'db-*.dump.age' | sort | tail -1)
  [ -n "$latest" ] || die "không thấy db-*.dump.age trong $REMOTE"
  echo "Tải $REMOTE/$latest"
  rclone copyto "$REMOTE/$latest" "$WORK/$latest"
  FILE="$WORK/$latest"
fi
[ -f "$FILE" ] || die "không thấy file: $FILE"
echo "Backup: $(basename "$FILE") ($(du -h "$FILE" | cut -f1))"

# 2) Giải mã (sai khoá / file hỏng → dừng ở đây)
age -d -i "$KEY" -o "$WORK/db.dump" "$FILE" || die "giải mã thất bại (sai khoá hoặc file hỏng)"

# 3) DB tạm
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=postgres \
  -p "127.0.0.1:$PORT:5432" "$IMAGE" >/dev/null
sql() { docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 -U supabase_admin -d postgres "$@"; }
echo -n "Đợi Postgres tạm"
# Image chạy script khởi tạo trên một server tạm rồi khởi động lại → phải đợi
# dòng "init process complete" rồi mới đợi server thật nhận kết nối.
ready=0
for _ in $(seq 1 90); do
  if grep -q "init process complete" <<< "$(docker logs "$NAME" 2>&1)" \
     && [ "$(sql -Atc "select 1" 2>/dev/null)" = 1 ]; then ready=1; break; fi
  echo -n "."; sleep 2
done
echo
[ "$ready" = 1 ] || die "Postgres tạm không lên (docker logs $NAME)"
# Role production có mà image trống chưa có (thiếu → lỗi GRANT/OWNER khi khôi phục)
sql -c "DO \$\$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_functions_admin') THEN
    CREATE ROLE supabase_functions_admin NOLOGIN; END IF; END \$\$;"

# 4) Khôi phục
echo "Khôi phục..."
set +e
docker exec -i "$NAME" pg_restore -U supabase_admin -d postgres --clean --if-exists \
  < "$WORK/db.dump" > "$WORK/restore.log" 2>&1
rc=$?
set -e
errors=$(grep -c '^pg_restore: error' "$WORK/restore.log" || true)
echo "pg_restore xong (mã $rc, $errors lỗi)"
[ "$errors" = 0 ] || grep '^pg_restore: error' "$WORK/restore.log" | sort | uniq -c | head -20

# 5) Số dòng các bảng chính
count_tables() {
  sql -c "
    SELECT 'auth.users' AS bang, count(*) AS so_dong FROM auth.users
    UNION ALL SELECT 'profiles', count(*) FROM public.profiles
    UNION ALL SELECT 'words', count(*) FROM public.words
    UNION ALL SELECT 'translate_history', count(*) FROM public.translate_history
    UNION ALL SELECT 'user_progress', count(*) FROM public.user_progress
    UNION ALL SELECT 'journal_entries', count(*) FROM public.journal_entries
    UNION ALL SELECT 'entitlements', count(*) FROM public.entitlements
    UNION ALL SELECT 'web_pro', count(*) FROM public.web_pro
    UNION ALL SELECT 'push_devices', count(*) FROM public.push_devices;"
  echo "Bảng public chưa bật RLS (phải rỗng):"
  sql -Atc "SELECT relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity"
}
count_tables

# 6) Migration đang chờ
if [ -n "$SINCE" ]; then
  pending=()
  for f in "$REPO"/supabase/migrations/*.sql; do
    v=$(basename "$f" | cut -d_ -f1)
    [[ "$v" > "$SINCE" ]] && pending+=("$f")
  done
  if [ ${#pending[@]} -eq 0 ]; then
    echo "Không có migration nào mới hơn $SINCE."
  else
    for f in "${pending[@]}"; do
      echo "Áp migration $(basename "$f") (user postgres, như production)"
      docker exec -i "$NAME" psql -X -q -v ON_ERROR_STOP=1 -U postgres -d postgres < "$f" \
        || die "migration $(basename "$f") LỖI trên dữ liệu thật — đừng chạy lên production"
    done
    echo "Sau migration:"
    count_tables
  fi
else
  echo "Bỏ qua migration (dùng --since <version> để thử migration đang chờ)."
fi

if [ "$errors" = 0 ]; then
  echo "DIỄN TẬP OK: backup giải mã + khôi phục sạch."
else
  echo "DIỄN TẬP XONG CÓ $errors LỖI pg_restore — đọc danh sách trên trước khi tin bản backup này."
  exit 2
fi
