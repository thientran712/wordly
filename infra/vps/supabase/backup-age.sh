#!/usr/bin/env bash
# Sao lưu hằng ngày có mã hóa (thay backup.sh + backup-offsite.sh cũ trên VPS Contabo). Chạy bằng deploy-wordly qua
# /etc/cron.d/wordly. pg_dump -Fc toàn DB, tar file storage, tar cấu hình (.env, compose, nginx); mã hóa từng
# phần bằng `age` (khóa công khai ở /etc/wordly-backup.pub; khóa riêng KHÔNG nằm trên VPS), giữ 3 ngày ở máy,
# đẩy lên bucket R2 riêng tư wordly-backups (prefix prod/) bằng rclone remote "r2" (do r2-setup.sh tạo), giữ 30 ngày.
# Không sao lưu Redis (Wordly không dùng Redis).
set -euo pipefail
ROOT=${ROOT:-/opt/wordly/prod}
OUT=${BACKUP_DIR:-/var/backups/wordly/prod}
BUCKET=${R2_BUCKET:-wordly-backups}
PREFIX=${R2_PREFIX:-prod}
KEEP_DAYS=${KEEP_DAYS:-30}
RCPT=$(cat /etc/wordly-backup.pub)
STAMP=$(date -u +%Y%m%d-%H%M%S)
umask 077
mkdir -p "$OUT/watchdog"
enc() { age -r "$RCPT" -o "$OUT/$1.age"; }
docker exec supabase-db pg_dump -U postgres -Fc postgres | enc "db-$STAMP.dump"
[ -d "$ROOT/supabase/volumes/storage" ] && tar -C "$ROOT/supabase/volumes" -cf - storage | enc "storage-$STAMP.tar" || true
tar -C / -cf - "${ROOT#/}/supabase/.env" "${ROOT#/}/supabase/docker-compose.yml" "${ROOT#/}/supabase/volumes/api" \
  "${ROOT#/}/supabase/volumes/pooler" "${ROOT#/}/supabase/volumes/functions" "${ROOT#/}/web/.env" \
  "${ROOT#/}/web/docker-compose.yml" etc/nginx/sites-available/wordly.conf etc/cron.d/wordly 2>/dev/null | enc "config-$STAMP.tar"
find "$OUT" -name '*.age' -mtime +3 -delete
rclone copy "$OUT" "r2:$BUCKET/$PREFIX" --include "*-$STAMP.*" --s3-no-check-bucket --s3-no-head
rclone delete "r2:$BUCKET/$PREFIX" --min-age "${KEEP_DAYS}d" --s3-no-check-bucket
touch "$OUT/watchdog/offsite-ok"
echo "$(date -Is) backup $STAMP ok: $(ls "$OUT" | grep -c "$STAMP") file"
