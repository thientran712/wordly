// Huỷ nhận email một chạm (RFC 8058) — xem src/lib/email/unsubscribe.js.
// CÔNG KHAI (PUBLIC_API_PATHS): người nhận bấm từ hộp thư, không có phiên.
//  - GET: trang xác nhận có nút — KHÔNG huỷ (máy quét link/antivirus mở GET).
//  - POST: Gmail/Yahoo gửi "List-Unsubscribe=One-Click", hoặc nút trên trang.
// Quyền duy nhất là token HMAC (EMAIL_UNSUB_SECRET) → service role chỉ tắt
// email_preferences của đúng user_id trong token đã kiểm.
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyUnsubToken, applyUnsubscribe, unsubscribePage } from "@/lib/email/unsubscribe";

const html = (state, status = 200, actionUrl) =>
  new Response(unsubscribePage({ state, actionUrl }), {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });

function tokenFrom(request) {
  const t = new URL(request.url).searchParams.get("t");
  return { t, claim: verifyUnsubToken(t, process.env.EMAIL_UNSUB_SECRET) };
}

export async function GET(request) {
  const { t, claim } = tokenFrom(request);
  if (!claim) return html("invalid", 400);
  return html("confirm", 200, `/api/email/unsubscribe?t=${encodeURIComponent(t)}`);
}

export async function POST(request) {
  const { claim } = tokenFrom(request);
  if (!claim) return html("invalid", 400);
  const res = await applyUnsubscribe(createAdminClient(), claim);
  if (!res.ok) {
    console.error(`[email-unsubscribe] lỗi kind=${claim.kind}: ${res.error}`);
    return html("error", 500);
  }
  return html("done");
}
