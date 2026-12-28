#!/usr/bin/env bash
# Blue/green không gián đoạn: chạy màu mới song song, kiểm /api/health?deep=1
# (đúng commit VÀ nối được DB), rồi mới chuyển nginx (reload), chờ lượt cron
# đang gọi màu cũ chạy xong, rồi tắt màu cũ. Lỗi → tắt màu mới,
# màu cũ vẫn phục vụ như chưa có gì.
# Wordly không có bước migrate tự động: migration SQL chạy tay TRƯỚC khi deploy.
set -euo pipefail
: "${TAG:?}"
cd /opt/wordly/prod/web

ACTIVE=$(cat ACTIVE 2>/dev/null || echo legacy)   # legacy = container web-web-1 cổng 13500 (deploy tay cũ)
if [ "$ACTIVE" = blue ]; then NEXT=green; PORT=13502; else NEXT=blue; PORT=13501; fi
case "$ACTIVE" in blue) OLD_PORT=13501 ;; green) OLD_PORT=13502 ;; *) OLD_PORT=13500 ;; esac

IMAGE_TAG="$TAG" HOST_PORT="$PORT" docker compose -p "wordly-$NEXT" up -d --force-recreate

ok=""
for _ in $(seq 1 45); do
  if curl -fsS --max-time 10 "http://127.0.0.1:$PORT/api/health?deep=1" 2>/dev/null | grep -q "\"sha\":\"$TAG\""; then ok=1; break; fi
  sleep 2
done
if [ -z "$ok" ]; then
  IMAGE_TAG="$TAG" HOST_PORT="$PORT" docker compose -p "wordly-$NEXT" down
  echo "unhealthy: $NEXT ($PORT) không báo đúng commit $TAG hoặc không nối được DB — giữ nguyên $ACTIVE" >&2
  exit 1
fi

sudo /usr/local/sbin/wordly-switch-upstream "$PORT"
echo "$NEXT" > ACTIVE
echo "$PORT" > ACTIVE_PORT

# Cron (send-emails-cron.sh, daily-report-cron.sh) giữ khoá CHIA SẺ .cron.<cổng>.lock suốt lượt gọi.
# Lượt mới từ giờ đọc ACTIVE_PORT mới; lấy khoá ĐỘC QUYỀN của cổng cũ = chờ lượt đang chạy trên màu cũ
# xong (push tới 240 s) — trước đây tắt ngay làm lượt push bị cắt, push_log kẹt "sending".
exec 7>".cron.$OLD_PORT.lock"
flock -w 270 7 || echo "warn: cron trên cổng $OLD_PORT chưa xong sau 270 s — vẫn tắt màu cũ" >&2

if [ "$ACTIVE" = legacy ]; then
  docker rm -f web-web-1 >/dev/null 2>&1 || true
else
  IMAGE_TAG=retired HOST_PORT=0 docker compose -p "wordly-$ACTIVE" down -t 30
fi
echo "live: $NEXT on $PORT"
