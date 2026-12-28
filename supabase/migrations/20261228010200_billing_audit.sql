-- NFR C8 + C9 (rà soát 28/12/2026): nhật ký thanh toán chỉ ghi thêm, giữ
-- chứng từ khi xoá tài khoản, không hạ cấp quyền Pro tặng.
--
-- 1. billing_events: mọi lần gọi apply_entitlement (Apple: sync + thông báo),
--    apply_sepay_transfer (chuyển khoản web), admin_grant_gift; cộng mọi thay
--    đổi entitlements / web_pro làm NGOÀI các hàm đó (vd SQL tay tặng Pro).
--    Không ai UPDATE/DELETE/TRUNCATE được (kể cả service role); ngoại lệ duy
--    nhất: FK ẩn danh user_id → NULL khi xoá tài khoản.
-- 2. admin_actions: thao tác quản trị có ghi người làm (hiện chỉ tặng Pro qua
--    admin_grant_gift — trước đây là SQL tay không dấu vết).
-- 3. web_pro_orders.user_id: ON DELETE CASCADE → SET NULL (cột nullable): xoá
--    tài khoản vẫn giữ đơn hàng ẩn danh cho kế toán/khiếu nại. RLS
--    auth.uid() = user_id với NULL → không ai đọc được. sepay_transactions đã
--    SET NULL theo đơn từ trước.
-- 4. apply_entitlement: người có Pro TẶNG (gift) còn hiệu lực xa hơn hạn Apple
--    → giữ gift (trước đây Apple ghi đè gift vĩnh viễn bằng hạn ngắn), vẫn
--    ghi mã giao dịch Apple để chặn gắn gói sang tài khoản khác.
-- 5. apply_sepay_transfer: đơn của tài khoản đã xoá (user_id NULL) → 'review'
--    thay vì lỗi NOT NULL (SePay gửi lại mãi).
--
-- Chữ ký + kết quả trả về của apply_* giữ nguyên (thêm kết quả 'gift_kept'
-- cho apply_entitlement — code JS chỉ xử lý riêng 'other_account').
-- Chỉ THÊM/đổi hàm cùng chữ ký → chạy được trước hoặc sau khi deploy.

BEGIN;

-- ── Bảo vệ nhật ký chỉ ghi thêm ─────────────────────────────────────────────
-- TG_ARGV[0] = tên cột người dùng: chỉ cho UPDATE đúng một kiểu — cột đó
-- thành NULL, mọi cột khác giữ nguyên (FK ON DELETE SET NULL khi xoá tài khoản).
CREATE OR REPLACE FUNCTION public.forbid_audit_change()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_catalog AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND (to_jsonb(OLD) ->> TG_ARGV[0]) IS NOT NULL
     AND (to_jsonb(NEW) ->> TG_ARGV[0]) IS NULL
     AND (to_jsonb(NEW) - TG_ARGV[0]) = (to_jsonb(OLD) - TG_ARGV[0]) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '% là nhật ký chỉ ghi thêm: không % được', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'insufficient_privilege';
END $$;

CREATE TABLE IF NOT EXISTS public.billing_events (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- apple | sepay | gift | manual (đổi tay ngoài các hàm apply_*)
  source     text NOT NULL CHECK (source IN ('apple', 'sepay', 'gift', 'manual')),
  action     text NOT NULL,
  result     text,
  -- original_transaction_id (Apple) | mã WDL (SePay)
  ref        text,
  amount     integer,
  expires_at timestamptz,
  detail     jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS billing_events_user_idx ON public.billing_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS billing_events_ref_idx ON public.billing_events (ref);
ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
-- Không policy: người dùng không đọc (trạng thái của mình đã có ở entitlements /
-- web_pro / web_pro_orders). Service role chỉ đọc (admin xem).
REVOKE ALL ON public.billing_events FROM public, anon, authenticated, service_role;
GRANT SELECT ON public.billing_events TO service_role;
DROP TRIGGER IF EXISTS billing_events_append_only ON public.billing_events;
CREATE TRIGGER billing_events_append_only BEFORE UPDATE OR DELETE ON public.billing_events
  FOR EACH ROW EXECUTE FUNCTION public.forbid_audit_change('user_id');
DROP TRIGGER IF EXISTS billing_events_no_truncate ON public.billing_events;
CREATE TRIGGER billing_events_no_truncate BEFORE TRUNCATE ON public.billing_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.forbid_audit_change('user_id');

CREATE TABLE IF NOT EXISTS public.admin_actions (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at     timestamptz NOT NULL DEFAULT now(),
  -- Ai làm (tên/email người quản trị gõ vào) + role DB thực thi
  actor          text NOT NULL CHECK (length(btrim(actor)) BETWEEN 1 AND 200),
  db_role        text NOT NULL DEFAULT current_user,
  action         text NOT NULL,
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  detail         jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS admin_actions_target_idx ON public.admin_actions (target_user_id);
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_actions FROM public, anon, authenticated, service_role;
GRANT SELECT ON public.admin_actions TO service_role;
DROP TRIGGER IF EXISTS admin_actions_append_only ON public.admin_actions;
CREATE TRIGGER admin_actions_append_only BEFORE UPDATE OR DELETE ON public.admin_actions
  FOR EACH ROW EXECUTE FUNCTION public.forbid_audit_change('target_user_id');
DROP TRIGGER IF EXISTS admin_actions_no_truncate ON public.admin_actions;
CREATE TRIGGER admin_actions_no_truncate BEFORE TRUNCATE ON public.admin_actions
  FOR EACH STATEMENT EXECUTE FUNCTION public.forbid_audit_change('target_user_id');

-- ── Ghi thay đổi entitlements / web_pro làm NGOÀI các hàm apply_* ───────────
-- Các hàm apply_* tự ghi sự kiện đầy đủ hơn và đặt cờ wordly.billing_fn (chỉ
-- trong giao dịch) để trigger không ghi trùng. Xoá (thường do xoá tài khoản —
-- CASCADE): ghi user_id NULL, vì dòng auth.users đang bị xoá cùng lệnh (FK).
CREATE OR REPLACE FUNCTION public.log_pro_state_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE v_row jsonb := to_jsonb(COALESCE(NEW, OLD));
BEGIN
  IF COALESCE(current_setting('wordly.billing_fn', true), '') <> '' THEN RETURN NULL; END IF;
  INSERT INTO billing_events (user_id, source, action, ref, expires_at, detail)
  VALUES (CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE (v_row ->> 'user_id')::uuid END,
          'manual', TG_TABLE_NAME || '.' || lower(TG_OP),
          v_row ->> 'original_transaction_id', (v_row ->> 'expires_at')::timestamptz,
          jsonb_build_object('db_role', current_user,
                             'old', CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) - 'user_id' END,
                             'new', CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) - 'user_id' END));
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.log_pro_state_change() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS entitlements_audit ON public.entitlements;
CREATE TRIGGER entitlements_audit AFTER INSERT OR UPDATE OR DELETE ON public.entitlements
  FOR EACH ROW EXECUTE FUNCTION public.log_pro_state_change();
DROP TRIGGER IF EXISTS web_pro_audit ON public.web_pro;
CREATE TRIGGER web_pro_audit AFTER INSERT OR UPDATE OR DELETE ON public.web_pro
  FOR EACH ROW EXECUTE FUNCTION public.log_pro_state_change();

-- ── Giữ chứng từ khi xoá tài khoản ──────────────────────────────────────────
ALTER TABLE public.web_pro_orders ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.web_pro_orders DROP CONSTRAINT IF EXISTS web_pro_orders_user_id_fkey;
ALTER TABLE public.web_pro_orders ADD CONSTRAINT web_pro_orders_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- ── apply_entitlement: + nhật ký, + giữ Pro tặng ────────────────────────────
-- Trả 'applied' | 'stale' | 'other_account' | 'gift_kept' (mới: đang có Pro tặng
-- dài hơn hạn Apple → giữ gift, chỉ ghi thông tin gói Apple).
CREATE OR REPLACE FUNCTION public.apply_entitlement(
  p_user_id uuid, p_source text, p_product_id text, p_original_transaction_id text,
  p_expires_at timestamptz, p_in_grace boolean, p_grace_expires_at timestamptz,
  p_auto_renew boolean, p_environment text, p_event_at timestamptz)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE v_owner uuid; v_cur entitlements; v_result text;
BEGIN
  PERFORM set_config('wordly.billing_fn', 'apply_entitlement', true);
  IF p_original_transaction_id IS NOT NULL THEN
    SELECT user_id INTO v_owner FROM entitlements WHERE original_transaction_id = p_original_transaction_id FOR UPDATE;
  END IF;
  IF v_owner IS NOT NULL AND v_owner <> p_user_id THEN
    v_result := 'other_account';
  ELSE
    SELECT * INTO v_cur FROM entitlements WHERE user_id = p_user_id FOR UPDATE;
    IF v_cur.last_event_at IS NOT NULL AND p_event_at IS NOT NULL AND p_event_at < v_cur.last_event_at THEN
      v_result := 'stale';
    ELSIF v_cur.source = 'gift' AND p_source IS DISTINCT FROM 'gift'
          AND (v_cur.expires_at IS NULL OR v_cur.expires_at >= COALESCE(p_expires_at, '-infinity'::timestamptz)) THEN
      -- Pro tặng còn dài hơn: không hạ cấp. Vẫn gắn mã giao dịch Apple (chặn
      -- gắn gói sang tài khoản khác, thông báo sau tìm được người).
      UPDATE entitlements SET product_id = p_product_id, original_transaction_id = p_original_transaction_id,
             auto_renew = p_auto_renew, environment = p_environment,
             last_event_at = COALESCE(p_event_at, last_event_at), updated_at = now()
       WHERE user_id = p_user_id;
      v_result := 'gift_kept';
    ELSE
      INSERT INTO entitlements AS e (user_id, source, product_id, original_transaction_id, expires_at,
                                     in_grace, grace_expires_at, auto_renew, environment, last_event_at, updated_at)
      VALUES (p_user_id, p_source, p_product_id, p_original_transaction_id, p_expires_at,
              COALESCE(p_in_grace, false), p_grace_expires_at, p_auto_renew, p_environment, p_event_at, now())
      ON CONFLICT (user_id) DO UPDATE SET
        source = EXCLUDED.source, product_id = EXCLUDED.product_id,
        original_transaction_id = EXCLUDED.original_transaction_id, expires_at = EXCLUDED.expires_at,
        in_grace = EXCLUDED.in_grace, grace_expires_at = EXCLUDED.grace_expires_at,
        auto_renew = EXCLUDED.auto_renew, environment = EXCLUDED.environment,
        last_event_at = COALESCE(EXCLUDED.last_event_at, e.last_event_at), updated_at = now();
      v_result := 'applied';
    END IF;
  END IF;

  INSERT INTO billing_events (user_id, source, action, result, ref, expires_at, detail)
  VALUES (p_user_id, CASE WHEN p_source = 'gift' THEN 'gift' ELSE 'apple' END, 'apply_entitlement', v_result,
          p_original_transaction_id, p_expires_at,
          jsonb_build_object('product_id', p_product_id, 'environment', p_environment, 'in_grace', p_in_grace,
                             'grace_expires_at', p_grace_expires_at, 'auto_renew', p_auto_renew, 'event_at', p_event_at));
  PERFORM set_config('wordly.billing_fn', '', true);
  RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.apply_entitlement(uuid, text, text, text, timestamptz, boolean, timestamptz, boolean, text, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_entitlement(uuid, text, text, text, timestamptz, boolean, timestamptz, boolean, text, timestamptz) TO service_role;

-- ── apply_sepay_transfer: + nhật ký, + đơn của tài khoản đã xoá ─────────────
CREATE OR REPLACE FUNCTION public.apply_sepay_transfer(
  p_sepay_id bigint, p_ref text, p_amount integer, p_account_ok boolean, p_transacted_at timestamptz)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE o public.web_pro_orders; v_result text; v_months integer; v_expires timestamptz;
BEGIN
  PERFORM set_config('wordly.billing_fn', 'apply_sepay_transfer', true);
  INSERT INTO sepay_transactions (sepay_id, ref_code, amount, account_ok, transacted_at)
  VALUES (p_sepay_id, p_ref, p_amount, p_account_ok, p_transacted_at)
  ON CONFLICT (sepay_id) DO NOTHING;
  IF NOT FOUND THEN
    v_result := 'duplicate';
  ELSE
    SELECT * INTO o FROM web_pro_orders WHERE ref_code = p_ref FOR UPDATE;
    IF NOT FOUND THEN
      v_result := 'unknown_code';
    ELSIF o.status = 'paid' THEN
      v_result := 'already_paid';
    ELSIF NOT p_account_ok OR p_amount < o.amount OR o.user_id IS NULL THEN
      -- user_id NULL: tài khoản đã xoá trước khi tiền về → chủ dự án xử lý tay
      UPDATE web_pro_orders SET status = 'review' WHERE id = o.id;
      v_result := 'review';
    ELSE
      v_months := CASE o.plan WHEN 'year' THEN 12 ELSE 1 END;
      INSERT INTO web_pro (user_id, expires_at) VALUES (o.user_id, now() + make_interval(months => v_months))
      ON CONFLICT (user_id) DO UPDATE
        SET expires_at = GREATEST(web_pro.expires_at, now()) + make_interval(months => v_months), updated_at = now()
      RETURNING expires_at INTO v_expires;
      UPDATE web_pro_orders SET status = 'paid', paid_at = now(), sepay_id = p_sepay_id WHERE id = o.id;
      v_result := 'paid';
    END IF;
    UPDATE sepay_transactions SET order_id = o.id, result = v_result WHERE sepay_id = p_sepay_id;
  END IF;

  INSERT INTO billing_events (user_id, source, action, result, ref, amount, expires_at, detail)
  VALUES (o.user_id, 'sepay', 'apply_sepay_transfer', v_result, p_ref, p_amount, v_expires,
          jsonb_build_object('sepay_id', p_sepay_id, 'account_ok', p_account_ok, 'transacted_at', p_transacted_at,
                             'order_id', o.id, 'plan', o.plan, 'order_amount', o.amount,
                             'no_user', o.id IS NOT NULL AND o.user_id IS NULL));
  PERFORM set_config('wordly.billing_fn', '', true);
  RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.apply_sepay_transfer(bigint, text, integer, boolean, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_sepay_transfer(bigint, text, integer, boolean, timestamptz) TO service_role;

-- ── Tặng Pro có dấu vết (thay SQL tay) ──────────────────────────────────────
-- SELECT admin_grant_gift('<uuid>', NULL, '<tên người tặng>', 'lý do');  -- NULL = vĩnh viễn
-- Ghi đè quyền hiện có thành gift (kể cả gói Apple) — đúng ý "tặng".
CREATE OR REPLACE FUNCTION public.admin_grant_gift(p_user_id uuid, p_expires_at timestamptz, p_actor text, p_note text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
BEGIN
  IF p_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'không có người dùng %', p_user_id USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF p_actor IS NULL OR btrim(p_actor) = '' THEN
    RAISE EXCEPTION 'thiếu người tặng (p_actor)' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  PERFORM set_config('wordly.billing_fn', 'admin_grant_gift', true);
  INSERT INTO entitlements AS e (user_id, source, expires_at, in_grace, grace_expires_at, updated_at)
  VALUES (p_user_id, 'gift', p_expires_at, false, NULL, now())
  ON CONFLICT (user_id) DO UPDATE SET source = 'gift', expires_at = p_expires_at, in_grace = false,
    grace_expires_at = NULL, updated_at = now();
  INSERT INTO billing_events (user_id, source, action, result, expires_at, detail)
  VALUES (p_user_id, 'gift', 'admin_grant_gift', 'applied', p_expires_at,
          jsonb_build_object('actor', p_actor, 'note', p_note));
  INSERT INTO admin_actions (actor, action, target_user_id, detail)
  VALUES (btrim(p_actor), 'grant_gift', p_user_id, jsonb_build_object('expires_at', p_expires_at, 'note', p_note));
  PERFORM set_config('wordly.billing_fn', '', true);
  RETURN 'applied';
END $$;
REVOKE ALL ON FUNCTION public.admin_grant_gift(uuid, timestamptz, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_grant_gift(uuid, timestamptz, text, text) TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
