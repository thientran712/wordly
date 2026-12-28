-- Nhắc gia hạn Wordly Pro mua trên WEB (chuyển khoản — không tự trừ tiền).
-- Cron /api/cron/send-emails (5 phút) gọi due_web_pro_reminders rồi gửi email +
-- push MỘT lần mỗi kỳ hạn, trong 3 ngày trước khi hết. Logic JS:
-- web/src/lib/billing/renewal-reminder.js (needsRenewalReminder) — sửa cả hai.

BEGIN;

-- Một dòng mỗi (người, mốc hạn): INSERT = giành quyền gửi (chạy chồng không
-- gửi đôi). Gia hạn → mốc mới → kỳ sau lại được nhắc.
CREATE TABLE public.web_pro_reminders (
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at   timestamptz NOT NULL,
  status       text NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent', 'failed', 'skipped')),
  email_ok     boolean,
  push_devices integer NOT NULL DEFAULT 0,
  error        text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, expires_at)
);
ALTER TABLE public.web_pro_reminders ENABLE ROW LEVEL SECURITY;
-- Không policy nào: chỉ service role (cron).

-- Người có Pro web hết hạn trong (now, now + p_days], chưa nhắc cho mốc này,
-- và KHÔNG có gói Apple/gift che phủ (khớp mergeWebPro trong plan.js):
--  gift vĩnh viễn | Apple còn Pro và đang tự gia hạn | Apple/gift còn Pro tới
--  sau mốc web.
CREATE FUNCTION public.due_web_pro_reminders(p_now timestamptz, p_days integer)
RETURNS TABLE (user_id uuid, email text, name text, expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_catalog AS $$
  SELECT w.user_id, u.email::text, p.name, w.expires_at
  FROM web_pro w
  JOIN auth.users u ON u.id = w.user_id
  LEFT JOIN profiles p ON p.id = w.user_id
  WHERE w.expires_at > p_now
    AND w.expires_at <= p_now + make_interval(days => p_days)
    AND NOT EXISTS (
      SELECT 1 FROM web_pro_reminders r WHERE r.user_id = w.user_id AND r.expires_at = w.expires_at)
    AND NOT EXISTS (
      SELECT 1 FROM entitlements e
      WHERE e.user_id = w.user_id
        -- còn Pro tại p_now (bản SQL của isPro)
        AND ((e.source = 'gift' AND e.expires_at IS NULL)
             OR e.expires_at > p_now
             OR (e.in_grace AND e.grace_expires_at > p_now))
        AND ((e.source = 'gift' AND e.expires_at IS NULL)
             OR (e.source = 'app_store' AND e.auto_renew IS DISTINCT FROM false)
             OR (CASE WHEN e.in_grace AND e.grace_expires_at IS NOT NULL THEN e.grace_expires_at ELSE e.expires_at END) >= w.expires_at))
  ORDER BY w.expires_at
  LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.due_web_pro_reminders(timestamptz, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.due_web_pro_reminders(timestamptz, integer) TO service_role;

COMMIT;
