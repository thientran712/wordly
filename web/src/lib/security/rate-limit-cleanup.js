// Dọn rate_limit_counters (hàng hết hạn). Trước chạy qua Inngest — VPS không
// chạy Inngest nên bảng phình từ 09/2026 (rà soát NFR 28/12/2026). Giờ gọi từ
// cron VPS /api/cron/send-emails (5 phút/lần), chỉ lượt đầu mỗi giờ.
export async function runRateLimitCleanup(supabase, now = new Date()) {
  if (now.getUTCMinutes() >= 5) return { skipped: true };
  const { data, error } = await supabase.rpc("cleanup_rate_limit_counters");
  if (error) throw new Error(`cleanup_rate_limit_counters: ${error.message}`);
  return { deleted: data ?? 0 };
}
