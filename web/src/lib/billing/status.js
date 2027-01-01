// Trạng thái gói cho app (GET /api/billing/status, POST /api/billing/sync) +
// ghi quyền Pro bằng service role + cấu hình app công khai. Spec 2026-10-16 §8.
import { isPro, buildStatus, appMinBuild, effectiveExpiry } from "./plan.js";
import { adsAppConfig } from "../ads/config.js";

/**
 * Hình §8 + has_active_subscription. `deps` từ createBillingDeps (client
 * người dùng, RLS). Pro → không gọi usage_today (Pro không dùng hàm hạn mức).
 */
export async function loadBillingStatus({ deps, enforced, now = new Date() }) {
  const entitlement = await deps.getEntitlement();
  const pro = isPro(entitlement, now);
  const [usage, savedCount, webPro] = await Promise.all([
    pro ? {} : deps.usageToday(), deps.countSaved(), pro ? null : deps.getWebPro?.() ?? null,
  ]);
  return { ...buildStatus({ entitlement, usage, savedCount, enforced, now }), lapsed_at: pro ? null : lapsedAt([effectiveExpiry(entitlement), webPro?.expires_at], now) };
}

/**
 * Mốc hết hạn gần nhất đã qua (Apple/quà hoặc gói web) — thẻ Pro hiện "Pro đã hết hạn dd/MM".
 * Chưa từng Pro → null. Trường thêm (lát E Phase 2 UI Cozy, chủ dự án duyệt 01/01/2027).
 */
function lapsedAt(dates, now) {
  const past = dates
    .filter((d) => typeof d === "string" && !Number.isNaN(new Date(d).getTime()) && new Date(d).getTime() <= now.getTime())
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  return past[0] ?? null;
}

/**
 * (userId, row) → 'applied' | 'stale' | 'other_account' qua hàm SQL
 * apply_entitlement (chỉ service role gọi được). Lỗi DB ném kèm `code`
 * Postgres để webhook phân biệt người dùng đã xoá (23503).
 */
export function entitlementWriter(adminClient) {
  return async (userId, row) => {
    const { data, error } = await adminClient.rpc("apply_entitlement", {
      p_user_id: userId, p_source: row.source, p_product_id: row.product_id,
      p_original_transaction_id: row.original_transaction_id, p_expires_at: row.expires_at,
      p_in_grace: row.in_grace, p_grace_expires_at: row.grace_expires_at, p_auto_renew: row.auto_renew,
      p_environment: row.environment, p_event_at: row.event_at,
    });
    if (error) throw Object.assign(new Error(`apply_entitlement: ${error.message}`), { code: error.code });
    return data;
  };
}

/** GET /api/app-config (công khai): build tối thiểu, dưới mức → "Cập nhật Wordly". */
export function appConfigBody(env = process.env) {
  return { min_build: appMinBuild(env), ads: adsAppConfig(env) };
}
