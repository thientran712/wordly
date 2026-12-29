import { createAdminClient } from "@/lib/supabase/admin";
import { validateCronSecret } from "@/lib/auth/validate-cron-secret";
import { runDuePushSends } from "@/lib/push/cron-send-push";
import { runReminderCron } from "@/lib/reminders/run-reminder-cron";
import { runWidgetScheduleSync } from "@/lib/widget/sync-schedule";
import { runRenewalReminders } from "@/lib/billing/renewal-reminder";
import { renewalSenders } from "@/lib/billing/renewal-senders";
import { loadFcmConfig } from "@/lib/push/fcm-config";
import { runTranslationCacheCleanup } from "@/lib/privacy/translation-cache-ttl";
import { runRateLimitCleanup } from "@/lib/security/rate-limit-cleanup";
import { runDailyStatsCleanup } from "@/lib/privacy/daily-stats-ttl";
import { reportError } from "@/lib/observability/report-error";

// Cron VPS gọi endpoint này mỗi 5 phút (xem infra/vps/README.md) — chạy thông
// báo đẩy nhắc ôn (src/lib/push/cron-send-push.js). Email nhắc học đã bỏ
// (chủ dự án 13/10/2026); giữ đường dẫn cũ để khỏi sửa crontab trên VPS.
// Cùng lượt: chép lịch widget đã qua sang "Đã nhắc" + dọn lịch cũ
// (src/lib/widget/sync-schedule.js) + nhắc gia hạn Pro mua trên web
// (src/lib/billing/renewal-reminder.js) + mỗi giờ xoá câu dịch > 90 ngày
// (src/lib/privacy/translation-cache-ttl.js) + dọn rate_limit_counters mỗi giờ
// (src/lib/security/rate-limit-cleanup.js) + mỗi giờ xoá usage_daily > 90 ngày,
// app_activity_daily > 400 ngày (src/lib/privacy/daily-stats-ttl.js) — lỗi bên
// nào không chặn bên kia.
export async function POST(request) {
  const authHeader = request.headers.get("authorization");
  if (!validateCronSecret(authHeader)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const result = await runReminderCron({
    push: () => runDuePushSends(supabase),
    widget: () => runWidgetScheduleSync(supabase),
    renewal: () => runRenewalReminders(supabase, {
      appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://app.wordly.skillproof.work",
      ...renewalSenders({ fcmConfig: loadFcmConfig() }),
    }),
    translationCache: () => runTranslationCacheCleanup(supabase),
    rate_limit: () => runRateLimitCleanup(supabase),
    dailyStats: () => runDailyStatsCleanup(supabase),
  });
  // Job lỗi hẳn / push lỗi cấu hình → Sentry (no-op khi chưa có SENTRY_DSN)
  for (const [job, r] of Object.entries(result)) {
    const msg = r?.error ?? (r?.fatal ? `fatal ${r.fatal}` : null);
    if (msg) await reportError(`cron ${job}: ${msg}`, { tags: { area: "cron", job } });
  }
  return Response.json(result);
}
