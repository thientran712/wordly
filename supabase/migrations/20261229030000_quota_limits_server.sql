-- Hạn mức gói miễn phí do DB quyết định (cùng hướng với giá Pro web ở
-- 20261228000200): consume_quota / reserve_quota / save_translation /
-- restore_translations tự tính giới hạn hiệu lực cho auth.uid() từ bảng cấu
-- hình + is_pro(). p_limit của người gọi chỉ còn được SIẾT thêm:
-- giới hạn = LEAST(p_limit, hạn mức DB) — NULL nghĩa là không giới hạn ở vế
-- đó (LEAST bỏ qua NULL).
--
-- reserve_quota không đổi: nó gọi consume_quota nên nhận luật mới luôn.
-- Chữ ký các hàm giữ nguyên → bản web đang chạy (vẫn truyền p_limit như cũ)
-- không vỡ; chạy migration này TRƯỚC hoặc SAU deploy đều được.
--
-- Hai nơi giữ hạn mức phải khớp nhau:
--  - quota_limits ↔ FREE_LIMITS (web/src/lib/billing/plan.js; test
--    quota-limits-migration.test.mjs kiểm giá trị mặc định)
--  - quota_settings.enforced ↔ env BILLING_ENFORCE của web. Tắt thu phí thì
--    đổi CẢ HAI (enforced = false → DB trả về luật cũ: theo p_limit server).
--    Danh sách BILLING_ENFORCE_TEST_USERS không có ở DB: khi enforced = false
--    các tài khoản đó vẫn bị chặn theo p_limit mà server truyền.
-- Pro: is_pro() (bản SQL của isPro + mergeWebPro) — gift vĩnh viễn, Apple còn
-- hạn hoặc đang ân hạn (kể cả Sandbox), Pro web còn hạn.
--
-- save_translation / restore_translations: SECURITY DEFINER, search_path như
-- 20261229010000 (trigger chặn ghi thẳng translate_history nhận ra hàm qua
-- current_user). Thân hàm lọc user_id = auth.uid() ở mọi câu lệnh.
-- Idempotent: chạy lại không ghi đè cấu hình đã chỉnh.

BEGIN;

-- ── Cấu hình ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.quota_settings (
  id         boolean PRIMARY KEY DEFAULT true CHECK (id),  -- đúng một dòng
  enforced   boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.quota_settings (id, enforced) VALUES (true, true) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.quota_limits (
  kind       text PRIMARY KEY CHECK (kind IN ('saved_words', 'advanced_translate', 'dictionary', 'image', 'voice')),
  free_limit integer NOT NULL CHECK (free_limit >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.quota_limits (kind, free_limit) VALUES ('saved_words', 30), ('advanced_translate', 5), ('dictionary', 5), ('image', 1), ('voice', 1)
ON CONFLICT (kind) DO NOTHING;

ALTER TABLE public.quota_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quota_limits ENABLE ROW LEVEL SECURITY;
-- Ai cũng đọc được (không bí mật); chỉ service role / chủ DB sửa.
DROP POLICY IF EXISTS quota_settings_read ON public.quota_settings;
CREATE POLICY quota_settings_read ON public.quota_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS quota_limits_read ON public.quota_limits;
CREATE POLICY quota_limits_read ON public.quota_limits FOR SELECT USING (true);
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.quota_settings FROM public, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.quota_limits FROM public, anon, authenticated;
GRANT SELECT ON public.quota_settings, public.quota_limits TO anon, authenticated;

-- Giới hạn hiệu lực của auth.uid() cho một loại: NULL = không giới hạn
-- (đang tắt chặn, hoặc Pro). Thiếu dòng cấu hình chặn → coi như ĐANG chặn.
CREATE OR REPLACE FUNCTION public.effective_quota_limit(p_kind text)
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_limit integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  SELECT q.free_limit INTO v_limit FROM public.quota_limits q WHERE q.kind = p_kind;
  IF NOT FOUND THEN RAISE EXCEPTION 'unknown quota kind' USING ERRCODE = '22023'; END IF;
  IF NOT COALESCE((SELECT s.enforced FROM public.quota_settings s LIMIT 1), true) THEN RETURN NULL; END IF;
  IF public.is_pro(v_uid) THEN RETURN NULL; END IF;
  RETURN v_limit;
END $$;
REVOKE ALL ON FUNCTION public.effective_quota_limit(text) FROM public, anon, authenticated;

-- ── consume_quota (bản 20261111000100, giới hạn = LEAST(p_limit, DB)) ─────────
CREATE OR REPLACE FUNCTION public.consume_quota(p_kind text, p_limit int, p_word_key text DEFAULT NULL, p_quota_key uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_day      date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_key      text := NULLIF(lower(btrim(p_word_key)), '');
  v_qkey     uuid := CASE WHEN p_kind IN ('advanced_translate', 'voice') THEN p_quota_key END;
  v_limit    int;
  v_used     int;
  v_calls    int;
  v_inserted boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('advanced_translate', 'dictionary', 'image', 'voice') THEN RAISE EXCEPTION 'invalid kind'; END IF;
  IF p_limit IS NOT NULL AND p_limit < 0 THEN RAISE EXCEPTION 'invalid limit'; END IF;
  IF v_key IS NOT NULL AND length(v_key) > 100 THEN RAISE EXCEPTION 'invalid word key'; END IF;
  v_limit := LEAST(p_limit, effective_quota_limit(p_kind));

  SELECT u.count INTO v_used FROM usage_daily u WHERE u.user_id = v_uid AND u.day = v_day AND u.kind = p_kind;
  v_used := COALESCE(v_used, 0);

  -- Từ đã biết: không trừ lượt
  IF p_kind = 'dictionary' AND is_known_word(v_uid, v_key) THEN
    RETURN jsonb_build_object('allowed', true, 'used', v_used, 'free', true, 'charged', false,
      'remaining', CASE WHEN v_limit IS NULL THEN NULL ELSE GREATEST(v_limit - v_used, 0) END);
  END IF;

  -- Câu đang soạn / đang nói đã trừ hôm nay và còn trong 40 lượt gọi → không trừ thêm.
  -- INSERT giữ khoá dòng key: các request đồng thời cùng key xếp hàng ở đây
  -- nên chỉ một request trừ lượt.
  IF v_qkey IS NOT NULL THEN
    INSERT INTO translate_quota_keys AS k (user_id, day, quota_key, calls) VALUES (v_uid, v_day, v_qkey, 1)
    ON CONFLICT (user_id, day, quota_key) DO UPDATE SET calls = k.calls + 1 WHERE k.calls < 40
    RETURNING k.calls, (k.xmax = 0) INTO v_calls, v_inserted;
    IF v_calls IS NOT NULL AND NOT v_inserted THEN
      RETURN jsonb_build_object('allowed', true, 'used', v_used, 'free', false, 'charged', false,
        'remaining', CASE WHEN v_limit IS NULL THEN NULL ELSE GREATEST(v_limit - v_used, 0) END);
    END IF;
    -- Key mới (vừa chèn) hoặc đã đủ 40 lượt gọi → trừ một lượt mới bên dưới
  END IF;

  IF v_limit IS NOT NULL AND v_limit = 0 THEN
    v_used := NULL;
  ELSE
    INSERT INTO usage_daily AS u (user_id, day, kind, count) VALUES (v_uid, v_day, p_kind, 1)
    ON CONFLICT (user_id, day, kind) DO UPDATE SET count = u.count + 1
      WHERE v_limit IS NULL OR u.count < v_limit
    RETURNING u.count INTO v_used;
  END IF;

  IF v_used IS NULL THEN
    -- Hết lượt: key mới không được ghi (lần sau vẫn là "key mới" → vẫn chặn)
    IF v_qkey IS NOT NULL AND v_inserted THEN
      DELETE FROM translate_quota_keys WHERE user_id = v_uid AND day = v_day AND quota_key = v_qkey;
    END IF;
    SELECT u.count INTO v_used FROM usage_daily u WHERE u.user_id = v_uid AND u.day = v_day AND u.kind = p_kind;
    RETURN jsonb_build_object('allowed', false, 'used', COALESCE(v_used, 0), 'remaining', 0, 'free', false, 'charged', false);
  END IF;

  -- Key đã đủ 40 lượt gọi vừa được trừ lượt mới → đếm lại từ 1
  IF v_qkey IS NOT NULL AND v_calls IS NULL THEN
    UPDATE translate_quota_keys SET calls = 1 WHERE user_id = v_uid AND day = v_day AND quota_key = v_qkey;
  END IF;
  IF p_kind = 'dictionary' AND v_key IS NOT NULL THEN
    INSERT INTO dictionary_lookups (user_id, word_key) VALUES (v_uid, v_key) ON CONFLICT DO NOTHING;
  END IF;
  RETURN jsonb_build_object('allowed', true, 'used', v_used, 'free', false, 'charged', true,
    'remaining', CASE WHEN v_limit IS NULL THEN NULL ELSE GREATEST(v_limit - v_used, 0) END);
END $$;
REVOKE ALL ON FUNCTION public.consume_quota(text, int, text, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.consume_quota(text, int, text, uuid) TO authenticated;

-- ── save_translation (bản 20261228010100, giới hạn = LEAST(p_limit, DB)) ──────
CREATE OR REPLACE FUNCTION public.save_translation(
  p_source text, p_translated text, p_direction text, p_limit int DEFAULT NULL, p_mark_existing boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_limit int;
  v_id    uuid;
  v_count int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  IF p_limit IS NOT NULL AND p_limit < 0 THEN RAISE EXCEPTION 'invalid limit' USING ERRCODE = '22023'; END IF;
  v_limit := LEAST(p_limit, effective_quota_limit('saved_words'));
  -- Request lưu của cùng một người xếp hàng ở đây tới hết giao dịch
  PERFORM pg_advisory_xact_lock(hashtextextended('wordly:save:' || v_uid::text, 0));

  IF p_mark_existing THEN
    SELECT id INTO v_id FROM translate_history
     WHERE user_id = v_uid AND source_text = p_source AND direction = p_direction
       AND is_saved AND deleted_at IS NULL
     LIMIT 1;
    IF v_id IS NOT NULL AND v_limit IS NOT NULL THEN
      SELECT count(*) INTO v_count FROM translate_history WHERE user_id = v_uid AND is_saved AND deleted_at IS NULL;
      -- Đủ giới hạn mà từ này đã lưu → bấm lại không mở paywall
      IF v_count >= v_limit THEN RETURN jsonb_build_object('id', v_id, 'limited', false); END IF;
    END IF;
  END IF;

  IF v_limit IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM translate_history WHERE user_id = v_uid AND is_saved AND deleted_at IS NULL;
    IF v_count >= v_limit THEN RETURN jsonb_build_object('id', NULL, 'limited', true); END IF;
  END IF;

  IF p_mark_existing THEN
    v_id := NULL;
    SELECT id INTO v_id FROM translate_history
     WHERE user_id = v_uid AND source_text = p_source AND direction = p_direction
       AND NOT is_saved AND deleted_at IS NULL
     ORDER BY saved_at DESC
     LIMIT 1;
    IF v_id IS NOT NULL THEN
      UPDATE translate_history SET is_saved = true, saved_at = now() WHERE id = v_id AND user_id = v_uid;
      RETURN jsonb_build_object('id', v_id, 'limited', false);
    END IF;
  END IF;

  INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved, saved_at)
  VALUES (v_uid, p_source, p_translated, p_direction, true, now())
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id, 'limited', false);
END $$;
REVOKE ALL ON FUNCTION public.save_translation(text, text, text, int, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_translation(text, text, text, int, boolean) TO authenticated;

-- ── restore_translations (bản 20261228010100, giới hạn = LEAST(p_limit, DB)) ──
CREATE OR REPLACE FUNCTION public.restore_translations(p_ids uuid[], p_limit int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_limit int;
  v_count int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  v_limit := LEAST(p_limit, effective_quota_limit('saved_words'));
  PERFORM pg_advisory_xact_lock(hashtextextended('wordly:save:' || v_uid::text, 0));

  IF v_limit IS NOT NULL AND EXISTS (
    SELECT 1 FROM translate_history
     WHERE user_id = v_uid AND id = ANY (p_ids) AND is_saved AND deleted_at IS NOT NULL) THEN
    SELECT count(*) INTO v_count FROM translate_history WHERE user_id = v_uid AND is_saved AND deleted_at IS NULL;
    IF v_count >= v_limit THEN RETURN jsonb_build_object('restored', 0, 'limited', true); END IF;
  END IF;

  UPDATE translate_history SET deleted_at = NULL WHERE user_id = v_uid AND id = ANY (p_ids);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN jsonb_build_object('restored', v_count, 'limited', false);
END $$;
REVOKE ALL ON FUNCTION public.restore_translations(uuid[], int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.restore_translations(uuid[], int) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
