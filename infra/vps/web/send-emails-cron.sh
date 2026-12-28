#!/usr/bin/env bash
set -euo pipefail
cd /opt/wordly/prod/web
SECRET=$(grep "^CRON_SECRET=" .env | cut -d= -f2)
# Cổng của màu đang chạy (blue/green, xem swap.sh); chưa từng swap = 13500.
# Khoá CHIA SẺ theo cổng suốt lượt gọi: swap.sh lấy khoá độc quyền của cổng cũ để chờ lượt này
# xong rồi mới tắt màu cũ. Không lấy được ngay = swap đang tắt cổng này → đọc lại ACTIVE_PORT (đã đổi).
for _ in 1 2 3; do
  PORT=$(cat ACTIVE_PORT 2>/dev/null || echo 13500)
  exec 8>".cron.$PORT.lock"
  flock -s -n 8 && break
  sleep 2
done
curl -sf -X POST "http://localhost:$PORT/api/cron/send-emails" -H "Authorization: Bearer $SECRET"
echo
