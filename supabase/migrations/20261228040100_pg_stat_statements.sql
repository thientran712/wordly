-- Thống kê truy vấn chậm (rà soát NFR 28/12/2026, mục C5): prod chưa bật
-- pg_stat_statements nên không biết truy vấn nào chậm/tốn.
-- Image supabase/postgres đã nạp sẵn thư viện (shared_preload_libraries) —
-- KIỂM trên prod trước khi chạy: SHOW shared_preload_libraries; phải có
-- pg_stat_statements, nếu không thì view báo lỗi khi đọc (cần sửa postgresql.conf + restart).
-- Xem: SELECT calls, round(mean_exec_time::numeric,1) ms, query
--      FROM extensions.pg_stat_statements ORDER BY total_exec_time DESC LIMIT 20;
CREATE EXTENSION IF NOT EXISTS pg_stat_statements WITH SCHEMA extensions;

-- Câu truy vấn có thể chứa dữ liệu người dùng → chỉ postgres/supabase_admin đọc.
REVOKE ALL ON extensions.pg_stat_statements FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION extensions.pg_stat_statements_reset FROM PUBLIC, anon, authenticated;
