-- NFR C8 (rà soát 28/12/2026): bằng chứng đồng ý Điều khoản do SERVER ghi.
--
-- Trước đây /api/consent ghi thẳng profiles.terms_version + terms_accepted_at
-- bằng client người dùng. Giờ chỉ hàm này ghi, thời điểm luôn là now() của
-- DB. Migration 20261228010500 thu quyền UPDATE hai cột đó (chạy SAU khi
-- deploy code gọi hàm này).
--
-- App iOS (mọi bản) chỉ gọi POST /api/consent, không ghi profiles trực tiếp →
-- không ảnh hưởng.

BEGIN;

CREATE OR REPLACE FUNCTION public.accept_terms(p_version integer)
RETURNS TABLE (terms_version integer, terms_accepted_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000'; END IF;
  IF p_version IS NULL OR p_version < 1 OR p_version > 1000 THEN
    RAISE EXCEPTION 'invalid version' USING ERRCODE = '22023';
  END IF;
  RETURN QUERY
    UPDATE profiles p SET terms_version = p_version, terms_accepted_at = now()
     WHERE p.id = v_uid
    RETURNING p.terms_version, p.terms_accepted_at;
END $$;
REVOKE ALL ON FUNCTION public.accept_terms(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_terms(integer) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
