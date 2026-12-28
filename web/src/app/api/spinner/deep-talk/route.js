import { createSharedClient } from "@/lib/supabase/shared";
import { dbErrorResponse } from "@/lib/security/db-error";

// Public — matches /api/words* and /api/translate*, guests can browse and
// spin without an account.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  const admin = createSharedClient();
  let query = admin.from("spinner_deep_talk").select("id, text, category");
  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) return dbErrorResponse(error, "GET /api/spinner/deep-talk");
  return Response.json({ questions: data || [] });
}
