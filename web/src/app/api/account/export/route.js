// GET /api/account/export — tải toàn bộ dữ liệu cá nhân của người gọi (JSON).
// Client NGƯỜI DÙNG (RLS): chỉ đọc được hàng của chính mình. Giới hạn 3 lần
// mỗi giờ — bản xuất đọc hơn 20 bảng. Web (cookie) và app iOS (Bearer) dùng chung.
import { createClient } from "@/lib/supabase/server";
import { createSharedClient } from "@/lib/supabase/shared";
import { getUserFast } from "@/lib/auth/get-user-fast";
import { checkRateLimitDb } from "@/lib/security/rate-limit-db";
import { rateLimitResponse } from "@/lib/security/rate-limit";
import { EXPORT_RATE_LIMIT, buildAccountExport, exportFilename } from "@/lib/privacy/account-export";

export async function GET() {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const rl = await checkRateLimitDb({ supabase: createSharedClient(), scope: "account-export", clientKey: user.id, ...EXPORT_RATE_LIMIT });
  if (!rl.allowed) return rateLimitResponse(rl);

  const now = new Date();
  const data = await buildAccountExport(await createClient(), user, { now });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFilename(now)}"`,
      "Cache-Control": "no-store",
    },
  });
}
