// Tạo đơn mua Wordly Pro trên web → mã WDL + ảnh VietQR (spec 2026-12-03 §2).
// Client NGƯỜI DÙNG (RLS): create_web_pro_order gắn đơn với auth.uid().
import { getUserFast } from "@/lib/auth/get-user-fast";
import { createClient } from "@/lib/supabase/server";
import { createSharedClient } from "@/lib/supabase/shared";
import { checkRateLimitDb } from "@/lib/security/rate-limit-db";
import { rateLimitResponse } from "@/lib/security/rate-limit";
import { createBillingDeps } from "@/lib/billing/store";
import { startWebOrder, webProConfig } from "@/lib/billing/web-pro";
import { reportError } from "@/lib/observability/report-error";

export async function POST(request) {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Đăng nhập để mua Wordly Pro." }, { status: 401 });
  const shared = createSharedClient();
  const rl = await checkRateLimitDb({ supabase: shared, scope: "web-order", clientKey: user.id, limit: 10, windowMs: 60_000 });
  if (!rl.allowed) return rateLimitResponse(rl);

  const body = await request.json().catch(() => null);
  const supabase = await createClient();
  try {
    const entitlement = await createBillingDeps({ supabase, sharedSupabase: shared, userId: user.id }).getEntitlement();
    const r = await startWebOrder({
      plan: body?.plan,
      config: webProConfig(),
      entitlement,
      create: async (args) => {
        const { data, error } = await supabase.rpc("create_web_pro_order", args);
        if (error) throw Object.assign(new Error(error.message), { code: error.code });
        return data;
      },
    });
    return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[web-orders] tạo đơn lỗi:", e?.code ?? e?.message);
    void reportError(`web-orders: ${e?.code ?? e?.message}`, { tags: { area: "billing", route: "web-orders" } });
    return Response.json({ error: "Không tạo được mã thanh toán, thử lại sau." }, { status: 500 });
  }
}
