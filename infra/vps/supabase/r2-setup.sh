#!/usr/bin/env bash
# Một lần, trên VPS bằng deploy-wordly: ghi rclone remote "r2" cho bucket sao lưu. Khóa gõ ẩn tại đây, chỉ vào
# ~/.config/rclone/rclone.conf (600). Cần R2 account id + API token quyền Object Read & Write riêng bucket wordly-backups.
set -euo pipefail
read -rp "R2 account id: " acct
read -rsp "Access key id: " ak; echo
read -rsp "Secret access key: " sk; echo
mkdir -p ~/.config/rclone; umask 077
cat > ~/.config/rclone/rclone.conf <<CONF
[r2]
type = s3
provider = Cloudflare
access_key_id = $ak
secret_access_key = $sk
endpoint = https://$acct.r2.cloudflarestorage.com
CONF
rclone lsd r2: --s3-no-check-bucket 2>&1 | head -3 || true
echo "r2 remote written"
