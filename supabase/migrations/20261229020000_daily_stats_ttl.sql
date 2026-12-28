-- ════════════════════════════════════════════════════════════════════════════
-- Hạn giữ usage_daily (90 ngày) + app_activity_daily (400 ngày)
--
-- VÌ SAO: hai bảng gắn user_id, giữ vĩnh viễn — chính sách quyền riêng tư cần
-- hạn xoá. Hạn giữ do web quyết (web/src/lib/privacy/daily-stats-ttl.js), dài
-- hơn khoảng xa nhất tính năng đọc: hạn mức chỉ đọc hôm nay; admin_stats đọc
-- xa nhất 37 ngày (giữ lại D7). Chặn p_keep_days < 40 để không làm hỏng số
-- liệu admin. "Ngày" theo giờ Việt Nam như lúc ghi.
--
-- Xoá theo lô (p_limit dòng/lần) — cron /api/cron/send-emails gọi mỗi giờ bằng
-- service_role, lặp tới khi lô chưa đầy. Chỉ mục theo day: app_activity_daily
-- đã có; usage_daily thêm mới (bảng nhỏ — vài nghìn dòng/ngày, tạo nhanh).
-- Idempotent.
-- ════════════════════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS usage_daily_day_idx ON public.usage_daily (day);

CREATE OR REPLACE FUNCTION public.cleanup_usage_daily(p_keep_days integer, p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  n integer;
BEGIN
  IF p_keep_days IS NULL OR p_keep_days < 40 THEN
    RAISE EXCEPTION 'p_keep_days phải >= 40';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'p_limit phải >= 1';
  END IF;
  DELETE FROM public.usage_daily u
   WHERE (u.user_id, u.day, u.kind) IN (
     SELECT x.user_id, x.day, x.kind FROM public.usage_daily x
      WHERE x.day < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - p_keep_days
      LIMIT p_limit);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_app_activity_daily(p_keep_days integer, p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  n integer;
BEGIN
  IF p_keep_days IS NULL OR p_keep_days < 40 THEN
    RAISE EXCEPTION 'p_keep_days phải >= 40';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'p_limit phải >= 1';
  END IF;
  DELETE FROM public.app_activity_daily a
   WHERE (a.user_id, a.day) IN (
     SELECT x.user_id, x.day FROM public.app_activity_daily x
      WHERE x.day < (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - p_keep_days
      LIMIT p_limit);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_usage_daily(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_usage_daily(integer, integer) TO service_role;
REVOKE ALL ON FUNCTION public.cleanup_app_activity_daily(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_app_activity_daily(integer, integer) TO service_role;
