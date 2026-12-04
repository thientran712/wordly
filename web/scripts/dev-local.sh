#!/usr/bin/env bash
# Chạy website Wordly trên máy với database RIÊNG (Supabase local qua Docker),
# không đụng production. Lần đầu: tạo web/.env.development.local (xem PROGRESS.md 04/12/2026).
#   web/scripts/dev-local.sh          → http://localhost:49697
# Email đăng ký (mã 6 số) xem ở Mailpit: http://127.0.0.1:54324
set -euo pipefail
cd "$(dirname "$0")/../.."
if [ ! -f web/.env.development.local ]; then
  echo "Thiếu web/.env.development.local (trỏ NEXT_PUBLIC_SUPABASE_URL về http://127.0.0.1:54321)." >&2
  exit 1
fi
docker info >/dev/null 2>&1 || { echo "Docker chưa chạy — mở Docker Desktop trước." >&2; exit 1; }
supabase start >/dev/null
cd web
exec npx next dev -p "${PORT:-49697}"
