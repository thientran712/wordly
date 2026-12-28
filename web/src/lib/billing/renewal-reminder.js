// Nhắc gia hạn Wordly Pro mua trên WEB (chuyển khoản SePay — không tự trừ
// tiền). Gói Apple tự gia hạn thì Apple lo, không nhắc. Chủ dự án duyệt 28/12/2026.
//  - Server: cron 5 phút (/api/cron/send-emails) gửi email + push MỘT lần mỗi
//    kỳ hạn, trong 3 ngày trước khi hết.
//  - Web + app: renewalNotice → thanh nhắc / dòng "Pro hết hạn dd/mm".
// Logic thuần + supabase/sender tiêm vào → test được không cần DB/Resend/FCM.
import { isPro, effectiveExpiry } from "./plan.js";

export const RENEWAL_WINDOW_DAYS = 3;
const DAY_MS = 86_400_000;
const VN_OFFSET_MS = 7 * 3_600_000; // Việt Nam không đổi giờ mùa hè
const PUSH_EXPIRY_SECONDS = 86_400; // máy tắt cả ngày thì thôi — email vẫn tới

const ms = (v) => new Date(v).getTime();
const vnDay = (t) => Math.floor((t + VN_OFFSET_MS) / DAY_MS);

/** dd/MM/yyyy giờ Việt Nam. */
function vnDate(iso) {
  const d = new Date(ms(iso) + VN_OFFSET_MS);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** Số ngày lịch (giờ VN) từ hôm nay tới ngày hết hạn: 0 = hôm nay. */
function daysLeft(expiresAt, now) {
  return Math.max(0, vnDay(ms(expiresAt)) - vnDay(now.getTime()));
}

function inWindow(expiresAt, now) {
  const t = ms(expiresAt);
  return t > now.getTime() && t <= now.getTime() + RENEWAL_WINDOW_DAYS * DAY_MS;
}

/**
 * Gói Apple/gift có che phủ hạn web không (khi đó mergeWebPro trả về gói
 * Apple/gift, người dùng không mất Pro lúc web hết). Bản SQL: điều kiện
 * NOT EXISTS trong due_web_pro_reminders (migration 20261228000100) — sửa cả hai.
 */
function coveredByEntitlement(entitlement, webExpiresAt, now) {
  if (!entitlement || !isPro(entitlement, now)) return false;
  if (entitlement.source === "gift" && entitlement.expires_at == null) return true;
  if (entitlement.source === "app_store" && entitlement.auto_renew !== false) return true;
  const own = effectiveExpiry(entitlement);
  return Boolean(own && ms(own) >= ms(webExpiresAt));
}

/** Server: người này có cần nhắc gia hạn không (bản JS của due_web_pro_reminders). */
export function needsRenewalReminder({ webPro, entitlement = null, now = new Date() }) {
  if (!webPro?.expires_at || !inWindow(webPro.expires_at, now)) return false;
  return !coveredByEntitlement(entitlement, webPro.expires_at, now);
}

/**
 * Web + app: từ GET /api/billing/status. source 'web' chỉ xuất hiện khi gói
 * web là nguồn Pro thực sự (mergeWebPro) → đúng người cần nhắc.
 */
export function renewalNotice(status, now = new Date()) {
  if (!status?.pro || status.source !== "web" || !status.expires_at) return null;
  if (!inWindow(status.expires_at, now)) return null;
  return { date: vnDate(status.expires_at), daysLeft: daysLeft(status.expires_at, now) };
}

function whenWords(n) {
  if (n === 0) return "hôm nay";
  if (n === 1) return "ngày mai";
  return `sau ${n} ngày`;
}
const whenText = (expiresAt, now) => whenWords(daysLeft(expiresAt, now));

/** Chữ thanh nhắc trên web (trang chủ, Cá nhân). Không dùng trong app iPhone. */
export function renewalNoticeText(notice) {
  if (!notice) return null;
  return `Hết hạn ${whenWords(notice.daysLeft)} (${notice.date.slice(0, 5)}) — gói web không tự gia hạn`;
}

/**
 * Lời nhắc push. Hiện trong app iPhone → KHÔNG nhắc chuyển khoản / web (App
 * Store 3.1.1 cấm hướng người dùng ra thanh toán ngoài).
 */
export function renewalCopy({ expiresAt, now = new Date() }) {
  return {
    title: "Wordly Pro sắp hết hạn",
    body: `Gói Pro của bạn hết hạn ${whenText(expiresAt, now)} (${vnDate(expiresAt).slice(0, 5)}). Gia hạn để tiếp tục học không giới hạn nhé!`,
  };
}

const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Email nhắc gia hạn (giao dịch, một lần mỗi kỳ) — có link /pro trên web. */
export function renewalEmail({ expiresAt, appUrl, name = null, now = new Date() }) {
  const date = vnDate(expiresAt);
  const link = `${appUrl.replace(/\/$/, "")}/pro`;
  const hello = name ? `Chào ${name},` : "Chào bạn,";
  const line = `Gói Wordly Pro bạn mua trên website hết hạn ${whenText(expiresAt, now)} (${date}). Gói này không tự gia hạn — gia hạn trước ngày đó để không bị gián đoạn: lưu từ, dịch câu/ảnh/giọng nói và tra từ điển không giới hạn.`;
  const text = `${hello}\n\n${line}\n\nGia hạn: ${link}\n\nThời gian mới được cộng nối tiếp, không mất ngày nào còn lại.\n\n— Wordly`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1f2937">
<p style="font-size:16px">${escapeHtml(hello)}</p>
<p style="font-size:15px;line-height:1.6">${escapeHtml(line)}</p>
<p style="margin:28px 0"><a href="${escapeHtml(link)}" style="background:#ff9600;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:12px;display:inline-block">Gia hạn Wordly Pro</a></p>
<p style="font-size:13px;color:#6b7280">Thời gian mới được cộng nối tiếp, không mất ngày nào còn lại.</p>
<p style="font-size:13px;color:#6b7280">— Wordly</p>
</div>`;
  return { subject: `Wordly Pro hết hạn ngày ${date}`, text, html };
}

/** Message FCM HTTP v1 (iOS). Link wordly://pro → app mở tab Cá nhân. */
export function buildRenewalPush({ token, copy, now = new Date() }) {
  return {
    token,
    data: { link: "wordly://pro" },
    apns: {
      headers: {
        "apns-push-type": "alert",
        "apns-priority": "10",
        "apns-expiration": String(Math.floor(now.getTime() / 1000) + PUSH_EXPIRY_SECONDS),
      },
      payload: { aps: { alert: { title: copy.title, body: copy.body }, sound: "default", "thread-id": "wordly-pro" } },
    },
  };
}

/**
 * Một lượt cron. Mỗi (user, mốc hạn) GIÀNH QUYỀN bằng INSERT web_pro_reminders
 * (khoá chính) trước khi gửi → chạy chồng không gửi đôi; gia hạn xong mốc mới
 * → kỳ sau lại được nhắc. deps:
 *  - sendEmail({ to, subject, text, html }) → { ok, error? }
 *  - sendPush(message) → { ok, dead?, code? } | sendPush null = push tắt
 */
export async function runRenewalReminders(supabase, { now = new Date(), appUrl, sendEmail, sendPush }) {
  const { data: due, error } = await supabase.rpc("due_web_pro_reminders", { p_now: now.toISOString(), p_days: RENEWAL_WINDOW_DAYS });
  if (error) throw new Error(`due_web_pro_reminders: ${error.message}`);
  const stats = { due: due.length, sent: 0, failed: 0, skipped: 0, claimed_elsewhere: 0, tokens_removed: 0 };

  for (const r of due) {
    const claim = await supabase.from("web_pro_reminders").insert({ user_id: r.user_id, expires_at: r.expires_at });
    if (claim.error) {
      if (claim.error.code === "23505") { stats.claimed_elsewhere++; continue; }
      throw new Error(`web_pro_reminders claim: ${claim.error.message}`);
    }
    const errors = [];

    let emailOk = null;
    if (r.email && sendEmail) {
      const res = await sendEmail({ to: r.email, ...renewalEmail({ expiresAt: r.expires_at, appUrl, name: r.name, now }) });
      emailOk = Boolean(res?.ok);
      if (!emailOk) errors.push(`email: ${res?.error ?? "lỗi"}`);
    }

    let pushed = 0;
    let tried = 0;
    if (sendPush) {
      const { data: devices } = await supabase.from("push_devices").select("id, token").eq("user_id", r.user_id);
      const copy = renewalCopy({ expiresAt: r.expires_at, now });
      for (const d of devices ?? []) {
        tried++;
        const res = await sendPush(buildRenewalPush({ token: d.token, copy, now }));
        if (res?.ok) { pushed++; continue; }
        if (res?.dead) {
          await supabase.from("push_devices").delete().eq("id", d.id);
          stats.tokens_removed++;
        } else {
          errors.push(`push: ${res?.code ?? "lỗi"}`);
        }
      }
    }

    const status = emailOk || pushed > 0 ? "sent" : emailOk === null && tried === 0 ? "skipped" : "failed";
    stats[status === "sent" ? "sent" : status === "skipped" ? "skipped" : "failed"]++;
    await supabase.from("web_pro_reminders")
      .update({ status, email_ok: emailOk, push_devices: pushed, error: status === "sent" ? null : errors.join("; ").slice(0, 500) || null })
      .eq("user_id", r.user_id).eq("expires_at", r.expires_at);
  }
  return stats;
}
