import { getUserFast } from "@/lib/auth/get-user-fast";
import { createClient } from "@/lib/supabase/server";
import { createSharedClient } from "@/lib/supabase/shared";
import { callGroq } from "@/lib/ai/ai-models";
import { checkRateLimitDb, firstBlockedLimit } from "@/lib/security/rate-limit-db";
import { rateLimitResponse } from "@/lib/security/rate-limit";
import { titleTranscript } from "@/lib/security/request-limits";
import { dbErrorResponse } from "@/lib/security/db-error";


const TITLE_PROMPT = `Summarize the following conversation opener into a short chat title, 3-6 words, no quotes, no trailing punctuation, no emoji. Just the title text, nothing else.`;

export async function POST(request, { params }) {
  // Next 16: params là Promise — phải await, nếu không params.id là
  // undefined và query filter sai (bug đã tồn tại từ trước).
  const { id } = await params;
  const user = await getUserFast();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  // Mỗi phiên chỉ đặt tiêu đề một lần — 10/phút, 100/ngày là dư cho người thật.
  const shared = createSharedClient();
  const blocked = await firstBlockedLimit([
    () => checkRateLimitDb({ supabase: shared, scope: "practice-title-min", clientKey: user.id, limit: 10, windowMs: 60_000 }),
    () => checkRateLimitDb({ supabase: shared, scope: "practice-title-day", clientKey: user.id, limit: 100, windowMs: 86_400_000 }),
  ]);
  if (blocked) return rateLimitResponse(blocked);

  const { messages } = await request.json().catch(() => ({}));
  const parsed = titleTranscript(messages);
  if (parsed.error) return Response.json({ error: parsed.error }, { status: 400 });
  const { transcript } = parsed;

  const { res } = await callGroq("fast", {
      messages: [
        { role: "system", content: TITLE_PROMPT },
        { role: "user", content: transcript },
      ],
    temperature: 0.5,
    max_tokens: 20,
  });

  if (!res.ok) return Response.json({ error: "Title generation failed" }, { status: 500 });

  const data = await res.json();
  const title = (data.choices?.[0]?.message?.content || "").trim().replace(/^["']|["']$/g, "");
  if (!title) return Response.json({ error: "Empty title" }, { status: 500 });

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("practice_sessions")
    .update({ title })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, title")
    .single();

  if (error) return dbErrorResponse(error, "POST /api/practice/sessions/[id]/title");
  return Response.json({ session: updated });
}
