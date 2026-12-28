-- NFR C8 (rà soát 28/12/2026): người dùng chỉ sửa được những cột hồ sơ app
-- thật sự cho sửa (quyền theo CỘT, RLS vẫn giới hạn DÒNG).
--
-- Cột client được sửa (đã rà code 28/12): PUT /api/profile ghi name,
-- skill_level, learning_goal, timezone bằng client người dùng. App iOS không
-- ghi profiles qua PostgREST (chỉ qua API). terms_* → hàm accept_terms.
-- updated_at: trigger/hàm tự đặt, không cần quyền cột.
--
-- ⚠ THỨ TỰ: chạy SAU khi deploy bản web gọi accept_terms (bản cũ của
-- /api/consent ghi thẳng terms_* sẽ bị từ chối → người dùng mới không bấm
-- "Đồng ý" được cho tới khi deploy).

BEGIN;

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (name, skill_level, learning_goal, timezone) ON public.profiles TO authenticated;
-- Khách (anon) không có hồ sơ: bỏ luôn quyền ghi thừa
REVOKE INSERT, DELETE, TRUNCATE ON public.profiles FROM anon, authenticated;

COMMIT;
