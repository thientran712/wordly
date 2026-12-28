#!/usr/bin/env bash
# Email báo cáo 8:00 sáng giờ VN cho chủ dự án (spec 2026-10-16-admin-stats-design.md).
# Cron: 0 1 * * * (01:00 UTC = 08:00 Asia/Ho_Chi_Minh).
set -euo pipefail
cd /opt/wordly/prod/web
SECRET=$(grep "^CRON_SECRET=" .env | cut -d= -f2)
# Khoá CHIA SẺ theo cổng suốt lượt gọi: swap.sh lấy khoá độc quyền của cổng cũ để chờ lượt này
# xong rồi mới tắt màu cũ. Không lấy được ngay = swap đang tắt cổng này → đọc lại ACTIVE_PORT (đã đổi).
for _ in 1 2 3; do
  PORT=$(cat ACTIVE_PORT 2>/dev/null || echo 13500)
  exec 8>".cron.$PORT.lock"
  flock -s -n 8 && break
  sleep 2
done
curl -sf -X POST "http://localhost:$PORT/api/cron/daily-report" -H "Authorization: Bearer $SECRET"
echo
