-- Wordly Pro mua trên WEBSITE, trả bằng chuyển khoản VietQR, xác nhận qua
-- webhook SePay (spec 2026-12-03-web-parity-design.md §2).
--
-- Bảng RIÊNG web_pro thay vì thêm source='web' vào entitlements: entitlements
-- một dòng/người do Apple ghi (apply_entitlement) — dùng chung thì Apple sync
-- ghi đè hạn web và ngược lại. is_pro() = Apple HOẶC web.
-- Chỉ service role ghi (webhook /api/billing/sepay sau khi kiểm Apikey).

BEGIN;

-- ── Hạn Pro mua trên web: một dòng mỗi người ────────────────────────────────
CREATE TABLE public.web_pro (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.web_pro ENABLE ROW LEVEL SECURITY;
CREATE POLICY web_pro_select_own ON public.web_pro
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ── Đơn mua: mã WDL… nằm trong nội dung chuyển khoản ────────────────────────
CREATE TABLE public.web_pro_orders (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan       text NOT NULL CHECK (plan IN ('month', 'year')),
  amount     integer NOT NULL CHECK (amount > 0),
  -- Bảng chữ không 0/1/I/O (đọc nhầm khi gõ tay) — như mã CLS của Classora
  ref_code   text NOT NULL UNIQUE CHECK (ref_code ~ '^WDL[2-9A-HJ-NP-Z]{8}$'),
  -- review: tiền về nhưng thiếu / sai tài khoản nhận → chủ dự án xử lý tay
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'review')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at    timestamptz,
  sepay_id   bigint UNIQUE
);
CREATE INDEX web_pro_orders_user_idx ON public.web_pro_orders (user_id, created_at DESC);
ALTER TABLE public.web_pro_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY web_pro_orders_select_own ON public.web_pro_orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ── Giao dịch SePay đã nhận (chỉ những giao dịch có mã WDL) ─────────────────
-- sepay_id UNIQUE: SePay gửi lại khi lỗi → mỗi giao dịch chỉ tính một lần.
-- Không lưu nội dung chuyển khoản / số tài khoản người chuyển (không cần).
CREATE TABLE public.sepay_transactions (
  sepay_id      bigint PRIMARY KEY,
  ref_code      text NOT NULL,
  amount        integer NOT NULL,
  account_ok    boolean NOT NULL,
  transacted_at timestamptz,
  order_id      uuid REFERENCES public.web_pro_orders(id) ON DELETE SET NULL,
  result        text,
  received_at   timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.sepay_transactions ENABLE ROW LEVEL SECURITY;
-- Không policy nào: chỉ service role.

-- ── Tạo đơn cho chính người gọi ─────────────────────────────────────────────
-- Đã có đơn pending < 30 phút cùng gói + cùng giá → trả lại đơn đó (bấm mua
-- nhiều lần không sinh nhiều mã). Giá do route quyết (env), không tin client.
CREATE FUNCTION public.create_web_pro_order(p_plan text, p_amount integer, p_ref text)
RETURNS public.web_pro_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE v_uid uuid := auth.uid(); v public.web_pro_orders;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  SELECT * INTO v FROM web_pro_orders
   WHERE user_id = v_uid AND plan = p_plan AND amount = p_amount AND status = 'pending'
     AND created_at > now() - interval '30 minutes'
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN RETURN v; END IF;
  INSERT INTO web_pro_orders (user_id, plan, amount, ref_code)
  VALUES (v_uid, p_plan, p_amount, p_ref) RETURNING * INTO v;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.create_web_pro_order(text, integer, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_web_pro_order(text, integer, text) TO authenticated, service_role;

-- ── Áp một giao dịch SePay (nguyên tử) ──────────────────────────────────────
-- → 'duplicate' | 'unknown_code' | 'already_paid' | 'review' | 'paid'.
-- Tiền ≥ giá đơn và đúng tài khoản nhận → cộng hạn từ max(now, hạn hiện tại).
-- Đơn quá 30 phút vẫn nhận (tiền đã về thì phải mở Pro). Bản JS của phép cộng
-- hạn: web/src/lib/billing/web-pro.js extendWebPro — sửa cả hai.
CREATE FUNCTION public.apply_sepay_transfer(
  p_sepay_id bigint, p_ref text, p_amount integer, p_account_ok boolean, p_transacted_at timestamptz)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE o public.web_pro_orders; v_result text; v_months integer;
BEGIN
  INSERT INTO sepay_transactions (sepay_id, ref_code, amount, account_ok, transacted_at)
  VALUES (p_sepay_id, p_ref, p_amount, p_account_ok, p_transacted_at)
  ON CONFLICT (sepay_id) DO NOTHING;
  IF NOT FOUND THEN RETURN 'duplicate'; END IF;

  SELECT * INTO o FROM web_pro_orders WHERE ref_code = p_ref FOR UPDATE;
  IF NOT FOUND THEN
    v_result := 'unknown_code';
  ELSIF o.status = 'paid' THEN
    v_result := 'already_paid';
  ELSIF NOT p_account_ok OR p_amount < o.amount THEN
    UPDATE web_pro_orders SET status = 'review' WHERE id = o.id;
    v_result := 'review';
  ELSE
    v_months := CASE o.plan WHEN 'year' THEN 12 ELSE 1 END;
    INSERT INTO web_pro (user_id, expires_at) VALUES (o.user_id, now() + make_interval(months => v_months))
    ON CONFLICT (user_id) DO UPDATE
      SET expires_at = GREATEST(web_pro.expires_at, now()) + make_interval(months => v_months), updated_at = now();
    UPDATE web_pro_orders SET status = 'paid', paid_at = now(), sepay_id = p_sepay_id WHERE id = o.id;
    v_result := 'paid';
  END IF;

  UPDATE sepay_transactions SET order_id = o.id, result = v_result WHERE sepay_id = p_sepay_id;
  RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.apply_sepay_transfer(bigint, text, integer, boolean, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_sepay_transfer(bigint, text, integer, boolean, timestamptz) TO service_role;

-- ── is_pro: Apple HOẶC web — bản JS: plan.js isPro + mergeWebPro (sửa cả hai) ─
CREATE OR REPLACE FUNCTION public.is_pro(p_user_id uuid, p_now timestamptz DEFAULT now())
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_catalog AS $$
  SELECT EXISTS (
    SELECT 1 FROM entitlements e
    WHERE e.user_id = p_user_id
      AND ((e.source = 'gift' AND e.expires_at IS NULL)
           OR e.expires_at > p_now
           OR (e.in_grace AND e.grace_expires_at > p_now))
  ) OR EXISTS (
    SELECT 1 FROM web_pro w WHERE w.user_id = p_user_id AND w.expires_at > p_now
  );
$$;
REVOKE ALL ON FUNCTION public.is_pro(uuid, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_pro(uuid, timestamptz) TO service_role;

COMMIT;
