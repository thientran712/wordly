-- ════════════════════════════════════════════════════════════════════════════
-- Giới hạn thời gian giữ translation_cache (rà soát NFR 28/12/2026, mục C7)
--
-- VÌ SAO: bảng giữ câu NGƯỜI DÙNG gõ để dịch (có thể chứa tên, địa chỉ, nội
-- dung riêng tư) mà không gắn user_id → xoá tài khoản không xoá được, và câu
-- nằm vĩnh viễn. Xoá dòng tạo quá p_keep_days ngày (web dùng 90 — xem
-- web/src/lib/privacy/translation-cache-ttl.js). Theo created_at (đã có chỉ
-- mục translation_cache_created_at_idx) — không thêm cột "lần dùng cuối" vì
-- phải ghi DB ở mỗi lượt cache trúng.
--
-- Cron /api/cron/send-emails gọi mỗi giờ bằng service_role. Idempotent.
-- ════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.cleanup_translation_cache(p_keep_days integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  n integer;
BEGIN
  IF p_keep_days IS NULL OR p_keep_days < 1 THEN
    RAISE EXCEPTION 'p_keep_days phải >= 1';
  END IF;
  DELETE FROM public.translation_cache
   WHERE created_at < now() - make_interval(days => p_keep_days);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_translation_cache(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_translation_cache(integer) TO service_role;
