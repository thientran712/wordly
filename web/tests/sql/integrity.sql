-- Kiểm migration NFR C8/C9 (20261228010000…010500) trên Postgres TẠM.
-- Chạy: web/tests/sql/run-integrity.sh (RED_ONLY=1 → chạy trên hàm/quyền CŨ, phải lỗi).
\set ON_ERROR_STOP on
SET client_min_messages = warning;
\set A '11111111-1111-1111-1111-111111111111'
\set B '22222222-2222-2222-2222-222222222222'
\set C '33333333-3333-3333-3333-333333333333'

-- ── i1: Pro tặng vĩnh viễn không bị gói Apple có hạn ghi đè ──
INSERT INTO entitlements (user_id, source, expires_at) VALUES (:'A', 'gift', NULL);
DO $$ DECLARE r text; e entitlements; BEGIN
  r := apply_entitlement('11111111-1111-1111-1111-111111111111', 'app_store', 'wordly.pro.monthly', 'otid-a',
         now() + interval '1 day', false, NULL, true, 'Production', now());
  SELECT * INTO e FROM entitlements WHERE user_id = '11111111-1111-1111-1111-111111111111';
  IF e.source <> 'gift' OR e.expires_at IS NOT NULL THEN RAISE EXCEPTION 'i1: gift bị hạ cấp thành % %', e.source, e.expires_at; END IF;
  IF r <> 'gift_kept' OR e.original_transaction_id <> 'otid-a' THEN RAISE EXCEPTION 'i1: kết quả % otid %', r, e.original_transaction_id; END IF;
END $$;

-- ── i2: gift có hạn NGẮN hơn Apple → Apple thắng (applied) ──
INSERT INTO entitlements (user_id, source, expires_at) VALUES (:'B', 'gift', now() + interval '1 hour');
DO $$ DECLARE r text; BEGIN
  r := apply_entitlement('22222222-2222-2222-2222-222222222222', 'app_store', 'wordly.pro.yearly', 'otid-b',
       now() + interval '30 days', false, NULL, true, 'Production', now());
  IF r <> 'applied' OR (SELECT source FROM entitlements WHERE user_id = '22222222-2222-2222-2222-222222222222') <> 'app_store'
  THEN RAISE EXCEPTION 'i2: Apple dài hơn gift có hạn phải thắng (%)', r; END IF;
END $$;

-- ── i3: mỗi lần gọi apply_* có đúng 1 sự kiện; thay đổi bằng SQL tay → 'manual' ──
DO $$ BEGIN
  IF (SELECT count(*) FROM billing_events WHERE action = 'apply_entitlement') <> 2 THEN
    RAISE EXCEPTION 'i3: thiếu/trùng sự kiện apply_entitlement (%)', (SELECT count(*) FROM billing_events WHERE action = 'apply_entitlement'); END IF;
  IF EXISTS (SELECT 1 FROM billing_events WHERE source = 'manual' AND action LIKE 'entitlements.%' AND detail->'new'->>'original_transaction_id' IN ('otid-a','otid-b')) THEN
    RAISE EXCEPTION 'i3: apply_entitlement bị ghi trùng bởi trigger'; END IF;
  -- 2 dòng gift INSERT tay ở trên
  IF (SELECT count(*) FROM billing_events WHERE source = 'manual' AND action = 'entitlements.insert') <> 2 THEN
    RAISE EXCEPTION 'i3: SQL tay không để lại dấu vết'; END IF;
END $$;

-- ── i4: chỉ ghi thêm — postgres cũng không UPDATE/DELETE/TRUNCATE được ──
DO $$ BEGIN
  BEGIN UPDATE billing_events SET result = 'x'; RAISE EXCEPTION 'i4: UPDATE được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN DELETE FROM billing_events; RAISE EXCEPTION 'i4: DELETE được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN TRUNCATE billing_events; RAISE EXCEPTION 'i4: TRUNCATE được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN UPDATE billing_events SET user_id = NULL, result = 'x'; RAISE EXCEPTION 'i4: lách bằng cách kèm user_id NULL';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SET ROLE service_role;
DO $$ BEGIN
  BEGIN UPDATE billing_events SET result = 'x'; RAISE EXCEPTION 'i4: service_role UPDATE được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM count(*) FROM billing_events;  -- service_role đọc được
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('test.uid', :'A', false);
DO $$ BEGIN
  BEGIN PERFORM 1 FROM billing_events; RAISE EXCEPTION 'i4: người dùng đọc được billing_events';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM 1 FROM admin_actions; RAISE EXCEPTION 'i4: người dùng đọc được admin_actions';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- ── i5: xoá tài khoản → giữ đơn + nhật ký ẩn danh; tiền về sau đó → review ──
SELECT set_config('test.uid', :'C', false);
SELECT ref_code FROM create_web_pro_order('month', 'WDLCCCCCCCC') \gset
SELECT admin_grant_gift(:'C', now() + interval '7 days', 'sql-test', 'thử');
DELETE FROM auth.users WHERE id = :'C';
DO $$ BEGIN
  IF (SELECT user_id FROM web_pro_orders WHERE ref_code = 'WDLCCCCCCCC') IS NOT NULL
     OR NOT EXISTS (SELECT 1 FROM web_pro_orders WHERE ref_code = 'WDLCCCCCCCC') THEN RAISE EXCEPTION 'i5: mất đơn / chưa ẩn danh'; END IF;
  IF EXISTS (SELECT 1 FROM billing_events WHERE user_id = '33333333-3333-3333-3333-333333333333')
     OR NOT EXISTS (SELECT 1 FROM billing_events WHERE action = 'admin_grant_gift' AND user_id IS NULL) THEN RAISE EXCEPTION 'i5: nhật ký mất / chưa ẩn danh'; END IF;
  IF NOT EXISTS (SELECT 1 FROM billing_events WHERE action = 'entitlements.delete' AND user_id IS NULL) THEN RAISE EXCEPTION 'i5: không ghi việc mất quyền khi xoá tài khoản'; END IF;
  IF NOT EXISTS (SELECT 1 FROM admin_actions WHERE action = 'grant_gift' AND target_user_id IS NULL AND actor = 'sql-test') THEN RAISE EXCEPTION 'i5: admin_actions'; END IF;
  IF apply_sepay_transfer(3001, 'WDLCCCCCCCC', 29000, true, now()) <> 'review' THEN RAISE EXCEPTION 'i5: đơn mồ côi phải review'; END IF;
  PERFORM 1;
  IF (SELECT result FROM billing_events WHERE action = 'apply_sepay_transfer' ORDER BY id DESC LIMIT 1) <> 'review' THEN RAISE EXCEPTION 'i5: thiếu sự kiện sepay'; END IF;
END $$;

-- ── i6: chuyển khoản bình thường vẫn như cũ + ghi sự kiện có user_id ──
SELECT set_config('test.uid', :'B', false);
SELECT (create_web_pro_order('year', 'WDLBBBBBBBB')).ref_code AS ref_b;
DO $$ BEGIN
  IF apply_sepay_transfer(3002, 'WDLBBBBBBBB', 249000, true, now()) <> 'paid' THEN RAISE EXCEPTION 'i6: không paid'; END IF;
  IF apply_sepay_transfer(3002, 'WDLBBBBBBBB', 249000, true, now()) <> 'duplicate' THEN RAISE EXCEPTION 'i6: không duplicate'; END IF;
  IF (SELECT count(*) FROM billing_events WHERE action = 'apply_sepay_transfer' AND user_id = '22222222-2222-2222-2222-222222222222' AND result = 'paid') <> 1
    THEN RAISE EXCEPTION 'i6: sự kiện paid'; END IF;
  IF EXISTS (SELECT 1 FROM billing_events WHERE source = 'manual' AND action LIKE 'web_pro.%') THEN RAISE EXCEPTION 'i6: trigger web_pro ghi trùng'; END IF;
END $$;

-- ── i7: profiles — quyền theo cột + accept_terms ──
SET ROLE authenticated;
SELECT set_config('test.uid', :'A', false);
DO $$ DECLARE v int; t timestamptz; BEGIN
  BEGIN UPDATE profiles SET terms_accepted_at = '2020-01-01' WHERE id = auth.uid(); RAISE EXCEPTION 'i7: tự đặt terms_accepted_at được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN UPDATE profiles SET current_streak = 999 WHERE id = auth.uid(); RAISE EXCEPTION 'i7: tự sửa streak được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  UPDATE profiles SET name = 'A', skill_level = 'B1', learning_goal = 'daily', timezone = 'Asia/Ho_Chi_Minh' WHERE id = auth.uid();
  SELECT * INTO v, t FROM accept_terms(2);
  IF v <> 2 OR t < now() - interval '1 minute' THEN RAISE EXCEPTION 'i7: accept_terms % %', v, t; END IF;
END $$;
RESET ROLE;

-- ── i8: save_translation / restore_translations theo giới hạn ──
INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved)
  SELECT :'A', 'w' || g, 'x', 'EN→VI', true FROM generate_series(1, 2) g;
SET ROLE authenticated;
SELECT set_config('test.uid', :'A', false);
DO $$ DECLARE r jsonb; BEGIN
  r := save_translation('w3', 'x', 'EN→VI', 3, false);
  IF (r->>'limited')::boolean THEN RAISE EXCEPTION 'i8: còn chỗ mà bị chặn'; END IF;
  r := save_translation('w4', 'x', 'EN→VI', 3, false);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'i8: vượt giới hạn'; END IF;
  r := save_translation('w1', 'x', 'EN→VI', 3, true);
  IF (r->>'limited')::boolean OR r->>'id' IS NULL THEN RAISE EXCEPTION 'i8: bấm lại từ đã lưu bị chặn'; END IF;
  r := save_translation('w4', 'x', 'EN→VI', NULL, false);
  IF (r->>'limited')::boolean THEN RAISE EXCEPTION 'i8: không giới hạn mà bị chặn'; END IF;
END $$;
RESET ROLE;

-- ── i9: index biểu thức được dùng cho is_known_word ──
SET enable_seqscan = off;
DO $$ DECLARE plan text; BEGIN
  EXECUTE 'EXPLAIN SELECT 1 FROM translate_history th WHERE th.user_id = ''11111111-1111-1111-1111-111111111111'' AND th.is_saved AND th.deleted_at IS NULL AND lower(btrim(th.source_text)) = ''w1''' INTO plan;
  IF plan NOT LIKE '%translate_history_known_word_idx%' THEN RAISE EXCEPTION 'i9: không dùng index: %', plan; END IF;
END $$;
RESET enable_seqscan;

SELECT 'INTEGRITY OK' AS result;
