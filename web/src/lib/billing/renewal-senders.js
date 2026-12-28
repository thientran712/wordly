// Bên gửi thật cho nhắc gia hạn (renewal-reminder.js): email qua Resend (như
// báo cáo hằng ngày), push qua FCM (như nhắc ôn). Thiếu cấu hình → null (bỏ
// kênh đó, kênh kia vẫn chạy).
import { sendFcmMessage, isDeadToken } from "../push/fcm-client.js";
import { createGoogleTokenProvider } from "../push/google-access-token.js";
import { TIMEOUTS, withTimeout } from "../net/fetch-timeout.js";


const FROM = "Wordly <noreply@wordly.skillproof.work>";

// Access token FCM sống 1 giờ — giữ giữa các lượt cron trong cùng container.
let sharedProvider = null;

export function renewalSenders({ env = process.env, fcmConfig, fetchImpl = fetch, tokenProvider, sendFcm = sendFcmMessage }) {
  const sendEmail = env.RESEND_API_KEY
    ? async ({ to, subject, text, html }) => {
      try {
        const res = await fetchImpl("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: FROM, to: [to], subject, text, html }),
          signal: withTimeout(TIMEOUTS.external),
        });
        if (res.ok) return { ok: true };
        const detail = await res.text().catch(() => "");
        return { ok: false, error: `Resend ${res.status} ${detail.slice(0, 120)}`.trim() };
      } catch (e) {
        return { ok: false, error: `Resend ${e.message}` };
      }
    }
    : null;

  let sendPush = null;
  if (fcmConfig) {
    const provider = tokenProvider ?? (sharedProvider ??= createGoogleTokenProvider({ serviceAccount: fcmConfig.serviceAccount }));
    sendPush = async (message) => {
      let accessToken;
      try {
        accessToken = await provider.get();
      } catch {
        return { ok: false, code: "TOKEN" };
      }
      const r = await sendFcm({ projectId: fcmConfig.projectId, accessToken, message });
      if (r.ok) return { ok: true };
      return { ok: false, dead: isDeadToken(r), code: r.code };
    };
  }
  return { sendEmail, sendPush };
}
