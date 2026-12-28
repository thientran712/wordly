import { getUserFast } from "@/lib/auth/get-user-fast";
import { createClient } from "@/lib/supabase/server";
import { dbErrorResponse } from "@/lib/security/db-error";

export async function GET(request, { params }) {
  // Next 16: params là Promise — phải await, nếu không params.id là
  // undefined và query filter sai (bug đã tồn tại từ trước).
  const { id } = await params;
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("practice_sessions")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) return dbErrorResponse(error, "GET /api/practice/sessions/[id]", { status: 404, message: "Không tìm thấy" });
  return Response.json({ session: data });
}

export async function PATCH(request, { params }) {
  // Next 16: params là Promise — phải await, nếu không params.id là
  // undefined và query filter sai (bug đã tồn tại từ trước).
  const { id } = await params;
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const allowed = {};
  if (body.title !== undefined) allowed.title = body.title;
  if (body.messages !== undefined) allowed.messages = body.messages;
  allowed.updated_at = new Date().toISOString();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("practice_sessions")
    .update(allowed)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, title, updated_at")
    .single();

  if (error) return dbErrorResponse(error, "PATCH /api/practice/sessions/[id]");
  return Response.json({ session: data });
}

export async function DELETE(request, { params }) {
  // Next 16: params là Promise — phải await, nếu không params.id là
  // undefined và query filter sai (bug đã tồn tại từ trước).
  const { id } = await params;
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const { error } = await supabase
    .from("practice_sessions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return dbErrorResponse(error, "DELETE /api/practice/sessions/[id]");
  return Response.json({ success: true });
}
