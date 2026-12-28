-- ════════════════════════════════════════════════════════════════════════════
-- Xoá cột cũ email_preferences.unsubscribe_token
--
-- VÌ SAO: link huỷ nhận email đã chuyển sang token ký HMAC có user_id
-- (web/src/lib/email/unsubscribe.js, PR #99) — không còn code web/iOS, hàm hay
-- trigger SQL nào đọc/ghi cột này. Giữ lại chỉ là thêm một mã bí mật lâu dài
-- không dùng tới (GET /api/email-preferences trả select("*") nên còn lộ ra
-- client). Ràng buộc UNIQUE email_preferences_unsubscribe_token_key tự mất
-- theo cột.
--
-- Chạy SAU khi deploy web của PR này (code đang chạy không đọc cột, nên thứ
-- tự không bắt buộc, nhưng làm vậy cho chắc). Idempotent.
-- ════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.email_preferences
  DROP COLUMN IF EXISTS unsubscribe_token;
