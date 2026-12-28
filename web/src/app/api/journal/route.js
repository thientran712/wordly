import { createClient } from "@/lib/supabase/server";
import { getUserFast } from "@/lib/auth/get-user-fast";
import { dbErrorResponse } from "@/lib/security/db-error";

export async function GET() {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("journal_entries")
    .select("id, content, created_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) return dbErrorResponse(error, "GET /api/journal");
  return Response.json({ entries: data || [] });
}

export async function POST(request) {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const { content } = await request.json();
  if (!content?.trim()) return Response.json({ error: "Content is required" }, { status: 400 });

  const { data, error } = await supabase
    .from("journal_entries")
    .insert({ user_id: user.id, content: content.trim() })
    .select("id, content, created_at")
    .single();

  if (error) return dbErrorResponse(error, "POST /api/journal");
  return Response.json({ entry: data });
}

export async function DELETE(request) {
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  // Xoá mềm — hoàn tác qua POST /api/journal/restore
  const { error } = await supabase
    .from("journal_entries")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return dbErrorResponse(error, "DELETE /api/journal");
  return Response.json({ success: true, ids: [id] });
}
