import nodemailer from "nodemailer";
import { render } from "@react-email/render";
import DailyWordEmail from "@/lib/email/templates/DailyWordEmail";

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

export async function sendDailyWordEmail({ to, userName, words = [], journal = null }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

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
        "List-Unsubscribe": `<${appUrl}/profile>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        "X-Mailer": "Wordly",
      },
    });

    return { success: true, id: info.messageId };
  } catch (err) {
    console.error("Send email error:", err);
    return { success: false, error: err.message };
  }
}
