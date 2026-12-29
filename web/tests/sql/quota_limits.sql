-- Hạn mức do DB quyết định (20261229030000_quota_limits_server) trên Postgres TẠM.
-- Chạy: web/tests/sql/run-quota-limits.sh (RED_ONLY=1 → chưa áp migration, phải lỗi).
-- Hợp đồng: hàm hạn mức tự tính giới hạn hiệu lực cho auth.uid() từ bảng cấu
-- hình + is_pro(); p_limit của người gọi chỉ được SIẾT thêm (least), không nới.
\set ON_ERROR_STOP on
SET client_min_messages = warning;
\set F '11111111-1111-1111-1111-111111111111'
\set P '22222222-2222-2222-2222-222222222222'
\set W '33333333-3333-3333-3333-333333333333'
\set G '44444444-4444-4444-4444-444444444444'
\set E '55555555-5555-5555-5555-555555555555'
\set S '66666666-6666-6666-6666-666666666666'

-- F: miễn phí. P: gift vĩnh viễn. W: Pro web còn hạn. G: Apple hết hạn nhưng
-- đang ân hạn. E: Apple hết hạn, hết ân hạn. S: Apple Sandbox còn hạn.
INSERT INTO auth.users (id) VALUES (:'F'), (:'P'), (:'W'), (:'G'), (:'E'), (:'S');
INSERT INTO entitlements (user_id, source, expires_at) VALUES (:'P', 'gift', NULL);
INSERT INTO web_pro (user_id, expires_at) VALUES (:'W', now() + interval '10 days');
INSERT INTO entitlements (user_id, source, product_id, expires_at, in_grace, grace_expires_at, environment)
VALUES (:'G', 'app_store', 'wordly.pro.monthly', now() - interval '1 day', true, now() + interval '5 days', 'Production'),
       (:'E', 'app_store', 'wordly.pro.monthly', now() - interval '1 day', true, now() - interval '1 hour', 'Production'),
       (:'S', 'app_store', 'wordly.pro.monthly', now() + interval '1 day', false, NULL, 'Sandbox');
-- Mỗi người đã có 30 từ đã lưu + 1 từ đã lưu bị xoá mềm
INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved)
SELECT u, 'seed-' || i, 'x', 'EN→VI', true FROM unnest(ARRAY[:'F', :'P', :'W', :'G', :'E', :'S']::uuid[]) u, generate_series(1, 30) i;
INSERT INTO translate_history (user_id, source_text, translated_text, direction, is_saved, deleted_at)
SELECT u, 'gone', 'x', 'EN→VI', true, now() FROM unnest(ARRAY[:'F', :'P', :'W', :'G', :'E', :'S']::uuid[]) u;

-- ── q0: bảng cấu hình có giá trị mặc định khớp FREE_LIMITS (plan.js) ──
DO $$ BEGIN
  IF (SELECT jsonb_object_agg(kind, free_limit) FROM quota_limits)
     <> '{"saved_words":30,"advanced_translate":5,"dictionary":5,"image":1,"voice":1}'::jsonb THEN
    RAISE EXCEPTION 'q0: quota_limits lệch FREE_LIMITS: %', (SELECT jsonb_object_agg(kind, free_limit) FROM quota_limits); END IF;
  IF NOT (SELECT enforced FROM quota_settings) THEN RAISE EXCEPTION 'q0: mặc định phải đang chặn (như BILLING_ENFORCE=1)'; END IF;
END $$;

SET ROLE authenticated;

-- ── q1: người miễn phí truyền p_limit lớn / NULL không vượt hạn mức lượt AI ──
SELECT set_config('test.uid', :'F', false);
DO $$ DECLARE r jsonb; BEGIN
  r := consume_quota('image', 999999);
  IF NOT (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q1: lượt ảnh đầu phải được'; END IF;
  r := consume_quota('image', NULL);
  IF (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q1: ảnh lượt 2 với p_limit NULL vượt hạn mức 1/ngày'; END IF;
  r := reserve_quota('image', 999999);
  IF (r->>'allowed')::boolean OR r->>'charge_id' IS NOT NULL THEN RAISE EXCEPTION 'q1: reserve_quota p_limit 999999 vượt hạn mức ảnh'; END IF;
  FOR i IN 1..5 LOOP
    r := reserve_quota('advanced_translate', NULL, NULL, gen_random_uuid());
    IF NOT (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q1: câu lượt % phải được', i; END IF;
    IF (r->>'remaining')::int <> 5 - i THEN RAISE EXCEPTION 'q1: remaining % (lượt %)', r->>'remaining', i; END IF;
  END LOOP;
  r := reserve_quota('advanced_translate', NULL, NULL, gen_random_uuid());
  IF (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q1: câu lượt 6 với p_limit NULL vượt hạn mức 5/ngày'; END IF;
END $$;

-- ── q2: từ điển — p_limit NULL không đăng ký thêm "từ đã biết" sau khi hết lượt ──
DO $$ DECLARE r jsonb; BEGIN
  FOR i IN 1..5 LOOP
    r := consume_quota('dictionary', NULL, 'qword' || i);
    IF NOT (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q2: từ % phải được', i; END IF;
  END LOOP;
  r := consume_quota('dictionary', 999999, 'qword6');
  IF (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q2: từ mới thứ 6 vượt hạn mức'; END IF;
  IF EXISTS (SELECT 1 FROM dictionary_lookups WHERE word_key = 'qword6') THEN RAISE EXCEPTION 'q2: từ bị chặn vẫn thành từ đã biết'; END IF;
  -- Từ đã biết vẫn miễn phí
  r := consume_quota('dictionary', NULL, 'qword1');
  IF NOT (r->>'allowed')::boolean OR (r->>'charged')::boolean THEN RAISE EXCEPTION 'q2: từ đã biết phải miễn phí'; END IF;
END $$;

-- ── q3: p_limit nhỏ hơn hạn mức DB vẫn được tôn trọng (chỉ siết, không nới) ──
DO $$ DECLARE r jsonb; BEGIN
  r := consume_quota('voice', 0);
  IF (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q3: p_limit 0 phải chặn'; END IF;
  r := consume_quota('voice', 5);
  IF NOT (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q3: lượt giọng nói đầu phải được'; END IF;
  r := consume_quota('voice', 5);
  IF (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q3: p_limit 5 không được nới hạn mức giọng nói 1'; END IF;
END $$;

-- ── q4: lưu từ — miễn phí đã đủ 30 từ, p_limit NULL / 999999 vẫn bị chặn ──
DO $$ DECLARE r jsonb; v_gone uuid; BEGIN
  r := save_translation('extra-1', 'x', 'EN→VI', NULL, false);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'q4: save p_limit NULL vượt 30 từ'; END IF;
  r := save_translation('extra-2', 'x', 'EN→VI', 999999, true);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'q4: save p_limit 999999 vượt 30 từ'; END IF;
  -- Bấm lại từ đã lưu khi đủ 30: trả dòng cũ, không paywall (như cũ)
  r := save_translation('seed-3', 'x', 'EN→VI', NULL, true);
  IF (r->>'limited')::boolean OR r->>'id' IS NULL THEN RAISE EXCEPTION 'q4: bấm lại từ đã lưu bị chặn nhầm'; END IF;
  SELECT id INTO v_gone FROM translate_history WHERE source_text = 'gone';
  r := restore_translations(ARRAY[v_gone], NULL);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'q4: restore p_limit NULL vượt 30 từ'; END IF;
  IF (SELECT count(*) FROM translate_history WHERE is_saved AND deleted_at IS NULL) <> 30 THEN
    RAISE EXCEPTION 'q4: số từ đã lưu đổi'; END IF;
END $$;

-- ── q5: Pro (gift / web / ân hạn / Sandbox) không bị chặn nhầm ──
DO $$ DECLARE r jsonb; u uuid; BEGIN
  FOREACH u IN ARRAY ARRAY['22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333',
                           '44444444-4444-4444-4444-444444444444', '66666666-6666-6666-6666-666666666666']::uuid[] LOOP
    PERFORM set_config('test.uid', u::text, false);
    r := save_translation('pro-extra', 'x', 'EN→VI', NULL, false);
    IF (r->>'limited')::boolean THEN RAISE EXCEPTION 'q5: Pro % bị chặn lưu từ', u; END IF;
    r := restore_translations(ARRAY(SELECT id FROM translate_history WHERE source_text = 'gone'), NULL);
    IF (r->>'limited')::boolean OR (r->>'restored')::int <> 1 THEN RAISE EXCEPTION 'q5: Pro % bị chặn khôi phục', u; END IF;
    r := consume_quota('image', NULL);
    r := consume_quota('image', NULL);
    IF NOT (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q5: Pro % bị chặn ảnh lượt 2', u; END IF;
    -- Route vẫn truyền hạn mức của mình → tôn trọng (chỉ siết)
    r := save_translation('pro-extra-2', 'x', 'EN→VI', 30, false);
    IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'q5: p_limit 30 của server phải được tôn trọng'; END IF;
  END LOOP;
END $$;

-- ── q6: hết Pro (hết cả ân hạn) → như miễn phí ──
SELECT set_config('test.uid', :'E', false);
DO $$ DECLARE r jsonb; BEGIN
  r := save_translation('expired-extra', 'x', 'EN→VI', NULL, false);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'q6: hết Pro vẫn lưu vượt 30 từ'; END IF;
END $$;

-- ── q7: người dùng không sửa được cấu hình, không gọi thẳng hàm tính hạn mức ──
DO $$ BEGIN
  BEGIN UPDATE quota_limits SET free_limit = 999999; RAISE EXCEPTION 'q7: sửa được quota_limits';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN UPDATE quota_settings SET enforced = false; RAISE EXCEPTION 'q7: sửa được quota_settings';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN INSERT INTO quota_limits (kind, free_limit) VALUES ('x', 1); RAISE EXCEPTION 'q7: chèn được quota_limits';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM effective_quota_limit('image'); RAISE EXCEPTION 'q7: gọi thẳng được effective_quota_limit';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  -- Đọc được (không bí mật)
  IF (SELECT count(*) FROM quota_limits) <> 5 THEN RAISE EXCEPTION 'q7: không đọc được quota_limits'; END IF;
END $$;

RESET ROLE;

-- ── q8: chủ dự án tắt chặn trong DB → trả về luật cũ (theo p_limit của server) ──
UPDATE quota_settings SET enforced = false;
SET ROLE authenticated;
SELECT set_config('test.uid', :'F', false);
DO $$ DECLARE r jsonb; BEGIN
  r := save_translation('off-extra', 'x', 'EN→VI', NULL, false);
  IF (r->>'limited')::boolean THEN RAISE EXCEPTION 'q8: tắt chặn mà vẫn chặn lưu'; END IF;
  r := save_translation('off-extra-2', 'x', 'EN→VI', 30, false);
  IF NOT (r->>'limited')::boolean THEN RAISE EXCEPTION 'q8: tắt chặn DB vẫn phải tôn trọng p_limit server'; END IF;
END $$;
RESET ROLE;
UPDATE quota_settings SET enforced = true;

-- ── q9: đổi hạn mức trong bảng → hiệu lực ngay ──
UPDATE quota_limits SET free_limit = 2 WHERE kind = 'image';
SET ROLE authenticated;
SELECT set_config('test.uid', :'F', false);
DO $$ DECLARE r jsonb; BEGIN
  r := consume_quota('image', NULL);
  IF NOT (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q9: nâng hạn mức ảnh lên 2 không có hiệu lực'; END IF;
  r := consume_quota('image', NULL);
  IF (r->>'allowed')::boolean THEN RAISE EXCEPTION 'q9: vượt hạn mức ảnh 2'; END IF;
END $$;
RESET ROLE;

SELECT 'quota_limits: tất cả ca OK' AS result;
