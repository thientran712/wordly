#!/usr/bin/env bash
# Đọc log cron nhắc ôn (send-emails-cron.sh, mỗi dòng một JSON { push, widget, renewal, rate_limit })
# và in mỗi sự cố một dòng — watchdog.sh gom vào email báo động. Không có sự cố → không in gì.
#   cron-log-check.sh <log> [N=3]
# • Lượt cuối push fatal / push lỗi hẳn / không phải JSON → báo ngay.
# • push failed > 0, budget_exhausted, hoặc job nào trả { error } → chỉ báo khi N lượt LIÊN TIẾP đều vậy
#   (một lượt lẻ là chuyện thường: một máy lỗi mạng).
# Nội dung in ra phải ổn định giữa các lượt (không duration_ms/số đếm) — watchdog gửi email khi danh sách đổi.
set -uo pipefail
log="$1"; runs="${2:-3}"

# Log rỗng (vừa logrotate copytruncate) → chưa có gì để xét; tuổi log watchdog kiểm riêng.
[ -s "$log" ] || exit 0
last=$(tail -n 1 "$log")
if ! printf '%s' "$last" | jq -e 'type == "object"' >/dev/null 2>&1; then
  echo "Cron nhắc ôn lần gần nhất trả nội dung không phải JSON (web lỗi?)"
  exit 0
fi
printf '%s' "$last" | jq -r '
  if (.push | type) == "object" and (.push.error | type) == "string" then "Cron nhắc ôn: push lỗi — \(.push.error[0:80])"
  elif (.push.fatal // null) != null then "Cron nhắc ôn: lỗi cấu hình FCM (fatal: \(.push.fatal))"
  else empty end'

bad=0; total=0
while IFS= read -r line; do
  total=$((total + 1))
  verdict=$(printf '%s' "$line" | jq -r '
    if type != "object" then "bad"
    elif ((.push.failed // 0) > 0) or (.push.budget_exhausted == true)
      or ([.[] | objects | has("error")] | any) then "bad"
    else "ok" end' 2>/dev/null || echo bad)
  [ "$verdict" = bad ] && bad=$((bad + 1))
done < <(tail -n "$runs" "$log")
if [ "$total" -ge "$runs" ] && [ "$bad" -eq "$runs" ]; then
  echo "Cron nhắc ôn: ${runs} lượt liên tiếp có push gửi lỗi / hết thời gian / job lỗi (xem send-emails-cron.log)"
fi
