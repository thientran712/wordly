import { healthPayload, deepHealth } from "@/lib/health";
import { createSharedClient } from "@/lib/supabase/shared";

// Công khai (PUBLIC_API_PATHS). Mặc định không chạm DB, chỉ báo commit đang
// chạy ({ ok, sha }). ?deep=1 kiểm thêm DB (truy vấn nhẹ, timeout 3 s) → 503
// khi lỗi — swap.sh và uptime monitor ngoài dùng bản này.
export async function GET(request) {
  if (new URL(request.url).searchParams.get("deep") !== "1") {
    return Response.json(healthPayload());
  }
  let client;
  try {
    client = createSharedClient();
  } catch {
    client = { from: () => { throw new Error("thiếu cấu hình Supabase"); } };
  }
  const body = await deepHealth(client);
  return Response.json(body, { status: body.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
