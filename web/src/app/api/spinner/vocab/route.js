import { createSharedClient } from "@/lib/supabase/shared";
import { dbErrorResponse } from "@/lib/security/db-error";

// Public — same reasoning as /api/spinner/topics.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const language = searchParams.get("language") || "en";

  const admin = createSharedClient();
  const { data, error } = await admin
    .from("spinner_vocab")
    .select("id, word, pos, definition, sentence, angle, difficulty, language")
    .eq("language", language);

  if (error) return dbErrorResponse(error, "GET /api/spinner/vocab");
  return Response.json({ words: data || [] });
}
