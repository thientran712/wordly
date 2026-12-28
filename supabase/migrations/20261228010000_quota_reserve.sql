-- NFR C8 (rà soát 28/12/2026): GIỮ lượt miễn phí TRƯỚC khi gọi AI.
--
-- Trước đây route kiểm usage_today → gọi AI → consume_quota sau khi xong: khi
-- chỉ còn 1 lượt, N request song song cùng qua bước kiểm và cùng đốt tiền AI
-- (chỉ một bị trừ). Giờ route gọi reserve_quota (= consume_quota nguyên tử +
-- phiếu hoàn) TRƯỚC khi gọi AI; AI lỗi / app huỷ / không ra nghĩa thì
-- refund_quota hoàn đúng lượt đó (chỉ phiếu của chính mình, một lần, trong
-- 10 phút). Cùng mẫu với consume_translate/refund_translate (20261023000300,
-- đã gỡ cùng quảng cáo thưởng).
--
-- Chỉ THÊM: consume_quota / usage_today giữ nguyên → bản web đang chạy không
-- đổi hành vi. Chạy migration này TRƯỚC khi deploy code mới.

BEGIN;

CREATE TABLE IF NOT EXISTS public.quota_charges (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day        date NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('advanced_translate', 'dictionary', 'image', 'voice')),
  -- Key câu đang soạn vừa được trừ lượt → hoàn thì xoá key (lần sau trừ lại)
  quota_key  uuid,
  -- Từ vừa ghi vào dictionary_lookups → hoàn thì xoá (không thành "từ đã biết" miễn phí)
  word_key   text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quota_charges_user_created ON public.quota_charges (user_id, created_at);
ALTER TABLE public.quota_charges ENABLE ROW LEVEL SECURITY;
-- Không policy, không quyền: chỉ reserve_quota / refund_quota (SECURITY DEFINER)
-- chạm tới — người dùng không đọc được charge_id của request khác.
REVOKE ALL ON public.quota_charges FROM public, anon, authenticated;

-- → jsonb của consume_quota + charge_id (null khi không trừ gì: từ đã biết,
-- câu đang soạn đã trừ, hết lượt).
CREATE OR REPLACE FUNCTION public.reserve_quota(p_kind text, p_limit int, p_word_key text DEFAULT NULL, p_quota_key uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_day    date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_res    jsonb;
  v_charge uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  v_res := consume_quota(p_kind, p_limit, p_word_key, p_quota_key);
  IF NOT COALESCE((v_res->>'charged')::boolean, false) THEN
    RETURN v_res || jsonb_build_object('charge_id', NULL);
  END IF;

  -- Phiếu cũ (request đã xong từ lâu) của chính người này: dọn luôn
  DELETE FROM quota_charges WHERE user_id = v_uid AND created_at < now() - interval '1 hour';
  INSERT INTO quota_charges (user_id, day, kind, quota_key, word_key)
  VALUES (v_uid, v_day, p_kind,
          CASE WHEN p_kind IN ('advanced_translate', 'voice') THEN p_quota_key END,
          CASE WHEN p_kind = 'dictionary' THEN NULLIF(lower(btrim(p_word_key)), '') END)
  RETURNING id INTO v_charge;
  RETURN v_res || jsonb_build_object('charge_id', v_charge);
END $$;
REVOKE ALL ON FUNCTION public.reserve_quota(text, int, text, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reserve_quota(text, int, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.refund_quota(p_charge_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_row  quota_charges;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  DELETE FROM quota_charges
  WHERE id = p_charge_id AND user_id = v_uid AND created_at > now() - interval '10 minutes'
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN RETURN false; END IF;

  UPDATE usage_daily SET count = count - 1
  WHERE user_id = v_uid AND day = v_row.day AND kind = v_row.kind AND count > 0;
  IF v_row.quota_key IS NOT NULL THEN
    DELETE FROM translate_quota_keys WHERE user_id = v_uid AND day = v_row.day AND quota_key = v_row.quota_key;
  END IF;
  IF v_row.word_key IS NOT NULL THEN
    DELETE FROM dictionary_lookups WHERE user_id = v_uid AND word_key = v_row.word_key;
  END IF;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.refund_quota(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.refund_quota(uuid) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
