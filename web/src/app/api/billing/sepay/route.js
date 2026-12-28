// Webhook SePay: tiền vào tài khoản nhận → mở Pro web (spec 2026-12-03 §2).
// Công khai (không phiên đăng nhập), xác thực bằng `Authorization: Apikey`.
// Service role CHỈ để gọi apply_sepay_transfer — xem ADMIN_ALLOWED trong
// tests/unit/admin-client-usage.test.mjs.
import { createAdminClient } from "@/lib/supabase/admin";
import { reportError } from "@/lib/observability/report-error";
import { handleSepayWebhook, readBodyCapped, webProConfig, SEPAY_MAX_BODY } from "@/lib/billing/web-pro";

export async function POST(request) {
  const config = webProConfig();
  try {
    const rawBody = await readBodyCapped(request.body, SEPAY_MAX_BODY);
    const r = await handleSepayWebhook(
      { authorization: request.headers.get("authorization"), rawBody },
      {
        key: config.key,
        accountNumber: config.accountNumber,
        apply: async (args) => {
          const { data, error } = await createAdminClient().rpc("apply_sepay_transfer", args);
          if (error) throw Object.assign(new Error(error.message), { code: error.code });
          return data;
        },
      },
    );
    return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    // SePay gửi lại khi không 2xx; sepay_id UNIQUE chặn tính hai lần. Chỉ log mã lỗi.
    console.error(`[sepay] webhook lỗi: ${e?.code ?? e?.name ?? "Error"}`);
    void reportError(`sepay webhook: ${e?.code ?? e?.name ?? "Error"}`, { tags: { area: "billing", route: "sepay" } });
    return Response.json({ success: false }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
