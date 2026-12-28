-- Kiểm migration 20261229010000_translate_history_save_gate trên Postgres TẠM.
-- Chạy: web/tests/sql/run-save-gate.sh (RED_ONLY=1 → không áp migration, phải lỗi).
-- Luật: người dùng (anon/authenticated) không tự đưa một dòng vào trạng thái
-- "từ đã lưu đang hiện" (is_saved AND deleted_at IS NULL) bằng ghi thẳng bảng;
-- việc đó chỉ đi qua save_translation / restore_translations (có kiểm hạn mức).
\set ON_ERROR_STOP on
SET client_min_messages = warning;
\set A '11111111-1111-1111-1111-111111111111'
\set B '22222222-2222-2222-2222-222222222222'

-- Dữ liệu mẫu (service_role/postgres ghi tự do): A có 1 từ đã lưu, 1 từ đã lưu
-- bị xoá mềm, 1 dòng lịch sử chưa lưu, 1 dòng lịch sử chưa lưu bị xoá mềm.
INSERT INTO translate_history (id, user_id, source_text, translated_text, direction, is_saved, deleted_at) VALUES
  ('a0000000-0000-0000-0000-000000000001', :'A', 'saved',      'x', 'EN→VI', true,  NULL),
  ('a0000000-0000-0000-0000-000000000002', :'A', 'saved-del',  'x', 'EN→VI', true,  now()),
  ('a0000000-0000-0000-0000-000000000003', :'A', 'hist',       'x', 'EN→VI', false, NULL),
  ('a0000000-0000-0000-0000-000000000004', :'A', 'hist-del',   'x', 'EN→VI', false, now()),
  ('a0000000-0000-0000-0000-000000000005', :'A', 'hist-del-2', 'x', 'EN→VI', false, now());

SET ROLE authenticated;
SELECT set_config('test.uid', :'A', false);

-- ── g1: ghi thẳng làm TĂNG số từ đã lưu → bị chặn (42501) ──
DO $$ BEGIN
  BEGIN
    INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved)
      VALUES (auth.uid(), 'direct', 'x', 'EN→VI', true);
    RAISE EXCEPTION 'g1: INSERT is_saved=true thẳng vào bảng được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    UPDATE translate_history SET is_saved = true WHERE id = 'a0000000-0000-0000-0000-000000000003';
    RAISE EXCEPTION 'g1: UPDATE is_saved=true thẳng được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    UPDATE translate_history SET deleted_at = NULL WHERE id = 'a0000000-0000-0000-0000-000000000002';
    RAISE EXCEPTION 'g1: khôi phục từ đã lưu (deleted_at=NULL) thẳng được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    UPDATE translate_history SET is_saved = true, deleted_at = NULL WHERE id = 'a0000000-0000-0000-0000-000000000004';
    RAISE EXCEPTION 'g1: khôi phục + lưu cùng lúc thẳng được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    -- chèn dòng đã lưu mà xoá mềm rồi khôi phục → bước khôi phục phải bị chặn
    INSERT INTO translate_history (id, user_id, source_text, translated_text, direction, is_saved, deleted_at)
      VALUES ('a0000000-0000-0000-0000-0000000000ff', auth.uid(), 'sneak', 'x', 'EN→VI', true, now());
    UPDATE translate_history SET deleted_at = NULL WHERE id = 'a0000000-0000-0000-0000-0000000000ff';
    RAISE EXCEPTION 'g1: chèn đã-xoá rồi khôi phục thẳng được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF (SELECT count(*) FROM translate_history WHERE is_saved AND deleted_at IS NULL) <> 1 THEN
    RAISE EXCEPTION 'g1: số từ đã lưu bị đổi (%)', (SELECT count(*) FROM translate_history WHERE is_saved AND deleted_at IS NULL);
  END IF;
END $$;

-- ── g2: các thao tác hợp lệ của route hiện tại vẫn chạy ──
DO $$ DECLARE n int; BEGIN
  -- POST tự ghi lịch sử (is_saved false), như route đang gửi
  INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved, saved_at)
    VALUES (auth.uid(), 'auto', 'x', 'EN→VI', false, now());
  -- Lịch ôn (learning/schedule, quiz) trên từ đã lưu
  UPDATE translate_history SET state = 'relearning', due_at = now(), review_count = 1, last_reviewed_at = now()
    WHERE id = 'a0000000-0000-0000-0000-000000000001' AND is_saved;
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION 'g2: cập nhật lịch ôn'; END IF;
  -- Ghi lại is_saved/deleted_at không đổi trạng thái (từ đã lưu vẫn hiện) → được
  UPDATE translate_history SET is_saved = true, deleted_at = NULL WHERE id = 'a0000000-0000-0000-0000-000000000001';
  -- Xoá mềm (DELETE route) — cả từ đã lưu
  UPDATE translate_history SET deleted_at = now() WHERE id IN ('a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003');
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 2 THEN RAISE EXCEPTION 'g2: xoá mềm (%)', n; END IF;
  -- Khôi phục thẳng dòng lịch sử CHƯA lưu: không tính hạn mức → được
  UPDATE translate_history SET deleted_at = NULL WHERE id = 'a0000000-0000-0000-0000-000000000003';
  -- Bỏ lưu (giảm số từ) → được
  UPDATE translate_history SET is_saved = false WHERE id = 'a0000000-0000-0000-0000-000000000002';
  UPDATE translate_history SET is_saved = true WHERE id = 'a0000000-0000-0000-0000-000000000002';  -- vẫn đang xoá mềm → không tính
END $$;

-- ── g3: lưu / khôi phục qua hàm (có kiểm hạn mức) vẫn chạy và vẫn chặn đúng ──
DO $$ DECLARE r jsonb; BEGIN
  -- Hiện 0 từ đã lưu đang hiện (saved đã xoá mềm ở g2). Giới hạn 2.
  r := save_translation('auto', 'x', 'EN→VI', 2, true);         -- đánh dấu dòng lịch sử 'auto'
  IF (r->>'limited')::boolean OR r->>'id' IS NULL THEN RAISE EXCEPTION 'g3: PATCH lưu qua hàm lỗi %', r; END IF;
  r := save_translation('new-1', 'x', 'EN→VI', 2, false);        -- chèn mới
  IF (r->>'limited')::boolean THEN RAISE EXCEPTION 'g3: POST lưu qua hàm lỗi %', r; END IF;
  r := save_translation('new-2', 'x', 'EN→VI', 2, false);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'g3: hàm không chặn khi đủ giới hạn'; END IF;
  r := restore_translations(ARRAY['a0000000-0000-0000-0000-000000000001'::uuid], 2);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'g3: khôi phục vượt giới hạn'; END IF;
  r := restore_translations(ARRAY['a0000000-0000-0000-0000-000000000001'::uuid], NULL);
  IF (r->>'restored')::int <> 1 THEN RAISE EXCEPTION 'g3: khôi phục qua hàm (không giới hạn) lỗi %', r; END IF;
  r := restore_translations(ARRAY['a0000000-0000-0000-0000-000000000005'::uuid], 0);
  IF (r->>'restored')::int <> 1 THEN RAISE EXCEPTION 'g3: khôi phục dòng chưa lưu bị chặn %', r; END IF;
END $$;

-- ── g4: hàm vẫn chỉ đụng dòng của chính mình (hàm chạy quyền chủ sở hữu) ──
SELECT set_config('test.uid', :'B', false);
DO $$ DECLARE r jsonb; BEGIN
  r := restore_translations(ARRAY['a0000000-0000-0000-0000-000000000002'::uuid], NULL);
  IF (r->>'restored')::int <> 0 THEN RAISE EXCEPTION 'g4: B khôi phục hộ dòng của A'; END IF;
  r := save_translation('saved', 'x', 'EN→VI', NULL, true);
  IF r->>'id' IS NULL OR EXISTS (SELECT 1 FROM translate_history WHERE id = (r->>'id')::uuid AND user_id <> auth.uid()) THEN
    RAISE EXCEPTION 'g4: B lưu vào dòng của người khác %', r; END IF;
  PERFORM 1;
END $$;
SELECT set_config('test.uid', '', false);
DO $$ BEGIN
  BEGIN PERFORM save_translation('x', 'x', 'EN→VI', NULL, false); RAISE EXCEPTION 'g4: chưa đăng nhập vẫn lưu được';
  EXCEPTION WHEN invalid_authorization_specification THEN NULL; END;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF (SELECT count(*) FROM translate_history WHERE user_id = '22222222-2222-2222-2222-222222222222') <> 1 THEN RAISE EXCEPTION 'g4: B có số dòng sai'; END IF;
  IF EXISTS (SELECT 1 FROM translate_history WHERE id = 'a0000000-0000-0000-0000-000000000002' AND deleted_at IS NULL) THEN RAISE EXCEPTION 'g4: dòng A bị khôi phục'; END IF;
END $$;

-- ── g5: service_role (cron/admin) không bị trigger chặn ──
SET ROLE service_role;
INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved)
  VALUES ('22222222-2222-2222-2222-222222222222', 'seed', 'x', 'EN→VI', true);
UPDATE translate_history SET deleted_at = NULL WHERE id = 'a0000000-0000-0000-0000-000000000002';
RESET ROLE;

\echo 'save_gate.sql: tất cả ca PASS'
