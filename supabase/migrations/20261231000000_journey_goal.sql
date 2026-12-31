-- UI Cozy Journey Phase 2 (spec §4.1, §7.1): mục tiêu Hành trình của người dùng.
-- 4 giá trị: study | work | travel | daily. NULL = chưa chọn → app hiện màn Chọn mục tiêu.
-- Giữ learning_goal cũ (kho từ theo kỳ thi còn dùng).
--
-- profiles cấp quyền UPDATE theo cột (20261228010500) → phải cấp thêm cột mới,
-- nếu không PUT /api/profile (client người dùng + RLS) bị từ chối.
-- Thứ tự deploy: chạy được TRƯỚC bản web mới (chỉ thêm cột, app cũ không đọc/ghi cột này).

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS journey_goal text
  CHECK (journey_goal IN ('study', 'work', 'travel', 'daily'));

GRANT UPDATE (journey_goal) ON public.profiles TO authenticated;

COMMIT;
