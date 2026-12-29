// Hạn giữ hai bảng thống kê theo ngày (gắn user_id, trước đây giữ vĩnh viễn):
// - usage_daily: hạn mức gói miễn phí chỉ đọc dòng HÔM NAY (consume_quota,
//   quota_status, hoàn lượt); admin_stats/_today/_extra/_ads đọc xa nhất 30
//   ngày (series30) → giữ 90 ngày.
// - app_activity_daily: admin_stats đọc xa nhất 37 ngày (giữ lại D7: nhóm đăng
//   ký 36 ngày trước + 7), series30, builds 7 ngày → giữ 400 ngày (đủ so cùng
//   kỳ năm trước). Không tính năng nào cho người dùng (streak…) đọc bảng này.
// SQL chặn hạn giữ < 40 ngày để không ai vô tình làm hỏng số liệu admin.
// Cron VPS gọi /api/cron/send-emails mỗi 5 phút → chỉ dọn lượt đầu mỗi giờ,
// xoá theo lô để không khoá bảng lâu.
import { shouldRunHourlyCleanup } from "./translation-cache-ttl.js";

export const USAGE_DAILY_KEEP_DAYS = 90;
export const APP_ACTIVITY_KEEP_DAYS = 400;
export const DAILY_STATS_BATCH = 5000;
export const DAILY_STATS_MAX_BATCHES = 10;

async function cleanupInBatches(supabase, fn, keepDays) {
  let total = 0;
  for (let i = 0; i < DAILY_STATS_MAX_BATCHES; i++) {
    const { data, error } = await supabase.rpc(fn, { p_keep_days: keepDays, p_limit: DAILY_STATS_BATCH });
    if (error) throw new Error(`${fn}: ${error.message}`);
    const n = Number(data) || 0;
    total += n;
    if (n < DAILY_STATS_BATCH) break;
  }
  return total;
}

/** Bước cron: xoá dòng quá hạn của usage_daily + app_activity_daily (chỉ service_role). */
export async function runDailyStatsCleanup(supabase, now = new Date()) {
  if (!shouldRunHourlyCleanup(now)) return { skipped: true };
  const usage = await cleanupInBatches(supabase, "cleanup_usage_daily", USAGE_DAILY_KEEP_DAYS);
  const activity = await cleanupInBatches(supabase, "cleanup_app_activity_daily", APP_ACTIVITY_KEEP_DAYS);
  return { usage_daily: usage, app_activity_daily: activity };
}
