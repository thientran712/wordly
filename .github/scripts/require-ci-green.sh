#!/usr/bin/env bash
# Chặn deploy khi CI chưa xanh (rà soát NFR 28/12/2026, mục B4).
#   require-ci-green.sh <sha>     (cần GH_TOKEN có checks:read, GITHUB_REPOSITORY, git đủ lịch sử)
#
# CI (ci.yml) chỉ chạy khi commit chạm code web/DB → commit chỉ sửa docs/mobile
# không có check. Nên lấy commit GẦN NHẤT (theo nhánh chính, --first-parent)
# có đổi các đường dẫn đó: mã web/DB của <sha> giống hệt commit này, và commit
# này phải có check "Test · Build · Lint" thành công. CI còn đang chạy → đợi.
set -euo pipefail

SHA="${1:?thiếu sha}"
REPO="${GITHUB_REPOSITORY:?thiếu GITHUB_REPOSITORY}"
CHECK="Test · Build · Lint"
WAIT_SECONDS="${WAIT_SECONDS:-1200}"
# Khớp `on.push.paths` của ci.yml
PATHS=(web supabase migrations PROGRESS.md .github/workflows/ci.yml)

code_sha=$(git log -1 --first-parent --format=%H "$SHA" -- "${PATHS[@]}")
[ -n "$code_sha" ] || { echo "::error::Không tìm thấy commit nào chạm code web/DB tính từ $SHA"; exit 1; }
if [ "$code_sha" != "$(git rev-parse "$SHA")" ]; then
  echo "$SHA không đổi code web/DB — kiểm CI của commit gần nhất có đổi: $code_sha"
fi

start=$(date +%s)
deadline=$(( start + WAIT_SECONDS ))
while :; do
  # Lần chạy mới nhất của check (chạy lại sau khi đỏ → lấy kết quả mới)
  state=$(gh api "repos/$REPO/commits/$code_sha/check-runs?per_page=100" \
    --jq "[.check_runs[] | select(.name == \"$CHECK\")] | sort_by(.started_at) | last | if . == null then \"missing\" else \"\(.status) \(.conclusion)\" end")
  echo "CI \"$CHECK\" @ ${code_sha:0:7}: $state"
  case "$state" in
    "completed success") echo "CI xanh — cho deploy."; exit 0 ;;
    completed*) echo "::error::CI của ${code_sha:0:7} không xanh ($state) — không deploy."; exit 1 ;;
    missing)
      # Vừa merge thì check có thể chưa kịp tạo; quá 3 phút vẫn không có = CI không chạy
      if [ $(( $(date +%s) - start )) -ge "${MISSING_GRACE_SECONDS:-180}" ]; then
        echo "::error::${code_sha:0:7} không có check \"$CHECK\" — không deploy."; exit 1
      fi ;;
  esac
  if [ "$(date +%s)" -ge "$deadline" ]; then
    echo "::error::Hết giờ chờ CI của ${code_sha:0:7} ($state) — không deploy."; exit 1
  fi
  sleep 30
done
