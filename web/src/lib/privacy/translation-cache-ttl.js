// translation_cache giữ câu người dùng gõ để dịch (có thể chứa tên, địa chỉ,
// nội dung riêng) nhưng KHÔNG gắn user_id → xoá tài khoản không xoá được câu.
// Nên giới hạn thời gian giữ: xoá dòng tạo quá TRANSLATION_CACHE_TTL_DAYS ngày
// (theo created_at — bảng không có cột "lần dùng cuối"; xoá theo ngày tạo là
// chặt hơn: câu nào cũng biến mất sau 90 ngày, câu phổ biến dịch lại tốn ít).
// Cron VPS gọi /api/cron/send-emails mỗi 5 phút → chỉ dọn ở lượt đầu mỗi giờ.
export const TRANSLATION_CACHE_TTL_DAYS = 90;
const CRON_PERIOD_MINUTES = 5;

/** Lượt cron đầu giờ (phút 0–4 UTC) — mỗi giờ dọn đúng một lần. */
export function shouldRunHourlyCleanup(now = new Date()) {
  return now.getUTCMinutes() < CRON_PERIOD_MINUTES;
}

/** Bước cron: xoá câu dịch quá hạn qua hàm SQL (chỉ service_role). */
export async function runTranslationCacheCleanup(supabase, now = new Date()) {
  if (!shouldRunHourlyCleanup(now)) return { skipped: true };
  const { data, error } = await supabase.rpc("cleanup_translation_cache", { p_keep_days: TRANSLATION_CACHE_TTL_DAYS });
  if (error) throw new Error(`cleanup_translation_cache: ${error.message}`);
  return { deleted: Number(data) || 0 };
}
