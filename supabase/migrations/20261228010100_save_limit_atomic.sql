-- NFR C8 (rà soát 28/12/2026): giới hạn 30 từ đã lưu (gói miễn phí) kiểm
-- NGUYÊN TỬ. Trước đây route đếm rồi mới chèn → nhiều request "Lưu" song song
-- cùng đếm được 29 và cùng chèn (vượt giới hạn).
--
-- Hai hàm SECURITY INVOKER (RLS translate_history vẫn áp — chỉ đụng dòng của
-- chính mình) khoá theo người (advisory lock trong giao dịch) rồi mới đếm + ghi.
-- p_limit do SERVER quyết (resolveSaveLimit, enforce.js): NULL = không giới hạn
-- (Pro / chưa bật chặn).
--
-- Chỉ THÊM hàm: bản web đang chạy không đổi. Chạy TRƯỚC khi deploy code mới.

BEGIN;

-- Lưu một từ. p_mark_existing = false: luôn chèn dòng mới đã lưu (POST
-- is_saved). true (PATCH "Lưu"): đã lưu rồi → trả dòng đó (bấm lại không tính
-- thêm, kể cả khi đủ 30); có dòng lịch sử chưa lưu → đánh dấu lưu; không có →
-- chèn mới.
-- → { id, limited } — limited true: đã đủ p_limit từ, không ghi gì.
CREATE OR REPLACE FUNCTION public.save_translation(
  p_source text, p_translated text, p_direction text, p_limit int DEFAULT NULL, p_mark_existing boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_catalog AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_id    uuid;
  v_count int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  IF p_limit IS NOT NULL AND p_limit < 0 THEN RAISE EXCEPTION 'invalid limit' USING ERRCODE = '22023'; END IF;
  -- Request lưu của cùng một người xếp hàng ở đây tới hết giao dịch
  PERFORM pg_advisory_xact_lock(hashtextextended('wordly:save:' || v_uid::text, 0));

  IF p_mark_existing THEN
    SELECT id INTO v_id FROM translate_history
     WHERE user_id = v_uid AND source_text = p_source AND direction = p_direction
       AND is_saved AND deleted_at IS NULL
     LIMIT 1;
    IF v_id IS NOT NULL AND p_limit IS NOT NULL THEN
      SELECT count(*) INTO v_count FROM translate_history WHERE user_id = v_uid AND is_saved AND deleted_at IS NULL;
      -- Đủ giới hạn mà từ này đã lưu → bấm lại không mở paywall
      IF v_count >= p_limit THEN RETURN jsonb_build_object('id', v_id, 'limited', false); END IF;
    END IF;
  END IF;

  IF p_limit IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM translate_history WHERE user_id = v_uid AND is_saved AND deleted_at IS NULL;
    IF v_count >= p_limit THEN RETURN jsonb_build_object('id', NULL, 'limited', true); END IF;
  END IF;

  IF p_mark_existing THEN
    v_id := NULL;
    SELECT id INTO v_id FROM translate_history
     WHERE user_id = v_uid AND source_text = p_source AND direction = p_direction
       AND NOT is_saved AND deleted_at IS NULL
     ORDER BY saved_at DESC
     LIMIT 1;
    IF v_id IS NOT NULL THEN
      UPDATE translate_history SET is_saved = true, saved_at = now() WHERE id = v_id;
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

-- Hoàn tác xoá mềm. Có TỪ ĐÃ LƯU trong danh sách mà đã đủ p_limit từ → không
-- khôi phục gì (limited). Dòng lịch sử chưa lưu: không chặn. Giữ nguyên luật
-- của route cũ (khôi phục cả nhóm khi còn dưới giới hạn).
-- → { restored, limited }
CREATE OR REPLACE FUNCTION public.restore_translations(p_ids uuid[], p_limit int DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public, pg_catalog AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_count int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('wordly:save:' || v_uid::text, 0));

  IF p_limit IS NOT NULL AND EXISTS (
    SELECT 1 FROM translate_history
     WHERE user_id = v_uid AND id = ANY (p_ids) AND is_saved AND deleted_at IS NOT NULL) THEN
    SELECT count(*) INTO v_count FROM translate_history WHERE user_id = v_uid AND is_saved AND deleted_at IS NULL;
    IF v_count >= p_limit THEN RETURN jsonb_build_object('restored', 0, 'limited', true); END IF;
  END IF;

  UPDATE translate_history SET deleted_at = NULL WHERE user_id = v_uid AND id = ANY (p_ids);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN jsonb_build_object('restored', v_count, 'limited', false);
END $$;
REVOKE ALL ON FUNCTION public.restore_translations(uuid[], int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.restore_translations(uuid[], int) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
