-- Kiểm migration 20261228000200_web_pro_server_price (NFR A1, 28/12/2026):
-- người dùng KHÔNG được tự đặt giá đơn Pro web. Chạy: web/tests/sql/run-web-pro.sh
\set ON_ERROR_STOP on
SET client_min_messages = warning;
TRUNCATE web_pro, web_pro_orders, sepay_transactions, entitlements;
SET ROLE authenticated;
SELECT set_config('test.uid', '11111111-1111-1111-1111-111111111111', false);

-- ── p1: hàm 2 tham số — giá lấy từ bảng web_pro_prices ──
DO $$ DECLARE o web_pro_orders; BEGIN
  o := create_web_pro_order('month', 'WDLEEEEEEEE');
  IF o.amount <> 29000 THEN RAISE EXCEPTION 'p1: giá tháng sai %', o.amount; END IF;
  o := create_web_pro_order('year', 'WDLFFFFFFFF');
  IF o.amount <> 249000 THEN RAISE EXCEPTION 'p1: giá năm sai %', o.amount; END IF;
END $$;

-- ── p2: bản cũ 3 tham số (app đang chạy) — p_amount bị BỎ QUA ──
SELECT set_config('test.uid', '22222222-2222-2222-2222-222222222222', false);
DO $$ DECLARE o web_pro_orders; BEGIN
  o := create_web_pro_order('year', 1000, 'WDLGGGGGGGG');
  IF o.amount <> 249000 THEN RAISE EXCEPTION 'p2: tự đặt giá được (%)', o.amount; END IF;
END $$;

-- ── p3: gói lạ → lỗi, không tạo đơn ──
DO $$ BEGIN
  BEGIN
    PERFORM create_web_pro_order('lifetime', 'WDLHHHHHHHH');
    RAISE EXCEPTION 'p3: tạo được gói lạ';
  EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
END $$;

-- ── p4: người dùng không sửa được bảng giá ──
DO $$ BEGIN
  BEGIN
    UPDATE web_pro_prices SET amount = 1;
    RAISE EXCEPTION 'p4: sửa được bảng giá';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- ── p5: chuyển 1.000đ cho đơn bản cũ → review, không Pro ──
SELECT CASE WHEN apply_sepay_transfer(2001, 'WDLGGGGGGGG', 1000, true, now()) = 'review' THEN 'ok' ELSE 'FAIL p5' END AS p5;
DO $$ BEGIN
  IF is_pro('22222222-2222-2222-2222-222222222222') THEN RAISE EXCEPTION 'p5: 1.000đ mà có Pro'; END IF;
END $$;
SELECT 'PRICE OK' AS result;
