import nodemailer from "nodemailer";
import { render } from "@react-email/render";
import DailyWordEmail from "@/lib/email/templates/DailyWordEmail";
import { unsubscribeHeaders } from "@/lib/email/unsubscribe";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
  // Mặc định nodemailer chờ tới 2 phút kết nối / 10 phút socket — một lượt
  // cron email dừng vì Gmail treo (NFR C4)
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
});

// userId: để ký link huỷ một chạm (RFC 8058). Thiếu userId/EMAIL_UNSUB_SECRET
// → không gắn List-Unsubscribe (link /profile cũ cần đăng nhập, sai RFC 8058).
export async function sendDailyWordEmail({ to, userId = null, userName, words = [], journal = null }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    || "http://localhost:3000";

  const html = await render(
    DailyWordEmail({ userName, words, journal, appUrl })
  );

  const subject = words.length > 0
    ? `🌈 ${words.map(w => w.word).join(" · ")}`
    : "🌈 Ghi chú hôm nay từ Wordly";

  try {

    const info = await transporter.sendMail({
      from: `"Wordly" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
      headers: {
        ...unsubscribeHeaders({ appUrl, userId, kind: "daily", secret: process.env.EMAIL_UNSUB_SECRET }),
        "X-Mailer": "Wordly",
      },
    });

    return { success: true, id: info.messageId };
  } catch (err) {
    console.error("Send email error:", err);
    return { success: false, error: err.message };
  }
}
