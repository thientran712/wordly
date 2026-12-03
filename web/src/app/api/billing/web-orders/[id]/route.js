// Trạng thái một đơn Pro web — trang thanh toán hỏi lại mỗi 3 giây.
// Client người dùng (RLS): chỉ đọc được đơn của chính mình.
import { getUserFast } from "@/lib/auth/get-user-fast";
import { createClient } from "@/lib/supabase/server";
import { orderBody, webProConfig } from "@/lib/billing/web-pro";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request, { params }) {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!UUID_RE.test(id ?? "")) return Response.json({ error: "Không tìm thấy đơn" }, { status: 404 });
  const supabase = await createClient();
  const { data, error } = await supabase.from("web_pro_orders")
    .select("id, plan, amount, ref_code, status, created_at, paid_at").eq("id", id).maybeSingle();
  if (error) return Response.json({ error: "Không tải được đơn" }, { status: 500 });
  if (!data) return Response.json({ error: "Không tìm thấy đơn" }, { status: 404 });
  return Response.json(orderBody(data, webProConfig()), { headers: { "Cache-Control": "no-store" } });
}
