# Supabase local (dev + CI)

Schema dùng chung cho web và iOS. **Chỉ** dùng cho máy dev và CI — production
là stack self-host trên VPS, migration lên đó phải được chủ dự án duyệt.

## Dựng database local

```bash
npx supabase start      # lần đầu: áp migrations/ + seed.sql
npx supabase db reset   # dựng lại từ đầu (XOÁ dữ liệu local)
npx supabase status -o env   # URL + khoá local (giá trị demo công khai của Supabase CLI)
```

`seed.sql` nạp:

| Dữ liệu | Số lượng | Nguồn |
|---|---|---|
| Kho từ `words` (Oxford 5000 + GRE) | ~7.400 | `web/scripts/oxford-5000.json`, `gre-words.json` |
| `spinner_topics` (IELTS Speaking) | 77 | `web/scripts/data/spinner-ielts-topics.mjs` |
| `spinner_deep_talk` | 100 | `web/scripts/data/spinner-deep-talk.mjs` |
| 2 tài khoản test | 2 | `web/scripts/lib/seed-sql.mjs` |

Chưa có `spinner_vocab`, `spinner_interview_questions` — nguồn gốc nằm ngoài repo
(xem `web/scripts/seed-spinner-data.mjs`).

**Không sửa `seed.sql` bằng tay** — sửa nguồn rồi chạy `cd web && node scripts/build-seed.mjs`
(test `tests/unit/seed-sql.test.mjs` đỏ nếu `seed.sql` lệch nguồn).

## Tài khoản test (CHỈ có trên local)

| Email | Mật khẩu | Gói |
|---|---|---|
| `test1@wordly.local` | `wordly-local-123` | Free |
| `test2@wordly.local` | `wordly-local-123` | Pro (gift, không hạn) |

Đã đồng ý điều khoản + qua onboarding. Đăng ký tài khoản mới: mã 6 số xem ở Mailpit
http://127.0.0.1:54324.

## Web + iOS trỏ local

- Web: `web/scripts/dev-local.sh` → http://localhost:49697. `next dev` **từ chối** chạy nếu
  `NEXT_PUBLIC_SUPABASE_URL` không phải local (xem `web/.env.example`).
- iOS: bản Debug trỏ local sẵn (xem `mobile/ios/README.md`).

## Diễn tập khôi phục backup production (trên Mac)

`infra/vps/supabase/restore-drill.sh` — giải mã bản `db-*.dump.age` (khoá riêng
`~/Documents/keys/wordly-backup-age.key`), khôi phục vào container Postgres TẠM (image
`supabase/postgres` cùng bản VPS, cổng 54399 — không đụng Supabase local), in số dòng bảng
chính + bảng chưa bật RLS, rồi (tuỳ chọn) áp migration đang chờ để thử trên dữ liệu thật:

```bash
infra/vps/supabase/restore-drill.sh --file ~/Downloads/db-20261228-020000.dump.age --since 20261228000200
```

Không có `--file` thì tự tải bản mới nhất bằng `rclone` (remote `r2:wordly-backups/prod`, cần
cấu hình rclone trên Mac). Nên chạy mỗi tháng và trước migration lớn.
