-- Kiểm migration 20261203000100_web_pro trên Postgres TẠM (không phải Supabase).
-- Chạy: web/tests/sql/run-web-pro.sh  — stub auth.users, auth.uid(), vai trò,
-- bảng entitlements tối thiểu, rồi áp migration và kiểm từng ca. Lỗi → dừng.
\set ON_ERROR_STOP on
SET client_min_messages = warning;

-- ── ca 1: tạo đơn (người dùng A) ──
SELECT set_config('test.uid', '11111111-1111-1111-1111-111111111111', false);
SELECT ref_code AS ref1 FROM create_web_pro_order('month', 29000, 'WDL7KQ3MZ9P') \gset
-- tạo lại cùng gói trong 30 phút → trả đơn cũ, không tạo mới
SELECT ref_code AS ref1b FROM create_web_pro_order('month', 29000, 'WDLAAAAAAAA') \gset
DO $$ BEGIN
  IF (SELECT count(*) FROM web_pro_orders) <> 1 THEN RAISE EXCEPTION 'ca1: tạo trùng đơn pending'; END IF;
END $$;
SELECT CASE WHEN :'ref1b' = 'WDL7KQ3MZ9P' THEN 'ok' ELSE 'FAIL ca1 ref' END AS ca1;

-- ── ca 2: chuyển đủ → paid, hạn +1 tháng ──
DO $$ DECLARE r text; BEGIN
  r := apply_sepay_transfer(1001, 'WDL7KQ3MZ9P', 29000, true, now());
  IF r <> 'paid' THEN RAISE EXCEPTION 'ca2: %', r; END IF;
  IF NOT is_pro('11111111-1111-1111-1111-111111111111') THEN RAISE EXCEPTION 'ca2: chưa Pro'; END IF;
  IF (SELECT expires_at FROM web_pro) NOT BETWEEN now() + interval '1 month' - interval '1 minute' AND now() + interval '1 month' + interval '1 minute'
    THEN RAISE EXCEPTION 'ca2: hạn sai'; END IF;
END $$;

-- ── ca 3: SePay gửi lại cùng id → duplicate, không cộng thêm ──
DO $$ DECLARE r text; e timestamptz := (SELECT expires_at FROM web_pro); BEGIN
  r := apply_sepay_transfer(1001, 'WDL7KQ3MZ9P', 29000, true, now());
  IF r <> 'duplicate' THEN RAISE EXCEPTION 'ca3: %', r; END IF;
  IF (SELECT expires_at FROM web_pro) <> e THEN RAISE EXCEPTION 'ca3: bị cộng hai lần'; END IF;
END $$;

-- ── ca 4: giao dịch khác cho đơn đã trả → already_paid ──
SELECT CASE WHEN apply_sepay_transfer(1002, 'WDL7KQ3MZ9P', 29000, true, now()) = 'already_paid' THEN 'ok' ELSE 'FAIL ca4' END AS ca4;

-- ── ca 5: mua tiếp gói năm khi còn hạn → nối thêm 12 tháng ──
SELECT ref_code AS ref2 FROM create_web_pro_order('year', 249000, 'WDLBBBBBBBB') \gset
DO $$ DECLARE r text; BEGIN
  r := apply_sepay_transfer(1003, 'WDLBBBBBBBB', 249000, true, now());
  IF r <> 'paid' THEN RAISE EXCEPTION 'ca5: %', r; END IF;
  IF (SELECT expires_at FROM web_pro) < now() + interval '13 months' - interval '1 day'
    THEN RAISE EXCEPTION 'ca5: không nối hạn'; END IF;
END $$;

-- ── ca 6: chuyển thiếu → review, không mở Pro (người dùng B) ──
SELECT set_config('test.uid', '22222222-2222-2222-2222-222222222222', false);
SELECT ref_code AS ref3 FROM create_web_pro_order('month', 29000, 'WDLCCCCCCCC') \gset
DO $$ DECLARE r text; BEGIN
  r := apply_sepay_transfer(1004, 'WDLCCCCCCCC', 20000, true, now());
  IF r <> 'review' THEN RAISE EXCEPTION 'ca6: %', r; END IF;
  IF is_pro('22222222-2222-2222-2222-222222222222') THEN RAISE EXCEPTION 'ca6: thiếu tiền mà mở Pro'; END IF;
  IF (SELECT status FROM web_pro_orders WHERE ref_code = 'WDLCCCCCCCC') <> 'review' THEN RAISE EXCEPTION 'ca6: status'; END IF;
END $$;

-- ── ca 7: đơn review nhận đủ tiền sau → paid ──
SELECT CASE WHEN apply_sepay_transfer(1005, 'WDLCCCCCCCC', 29000, true, now()) = 'paid' THEN 'ok' ELSE 'FAIL ca7' END AS ca7;

-- ── ca 8: sai tài khoản nhận → review; mã lạ → unknown_code ──
SELECT ref_code AS ref4 FROM create_web_pro_order('year', 249000, 'WDLDDDDDDDD') \gset
SELECT CASE WHEN apply_sepay_transfer(1006, 'WDLDDDDDDDD', 249000, false, now()) = 'review' THEN 'ok' ELSE 'FAIL ca8a' END AS ca8a;
SELECT CASE WHEN apply_sepay_transfer(1007, 'WDLZZZZZZZZ', 249000, true, now()) = 'unknown_code' THEN 'ok' ELSE 'FAIL ca8b' END AS ca8b;

-- ── ca 9: hết hạn web → không Pro; Apple vẫn tính như cũ ──
UPDATE web_pro SET expires_at = now() - interval '1 second';
DO $$ BEGIN
  IF is_pro('11111111-1111-1111-1111-111111111111') THEN RAISE EXCEPTION 'ca9: hết hạn vẫn Pro'; END IF;
  INSERT INTO entitlements(user_id, source, expires_at) VALUES ('11111111-1111-1111-1111-111111111111', 'app_store', now() + interval '1 day');
  IF NOT is_pro('11111111-1111-1111-1111-111111111111') THEN RAISE EXCEPTION 'ca9: Apple hỏng'; END IF;
END $$;

-- ── ca 10: RLS — người dùng chỉ thấy đơn của mình, không ghi được ──
SET ROLE authenticated;
SELECT set_config('test.uid', '22222222-2222-2222-2222-222222222222', false);
DO $$ BEGIN
  IF (SELECT count(*) FROM web_pro_orders) <> 2 THEN RAISE EXCEPTION 'ca10: thấy đơn người khác (%).', (SELECT count(*) FROM web_pro_orders); END IF;
  BEGIN
    INSERT INTO web_pro(user_id, expires_at) VALUES ('22222222-2222-2222-2222-222222222222', now() + interval '10 years');
    RAISE EXCEPTION 'ca10: tự cấp Pro được';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM apply_sepay_transfer(9999, 'WDLCCCCCCCC', 1, true, now());
    RAISE EXCEPTION 'ca10: gọi được apply_sepay_transfer';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF (SELECT count(*) FROM sepay_transactions) <> 0 THEN RAISE EXCEPTION 'ca10: đọc được sepay_transactions'; END IF;
  IF (SELECT count(*) FROM web_pro) <> 1 THEN RAISE EXCEPTION 'ca10: web_pro thấy sai số dòng'; END IF;
END $$;
RESET ROLE;
SELECT 'ALL OK' AS result;
