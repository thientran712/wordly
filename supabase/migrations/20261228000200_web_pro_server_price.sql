-- NFR A1 (rà soát 28/12/2026): giá đơn Pro web phải do SERVER quyết, không
-- nhận từ người gọi RPC. Giá nằm trong bảng web_pro_prices (chỉ service role
-- sửa), create_web_pro_order tự tra.
--
-- Bản 3 tham số giữ lại (bỏ qua p_amount) để bản web đang chạy không vỡ
-- trong lúc chờ deploy; xoá ở migration sau khi bản mới đã lên production.
-- Giá hiển thị trên trang /pro (web-pro.js webProConfig) phải khớp bảng này.

BEGIN;

CREATE TABLE public.web_pro_prices (
  plan       text PRIMARY KEY CHECK (plan IN ('month', 'year')),
  amount     integer NOT NULL CHECK (amount > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.web_pro_prices (plan, amount) VALUES ('month', 29000), ('year', 249000);
ALTER TABLE public.web_pro_prices ENABLE ROW LEVEL SECURITY;
-- Ai cũng đọc được giá (không bí mật); chỉ service role ghi.
CREATE POLICY web_pro_prices_read ON public.web_pro_prices FOR SELECT USING (true);
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.web_pro_prices FROM public, anon, authenticated;

CREATE FUNCTION public.create_web_pro_order(p_plan text, p_ref text)
RETURNS public.web_pro_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE v_uid uuid := auth.uid(); v_amount integer; v public.web_pro_orders;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  SELECT amount INTO v_amount FROM web_pro_prices WHERE plan = p_plan;
  IF v_amount IS NULL THEN RAISE EXCEPTION 'unknown plan' USING ERRCODE = '22023'; END IF;
  SELECT * INTO v FROM web_pro_orders
   WHERE user_id = v_uid AND plan = p_plan AND amount = v_amount AND status = 'pending'
     AND created_at > now() - interval '30 minutes'
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN RETURN v; END IF;
  INSERT INTO web_pro_orders (user_id, plan, amount, ref_code)
  VALUES (v_uid, p_plan, v_amount, p_ref) RETURNING * INTO v;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.create_web_pro_order(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_web_pro_order(text, text) TO authenticated, service_role;

-- Bản cũ: p_amount bị bỏ qua. TẠM — xoá khi web mới đã deploy.
CREATE OR REPLACE FUNCTION public.create_web_pro_order(p_plan text, p_amount integer, p_ref text)
RETURNS public.web_pro_orders LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
  SELECT public.create_web_pro_order(p_plan, p_ref);
$$;
REVOKE ALL ON FUNCTION public.create_web_pro_order(text, integer, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_web_pro_order(text, integer, text) TO authenticated, service_role;

-- Đơn pending đã tạo với giá thấp hơn bảng giá → 'review' (chủ dự án xem tay),
-- để chuyển khoản giá rẻ không mở Pro. Prod 28/12: chưa có đơn nào như vậy.
UPDATE public.web_pro_orders o SET status = 'review'
  FROM public.web_pro_prices p
 WHERE o.status = 'pending' AND p.plan = o.plan AND o.amount < p.amount;

COMMIT;
