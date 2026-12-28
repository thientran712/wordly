// Huỷ nhận email một chạm (RFC 8058, yêu cầu người gửi số lượng lớn của
// Gmail/Yahoo). Header List-Unsubscribe trỏ tới URL CÔNG KHAI
// /api/email/unsubscribe?t=<token> nhận POST "List-Unsubscribe=One-Click" —
// không cần đăng nhập. Token = "<base64url(user_id:loại)>.<HMAC-SHA256>" ký
// bằng EMAIL_UNSUB_SECRET; không hết hạn (link trong email cũ vẫn phải chạy).
// Thiếu secret → không gắn header (email vẫn gửi như trước).
import { createHmac, timingSafeEqual } from "node:crypto";

/** Loại email huỷ được → cách tắt. Thêm loại mới: thêm ở đây + applyUnsubscribe. */
export const UNSUB_KINDS = ["daily"];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;

const sign = (secret, payload) => createHmac("sha256", secret).update(`wordly-unsub:${payload}`).digest("base64url");

export function signUnsubToken({ userId, kind, secret }) {
  if (!secret) throw new Error("thiếu EMAIL_UNSUB_SECRET");
  if (!UUID_RE.test(String(userId))) throw new Error("user_id không hợp lệ");
  if (!UNSUB_KINDS.includes(kind)) throw new Error(`loại email lạ: ${kind}`);
  const payload = Buffer.from(`${userId}:${kind}`).toString("base64url");
  return `${payload}.${sign(secret, payload)}`;
}

/** → { userId, kind } hoặc null (sai chữ ký / rác). So sánh timing-safe. */
export function verifyUnsubToken(token, secret) {
  if (!secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !B64URL_RE.test(parts[0]) || !B64URL_RE.test(parts[1])) return null;
  const expected = Buffer.from(sign(secret, parts[0]));
  const given = Buffer.from(parts[1]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const [userId, kind, ...rest] = Buffer.from(parts[0], "base64url").toString("utf8").split(":");
  if (rest.length || !UUID_RE.test(userId) || !UNSUB_KINDS.includes(kind)) return null;
  return { userId, kind };
}

/** Header cho nodemailer/Resend. Thiếu secret hoặc user → {} (không gắn). */
export function unsubscribeHeaders({ appUrl, userId, kind, secret }) {
  if (!secret || !userId) return {};
  let t;
  try {
    t = signUnsubToken({ userId, kind, secret });
  } catch {
    return {}; // không được làm hỏng việc gửi email
  }
  return {
    "List-Unsubscribe": `<${String(appUrl).replace(/\/$/, "")}/api/email/unsubscribe?t=${t}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

/** Tắt đúng loại email cho user trong token. supabase = service role (không có phiên). */
export async function applyUnsubscribe(supabase, { userId, kind }) {
  if (kind !== "daily") return { ok: false, error: `loại email lạ: ${kind}` };
  const { error } = await supabase
    .from("email_preferences")
    .update({ enabled: false, updated_at: new Date().toISOString() })
    .eq("user_id", userId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const MESSAGES = {
  confirm: ["Huỷ nhận email từ Wordly?", "Bạn sẽ không nhận email từ vựng hằng ngày nữa. Có thể bật lại trong trang Cá nhân."],
  done: ["Đã huỷ nhận email", "Bạn sẽ không nhận email từ vựng hằng ngày nữa. Có thể bật lại trong trang Cá nhân."],
  invalid: ["Liên kết không hợp lệ", "Liên kết huỷ nhận email không hợp lệ hoặc đã bị sửa. Bạn có thể tắt email trong trang Cá nhân."],
  error: ["Chưa huỷ được", "Có lỗi khi lưu lựa chọn của bạn, vui lòng thử lại sau ít phút."],
};

/** Trang HTML tối giản (không cần JS). GET chỉ hiện nút — POST mới huỷ (máy quét link không tự huỷ). */
export function unsubscribePage({ state, actionUrl = "" }) {
  const [title, body] = MESSAGES[state] || MESSAGES.invalid;
  const form = state === "confirm"
    ? `<form method="post" action="${escapeHtml(actionUrl)}"><button type="submit" style="background:#ff9600;color:#fff;border:0;font-weight:700;padding:12px 22px;border-radius:12px;font-size:15px;cursor:pointer">Huỷ nhận email</button></form>`
    : "";
  return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} — Wordly</title></head>
<body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:48px 24px;color:#1f2937">
<h1 style="font-size:22px">${escapeHtml(title)}</h1>
<p style="font-size:15px;line-height:1.6">${escapeHtml(body)}</p>
${form}
</body></html>`;
}
