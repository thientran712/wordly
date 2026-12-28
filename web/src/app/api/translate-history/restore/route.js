import { createClient } from "@/lib/supabase/server";
import { getUserFast } from "@/lib/auth/get-user-fast";
import { parseRestoreIds } from "@/lib/learning/history-delete";
import { resolveSaveLimit, saveLimitResponse } from "@/lib/billing/enforce";
import { billingForRequest } from "@/lib/billing/request";
import { dbErrorResponse } from "@/lib/security/db-error";

// Hoàn tác xoá mềm: { ids } là danh sách DELETE /api/translate-history trả về.
export async function POST(request) {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = parseRestoreIds(await request.json().catch(() => null));
  if (parsed.error) return Response.json({ error: parsed.error }, { status: 400 });

  const supabase = await createClient();

  // Wordly Pro (spec §3): từ xoá mềm không tính vào 30 từ; khôi phục TỪ ĐÃ LƯU
  // khi đã đủ 30 → 402 (paywall). Khôi phục dòng lịch sử chưa lưu: không chặn.
  // Đếm + khôi phục nguyên tử trong hàm restore_translations (NFR C8).
  const billing = await billingForRequest(request, user);
  let limit = null;
  if (billing.config.enforced) {
    const { count } = await supabase
      .from("translate_history")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("id", parsed.ids)
      .eq("is_saved", true)
      .not("deleted_at", "is", null);
    if (count > 0) {
      const gate = await resolveSaveLimit({ ...billing, user });
      if (gate.blocked) return gate.blocked;
      limit = gate.limit;
    }
  }

  const { data, error } = await supabase.rpc("restore_translations", { p_ids: parsed.ids, p_limit: limit });
  if (error) return dbErrorResponse(error, "/api/translate-history/restore");
  if (data?.limited) return saveLimitResponse(limit);
  return Response.json({ success: true, restored: data?.restored ?? 0 });
}
