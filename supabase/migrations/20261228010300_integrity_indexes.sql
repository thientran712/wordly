-- NFR C1 + C8 (rà soát 28/12/2026): index còn thiếu.
--
-- 1. is_known_word (chạy mỗi lần tra thẻ từ điển, migration 20261016000200)
--    so khớp `lower(btrim(th.source_text)) = p_word_key` trên từ ĐÃ LƯU chưa
--    xoá mềm của một người → index biểu thức đúng y biểu thức + điều kiện đó.
-- 2. push_log.user_id: FK tới auth.users ON DELETE CASCADE không có index →
--    xoá tài khoản quét cả bảng push_log.
-- 3. sepay_transactions.order_id: FK SET NULL tới web_pro_orders, không index.
-- (translate_charges trong báo cáo đã bị DROP ở 20261114000100 — không còn.)
--
-- Không CONCURRENTLY (cần ngoài giao dịch): DB 30 MB, khoá vài trăm ms — chấp nhận.

CREATE INDEX IF NOT EXISTS translate_history_known_word_idx
  ON public.translate_history (user_id, lower(btrim(source_text)))
  WHERE is_saved AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS push_log_user_idx ON public.push_log (user_id);

CREATE INDEX IF NOT EXISTS sepay_transactions_order_idx ON public.sepay_transactions (order_id);
