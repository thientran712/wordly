-- Siết quyền ghi translate_history: mọi thao tác làm TĂNG số từ đã lưu đang
-- hiện (is_saved AND deleted_at IS NULL) phải đi qua save_translation /
-- restore_translations (20261228010100) — nơi kiểm hạn mức từ đã lưu.
--
-- Người dùng (anon/authenticated) vẫn ghi thẳng được những gì app đang dùng:
-- tự ghi lịch sử (is_saved false), lịch ôn (state/due_at/review_count…), xoá
-- mềm, khôi phục dòng lịch sử CHƯA lưu, bỏ lưu. Chỉ chặn: chèn dòng đã lưu,
-- bật is_saved, bỏ deleted_at của từ đã lưu (nếu không qua hàm).
--
-- Hai hàm chuyển sang SECURITY DEFINER để trigger nhận ra (current_user là
-- chủ hàm, không phải authenticated). Thân hàm đã tự lọc user_id = auth.uid()
-- ở mọi câu lệnh, nên bỏ qua RLS bên trong hàm không mở dữ liệu người khác.
-- service_role (cron/admin) không bị trigger chặn.
--
-- Không đổi API/route nào; app iOS chỉ ghi qua /api/translate-history*.
-- Điều kiện: 20261228010100 đã chạy VÀ web đang chạy là bản gọi
-- save_translation (route lưu cũ bật is_saved thẳng sẽ bị chặn).
-- Idempotent.

BEGIN;

ALTER FUNCTION public.save_translation(text, text, text, int, boolean)
  SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp;
ALTER FUNCTION public.restore_translations(uuid[], int)
  SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp;

CREATE OR REPLACE FUNCTION public.translate_history_save_gate()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND NEW.is_saved AND NEW.deleted_at IS NULL
     AND (TG_OP = 'INSERT' OR NOT (OLD.is_saved AND OLD.deleted_at IS NULL)) THEN
    RAISE EXCEPTION 'translate_history: lưu/khôi phục từ phải qua save_translation/restore_translations'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.translate_history_save_gate() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS translate_history_save_gate ON public.translate_history;
CREATE TRIGGER translate_history_save_gate
  BEFORE INSERT OR UPDATE OF is_saved, deleted_at ON public.translate_history
  FOR EACH ROW EXECUTE FUNCTION public.translate_history_save_gate();

COMMIT;

NOTIFY pgrst, 'reload schema';
