import { createSharedClient } from "@/lib/supabase/shared";
import { dbErrorResponse } from "@/lib/security/db-error";

// Public — same reasoning as /api/spinner/topics.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "behavioral";

  const admin = createSharedClient();
  const { data, error } = await admin
    .from("spinner_interview_questions")
    .select("id, text, framework, category")
    .eq("category", category);

  if (error) return dbErrorResponse(error, "GET /api/spinner/interview");
  return Response.json({ questions: data || [] });
}
