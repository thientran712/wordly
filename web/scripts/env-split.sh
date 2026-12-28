#!/usr/bin/env bash
# Tách khoá production ra khỏi web/.env.local (rà soát NFR 28/12/2026, mục B2).
#
# Trước: web/.env.local = khoá PRODUCTION (kể cả service role) → mọi script /
#        `next dev` / test lỡ đọc .env.local đều chạm dữ liệu người dùng thật.
# Sau:   web/.env.production.local = khoá production (chỉ `next build`/`next
#        start` đọc — Next bỏ qua file này khi chạy dev và test),
#        web/.env.local = Supabase LOCAL (127.0.0.1:54321).
#
# Chủ dự án tự chạy MỘT lần trên Mac (cần `supabase start` đang chạy):
#   web/scripts/env-split.sh
# Không ghi đè file có sẵn; chạy lại khi đã tách → báo và thoát.
# ENV_DIR=<thư mục> để thử trên bản sao (mặc định: web/).
set -euo pipefail

DIR="${ENV_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
LOCAL="$DIR/.env.local"
PROD="$DIR/.env.production.local"

die() { echo "env-split: $*" >&2; exit 1; }

[ -f "$LOCAL" ] || die "không thấy $LOCAL"

url=$(grep -E '^NEXT_PUBLIC_SUPABASE_URL=' "$LOCAL" | tail -1 | cut -d= -f2- | tr -d '"'"'" || true)
case "$url" in
  http://127.0.0.1*|http://localhost*|"")
    echo "env-split: .env.local đã trỏ local (hoặc không có URL) — không làm gì."
    exit 0 ;;
esac

[ -e "$PROD" ] && die "$PROD đã tồn tại — không ghi đè. Kiểm tay rồi xoá/đổi tên nếu muốn chạy lại."

# Lấy URL + khoá của Supabase LOCAL (giá trị demo công khai của Supabase CLI).
if [ -n "${LOCAL_ENV_FROM:-}" ]; then
  status=$(cat "$LOCAL_ENV_FROM")          # dùng khi thử script, không cần Docker
else
  command -v supabase >/dev/null || die "thiếu Supabase CLI"
  status=$(cd "$DIR/.." && supabase status -o env 2>/dev/null) \
    || die "Supabase local chưa chạy — chạy \`npx supabase start\` trước."
fi
get() { printf '%s\n' "$status" | grep -E "^$1=" | head -1 | cut -d= -f2- | tr -d '"'; }
api=$(get API_URL); anon=$(get ANON_KEY); service=$(get SERVICE_ROLE_KEY)
[ -n "$api" ] && [ -n "$anon" ] && [ -n "$service" ] || die "không đọc được API_URL/ANON_KEY/SERVICE_ROLE_KEY từ supabase status"

# 1) Chuyển khoá production sang .env.production.local (giữ quyền 600).
#    Bỏ VERCEL_OIDC_TOKEN — token cũ từ thời Vercel, không còn dùng.
(umask 077; grep -v -E '^VERCEL_OIDC_TOKEN=' "$LOCAL" > "$PROD")
chmod 600 "$PROD"

# 2) .env.local mới trỏ local. Khoá dịch vụ ngoài (Groq, DeepL, TTS…) KHÔNG
#    copy sang: dev mặc định không tốn tiền; cần thì tự chép từng dòng.
tmp="$LOCAL.tmp.$$"
(umask 077; cat > "$tmp" <<EOF
# Dev/test trên máy — Supabase LOCAL (sinh bởi scripts/env-split.sh $(date +%F)).
# Khoá production nằm ở .env.production.local (chỉ next build / next start đọc).
# Cần dịch vụ ngoài khi dev (GROQ_API_KEY, DEEPL_API_KEY, GOOGLE_TTS_*…)? Chép
# từng dòng từ .env.production.local sang đây — tốn tiền thật, dùng có chủ đích.
NEXT_PUBLIC_SUPABASE_URL=$api
NEXT_PUBLIC_SUPABASE_ANON_KEY=$anon
SUPABASE_SERVICE_ROLE_KEY=$service
NEXT_PUBLIC_APP_URL=http://localhost:49697
WEB_UI_ENABLED=1
EOF
)
mv "$tmp" "$LOCAL"

echo "env-split: xong."
echo "  khoá production → $PROD (quyền 600, đã bỏ VERCEL_OIDC_TOKEN)"
echo "  .env.local      → Supabase local ($api)"
echo "Kiểm: grep NEXT_PUBLIC_SUPABASE_URL \"$LOCAL\" \"$PROD\""
