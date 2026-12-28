// Gửi email báo cáo sáng qua Resend, IDEMPOTENT theo ngày (NFR 28/12/2026).
//
// Trước đây chạy lại cron / gọi tay cùng ngày = gửi email lần 2. Giờ mỗi
// ngày (giờ VN) một Idempotency-Key; Resend giữ key 24 h:
//   • cùng key + cùng nội dung → trả lại kết quả cũ, KHÔNG gửi lại
//   • cùng key + nội dung khác (số liệu đổi) → 409 invalid_idempotent_request
//   • cùng key đang gửi dở → 409 concurrent_idempotent_requests
// Cả hai 409 đều nghĩa là "hôm nay đã gửi / đang gửi" → không phải lỗi.
import { TIMEOUTS, withTimeout } from "../net/fetch-timeout.js";

/** YYYY-MM-DD theo giờ Việt Nam (UTC+7, không có giờ mùa hè). */
export function reportDateVN(now = new Date()) {
  return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

export async function sendDailyReportEmail({ apiKey, from, to, subject, text, html, now = new Date(), fetchImpl = fetch }) {
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `wordly-daily-report/${reportDateVN(now)}`,
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
    signal: withTimeout(TIMEOUTS.external),
  });
  if (res.ok) return { sent: true };
  if (res.status === 409) return { duplicate: true };
  const detail = await res.text().catch(() => "");
  return { error: detail.slice(0, 200), status: res.status };
}
