import { createSharedClient } from "@/lib/supabase/shared";
import { dbErrorResponse } from "@/lib/security/db-error";

// Public — matches /api/words* and /api/translate*, guests can browse and
// spin without an account. Only spin-history/preferences require login.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const language = searchParams.get("language") || "en";

  const admin = createSharedClient();

  // PostgREST caps a single request at 1000 rows — spinner_topics has ~2100,
  // so page through it (same pattern as /api/words/by-topic).
  let topics = [];
  let from = 0;
  while (true) {
    const { data, error } = await admin
      .from("spinner_topics")
      .select("id, text, difficulty, category, language")
      .eq("language", language)
      .range(from, from + 999);

    if (error) return dbErrorResponse(error, "GET /api/spinner/topics");
    if (!data || data.length === 0) break;
    topics = topics.concat(data);
    if (data.length < 1000) break;
    from += 1000;
  }

  return Response.json({ topics });
}
