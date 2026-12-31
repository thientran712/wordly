# Hạ tầng VPS self-host — bản sao config (tham khảo, không phải nguồn sự thật)

> **Từ 23/12/2026 Wordly chạy trên VPS Contabo** (IP trong `vars.DEPLOY_HOST_PRODUCTION` / `~/.ssh/config`; 4 vCPU, 7,8 GB, Ubuntu 24.04,
> dùng chung với Classora — KHÔNG đụng `/opt/classora`, `/etc/cron.d/classora-backup`, site nginx `classora.*`).
> Droplet DigitalOcean cũ đã huỷ. SSH: `ssh wordly-new`
> (user `deploy-wordly`, nhóm docker; sudo hẹp ở `/etc/sudoers.d/deploy-wordly` chỉ để áp nginx/logrotate Wordly, xem mục "nginx Contabo"). Đường dẫn dưới đây giữ nguyên như trên droplet cũ.

Đây là **bản sao** config đang chạy thật trên VPS
(`wordly.skillproof.work`) — đưa vào git để tránh "cấu hình trôi không ai
biết" (sửa trực tiếp trên VPS rồi quên, không ai nhớ đã đổi gì). File thật
vẫn sống trên VPS; sửa gì trên VPS thì nhớ đồng bộ lại đây.

Xem thiết kế đầy đủ: `docs/superpowers/specs/2026-10-10-vps-self-hosted-infra-design.md`.
Xem quy trình triển khai từng bước: `docs/superpowers/plans/2026-10-10-vps-self-hosted-migration.md`.

## Cấu trúc

| File | Vị trí thật trên VPS | Ghi chú |
|---|---|---|
| `supabase/docker-compose.yml` | `/opt/wordly/prod/supabase/docker-compose.yml` | Bản chính thức `supabase/supabase` (docker/), đã sửa 2 chỗ (xem dưới) |
| `supabase/.env.example` | — | Bản gốc upstream, CHƯA từng sửa — an toàn commit. `.env` thật (có secret) KHÔNG commit |
| `supabase/backup-age.sh` | `/opt/wordly/prod/supabase/backup-age.sh` | **Contabo**: `pg_dump -Fc` + storage + config, mã hóa `age` (khóa công khai `/etc/wordly-backup.pub`, khóa riêng chỉ ở Mac `~/Documents/keys/wordly-backup-age.key` + password manager), giữ 3 ngày ở máy, đẩy R2 `wordly-backups/prod/` giữ 30 ngày. age VPS là 1.1.1 → khóa X25519 (`age-keygen -pq=false`). Giải mã: `age -d -i <khóa> file.age \| pg_restore` |
| `supabase/r2-setup.sh` | — | Chạy tay một lần: ghi `~/.config/rclone/rclone.conf` (remote `r2`, token bucket `wordly-backups`; `rclone lsd` báo AccessDenied là bình thường) |
| `supabase/docker-compose.mem.yml` | `/opt/wordly/prod/supabase/` (chỉ trên VPS) | Giới hạn RAM từng container Supabase (tổng ~2,5 GB); bật bằng `COMPOSE_FILE=docker-compose.yml:docker-compose.mem.yml` trong `.env` |
| `web/docker-compose.yml` | `/opt/wordly/prod/web/docker-compose.yml` | Container Next.js |
| `web/send-emails-cron.sh` | `/opt/wordly/prod/web/send-emails-cron.sh` | Cron `*/5 * * * *` (`deploy-wordly`) gọi `POST /api/cron/send-emails` — thay Inngest sleepUntil, xem `web/src/lib/email/cron-send-emails.js`; chạy cả email và push (`web/src/lib/push/cron-send-push.js`), phản hồi `{ email, push }` |
| `supabase/migrate.sh` | `/opt/wordly/prod/supabase/migrate.sh` | Chạy MỘT migration (lấy từ `origin/main` trong `src.git`) lên DB prod rồi ghi version vào `public.schema_versions`. Chỉ chạy khi chủ dự án đồng ý |
| `web/check-migrations.sh` | `/opt/wordly/prod/web/check-migrations.sh` | `deploy-sha.sh` gọi trước khi build: commit có migration chưa ghi trong `public.schema_versions` → dừng deploy (exit 4) |
| `web/cron-log-check.sh` | `/opt/wordly/prod/web/cron-log-check.sh` | watchdog gọi để đọc log cron nhắc ôn: fatal → báo ngay; failed/budget_exhausted/job lỗi → khi 3 lượt liên tiếp |
| `logrotate/wordly` | `/etc/logrotate.d/wordly` | Xoay log cron (`/opt/wordly/prod/web/*.log`, `backup.log`) hằng tuần, giữ 8, nén. Đã cài 31/12. Cài lại: `scp` vào `~/staging/logrotate-wordly` rồi `sudo -n /usr/bin/install -m 644 /home/deploy-wordly/staging/logrotate-wordly /etc/logrotate.d/wordly` |
| `nginx/wordly.contabo.conf` | `/etc/nginx/sites-available/wordly.conf` (VPS Contabo, đang chạy từ 23/12/2026) | 2 vhost `app.` + `api.` — xem mục "nginx Contabo" |
| `nginx/wordly.prod.webapp.conf` | `/etc/nginx/sites-available/wordly.prod.webapp.conf` | vhost `app.wordly.skillproof.work`, SSL do certbot tự quản |
| `nginx/wordly.prod.api.conf` | `/etc/nginx/sites-available/wordly.prod.api.conf` | vhost `api.wordly.skillproof.work` |

## Đã sửa so với mặc định upstream (ghi lại để không quên)

**`supabase/docker-compose.yml`:**
- 3 dòng port publish đổi từ bind `0.0.0.0` (mặc định) sang `127.0.0.1` —
  Envoy (`api-gw`, port 8000) + Supavisor pooler (5432, 6543). Mặc định
  upstream expose công khai ra internet, bypass `ufw` (Docker tự thêm rule
  iptables). **KHÔNG được đổi lại `0.0.0.0`** trừ khi hiểu rõ rủi ro.
- Uncomment block `GOTRUE_EXTERNAL_GOOGLE_*` (mặc định comment out).
- Thêm mới `GOTRUE_EXTERNAL_APPLE_ENABLED`/`_CLIENT_ID`/`_REDIRECT_URI`
  (upstream không có sẵn block này, chỉ có Google/GitHub/Azure).

**`.env` thật trên VPS (không commit) có thêm so với `.env.example`:**
```
GOOGLE_ENABLED=true
GOOGLE_CLIENT_ID=<từ Google Cloud Console>
GOOGLE_SECRET=<từ Google Cloud Console>
APPLE_ENABLED=true
APPLE_CLIENT_ID=com.thientran.wordly
# KHÔNG có APPLE_SECRET — app dùng Sign in with Apple native (ID token) trên
# iOS, chỉ cần Client ID để verify audience, không cần OAuth secret của Apple.
SUPABASE_PUBLIC_URL=https://api.wordly.skillproof.work
API_EXTERNAL_URL=https://api.wordly.skillproof.work/auth/v1
SITE_URL=https://app.wordly.skillproof.work
```

**nginx (cả 2 vhost):** thêm `proxy_buffer_size 16k; proxy_buffers 4 16k;
proxy_busy_buffers_size 32k;` — buffer mặc định nginx quá nhỏ cho cookie
session Supabase (chứa JWT, có thể dài). Thiếu thì gặp lỗi
`upstream sent too big header`.

## nginx Contabo (`nginx/wordly.contabo.conf`)

Thay đổi 28/12/2026 (rà soát NFR A6/C1/C6) so với bản đang chạy:

- `api.`: chỉ proxy `/auth/v1/`, `/rest/v1/`, `/storage/v1/`, `/realtime/v1/`
  (realtime có Upgrade header, timeout 300s). Mọi đường khác — Studio `/`,
  `/functions/v1` (edge functions không dùng), `/pg`, `/graphql/v1` (web/iOS
  không dùng) — trả **404**.
- `app.`: header bảo mật (`always`): HSTS 1 năm (KHÔNG `preload`), `nosniff`,
  `Referrer-Policy strict-origin-when-cross-origin`, `X-Frame-Options DENY` +
  CSP `frame-ancestors 'none'`, `Permissions-Policy` (micro + camera chỉ
  `self`). `api.` có HSTS + nosniff + Referrer-Policy.
- gzip kiểu văn bản (đặt trong `server`, không ở `http` — `nginx.conf` Ubuntu đã
  `gzip on;` và VPS dùng chung site Classora); `/_next/static/` cache 1 năm
  `immutable` (không `always` để lỗi 404/502 lúc đổi blue/green không bị cache).
- `add_header` trong `location` xoá header của `server` → location
  `/_next/static/` lặp lại khối header bảo mật. Thêm header mới thì sửa cả 2 chỗ.

**Đã áp 31/12/2026** (bản cũ lưu ở `~deploy-wordly/nginx-backup/`).

**Áp lên VPS** — `deploy-wordly` có sudo hẹp (`/etc/sudoers.d/deploy-wordly`): chỉ `install` từ
`~/staging/wordly.conf` / `~/staging/logrotate-wordly` vào đúng chỗ, `nginx -t`, `systemctl reload nginx`.

```bash
ssh wordly-new 'cp /etc/nginx/sites-available/wordly.conf ~/nginx-backup/wordly.conf.$(date -u +%Y%m%dT%H%M%SZ)'
scp infra/vps/nginx/wordly.contabo.conf wordly-new:staging/wordly.conf
ssh wordly-new 'sudo -n /usr/bin/install -m 644 /home/deploy-wordly/staging/wordly.conf /etc/nginx/sites-available/wordly.conf \
  && sudo -n /usr/sbin/nginx -t && sudo -n /usr/bin/systemctl reload nginx'   # nginx -t lỗi → chép bản backup vào staging, install lại
curl -sI https://app.wordly.skillproof.work | grep -i strict-transport  # có HSTS
curl -s -o /dev/null -w "%{http_code}\n" https://api.wordly.skillproof.work/      # 404
curl -s -o /dev/null -w "%{http_code}\n" https://api.wordly.skillproof.work/auth/v1/health  # 200 (hoặc 401 thiếu apikey)
```

**Vào Supabase Studio** (sau khi chặn `/` ở `api.`): Studio vẫn đi qua Envoy
(`127.0.0.1:8000`, basic auth `DASHBOARD_*`), chỉ không ra internet nữa:

```bash
ssh -N -L 8000:127.0.0.1:8000 wordly-new
# mở http://localhost:8000/ — đăng nhập basic auth như trước
```

## SMTP của GoTrue (email xác nhận / đặt lại mật khẩu)

Khác email nhắc học (Gmail + Nodemailer trong web). GoTrue gửi qua **Resend**:

```
SMTP_HOST=smtp.resend.com
SMTP_PORT=2587          # KHÔNG dùng 465/587 — DigitalOcean chặn cổng SMTP ra ngoài
SMTP_USER=resend
SMTP_PASS=<Resend API key>
SMTP_ADMIN_EMAIL=noreply@wordly.skillproof.work
SMTP_SENDER_NAME=Wordly
```

- 2465 cũng thông nhưng GoTrue chỉ bật TLS ngay từ đầu khi cổng == 465; ở 2465 nó
  chờ STARTTLS → timeout 504. Phải là **2587** (STARTTLS).
- Đổi `.env` xong phải `docker compose up -d --no-deps --force-recreate auth`
  (restart không đọc lại env).
- Trước 11/10/2026 giá trị là mặc định upstream (`supabase-mail`, container không
  tồn tại) → mọi email auth đều lỗi từ lúc migrate.

## Mật khẩu tối thiểu + CAPTCHA (GoTrue)

**Mật khẩu ≥ 8 ký tự** (28/12/2026): `GOTRUE_PASSWORD_MIN_LENGTH: "8"` trong
`supabase/docker-compose.yml` (service `auth`). Chỉ áp khi đăng ký / đặt mật khẩu
mới — tài khoản cũ 6–7 ký tự vẫn đăng nhập được. Web (`lib/auth/password-reset.js`)
và iOS (`ResetPasswordLogic.minPasswordLength`) kiểm ≥ 8 trước để báo lỗi tiếng Việt.
Local: `supabase/config.toml` `minimum_password_length = 8` (cần `supabase stop/start`).

Áp lên VPS (sau khi bản web/iOS có kiểm 8 ký tự đã chạy — không thì người dùng
gặp lỗi `weak_password` chung chung):

```bash
cd /opt/wordly/prod/supabase
# chép docker-compose.yml mới (hoặc thêm dòng GOTRUE_PASSWORD_MIN_LENGTH vào service auth)
docker compose up -d --no-deps --force-recreate auth   # restart không đọc lại env
```

**CAPTCHA (Cloudflare Turnstile) — CHƯA bật, chỉ thiết kế:**
- Cần: tài khoản Cloudflare Turnstile (miễn phí) → site key + secret.
- GoTrue: `GOTRUE_SECURITY_CAPTCHA_ENABLED=true`, `GOTRUE_SECURITY_CAPTCHA_PROVIDER=turnstile`,
  `GOTRUE_SECURITY_CAPTCHA_SECRET=<secret>`. Khi bật, GoTrue đòi `captcha_token`
  cho signup/đăng nhập mật khẩu/OTP/reset.
- Web: widget Turnstile trên form đăng ký/đăng nhập/quên mật khẩu, gửi
  `options.captchaToken` vào `supabase.auth.*`.
- iOS: SDK không có Turnstile native → WKWebView nhỏ lấy token, truyền
  `captchaToken` vào `supabase-swift`. **Phải phát hành bản iOS có captcha TRƯỚC
  khi bật ở GoTrue** — bật sớm thì bản iOS cũ không đăng ký/đăng nhập được.
- Thứ tự: web + iOS gửi token (GoTrue chưa bật vẫn bỏ qua token) → đa số người
  dùng lên bản mới → bật GoTrue.

## Cập nhật hệ điều hành (Contabo, cả máy — Wordly + Classora)

- `unattended-upgrades` tự cài bản vá bảo mật mỗi ngày.
- Từ 31/12/2026 tự reboot khi bản vá cần (`/etc/apt/apt.conf.d/52auto-reboot`): `Automatic-Reboot "true"`,
  giờ `21:30` UTC = 04:30 VN — sau backup Classora (19:30 UTC) và Wordly (20:30 UTC). Chỉ reboot khi có
  `/var/run/reboot-required`. Mọi container `unless-stopped`, docker + nginx enabled → tự lên lại.
- Tắt: root xoá file `52auto-reboot`.

## Cron trên VPS Contabo: `/etc/cron.d/wordly` (root sở hữu, chạy bằng `deploy-wordly`)

```
30 20 * * * deploy-wordly /opt/wordly/prod/supabase/backup-age.sh >> /var/backups/wordly/prod/backup.log 2>&1
*/5 * * * * deploy-wordly /opt/wordly/prod/web/send-emails-cron.sh >> /opt/wordly/prod/web/send-emails-cron.log 2>&1
*/5 * * * * deploy-wordly /opt/wordly/prod/web/watchdog.sh >> /opt/wordly/prod/web/watchdog.log 2>&1
0 1 * * * deploy-wordly /opt/wordly/prod/web/daily-report-cron.sh >> /opt/wordly/prod/web/daily-report.log 2>&1
```

Droplet cũ dùng `backup.sh` + `backup-offsite.sh` (gzip KHÔNG mã hoá) — đã xoá khỏi repo 28/12/2026, các dump cũ trên R2 `wordly-backups/db/` cũng đã xoá.

## Deploy web (CI) và gotcha Contabo

- `deploy-production.yml` → SSH khóa CI (`restrict,command=deploy-sha.sh`) vào Contabo (`vars.DEPLOY_HOST_PRODUCTION`),
  VPS tự lấy code từ `src.git`, build, blue/green (`swap.sh`: blue 13501 / green 13502). Container web có `mem_limit: 512m`.
- Cắt chuyển 23/12 từng 502 vì resolver VPS còn cache A cũ của `api.wordly` (web tự gọi API qua tên miền công khai); tạm ghim `/etc/hosts`, cloud-init xóa dòng này khi reboot và không cần nữa vì DNS đã đúng. Lần chuyển sau: `resolvectl flush-caches` sau khi đổi A.
- Chuyển máy lần sau: dump data-only `-n public -n auth -n storage -T auth.schema_migrations -T storage.migrations`
  (user `supabase_admin`, `--disable-triggers`) rồi `pg_restore --data-only` vào DB đã có schema; `push_log` UNIQUE chống gửi lại push.

## Migration lên prod (từ 28/12/2026)

Prod không có `supabase_migrations.schema_migrations` (migration chạy tay). Bảng `public.schema_versions`
(migration `20261228040000_schema_versions.sql`, backfill mọi migration tới `20261228000200`) ghi những gì đã chạy:

1. Merge PR có migration vào `main`.
2. Trên VPS: `/opt/wordly/prod/supabase/migrate.sh <tên file>.sql` (theo thứ tự tên file) — chạy file, ghi version.
3. Deploy. `deploy-sha.sh` → `check-migrations.sh` từ chối deploy nếu còn migration của commit chưa ghi.

Lỡ chạy migration bằng psql tay: `INSERT INTO public.schema_versions (version) VALUES ('<14 chữ số>')`.

## Rủi ro đã biết

- Config này sống trên VPS **dùng chung** với 2 product khác không liên
  quan (`localex`, `pehub`) — KHÔNG được sửa file của 2 app đó, không được
  chạy lệnh ảnh hưởng toàn host (restart Docker daemon, đổi nginx global
  config) mà không báo trước.
- `web/.env` thật trên VPS = copy gần như y nguyên từ `web/.env.local`, chỉ
  đổi 3 dòng Supabase + thêm `NEXT_PUBLIC_APP_URL` — xem `web/.env.example`
  cho danh sách đầy đủ biến cần có.
