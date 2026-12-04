// Webhook SePay (https://docs.sepay.vn) — logic thuần, port từ Classora
// (packages/core/src/fees/sepay.ts, ref-code.ts). Spec 2026-12-03 §2.
import { timingSafeEqual } from "node:crypto";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;

function toId(v) {
  if (typeof v === "number" && Number.isSafeInteger(v) && v >= 0) return v;
  if (typeof v === "string" && /^\d{1,15}$/.test(v)) return Number(v);
  return null;
}

/** transactionDate là giờ Việt Nam (UTC+7); ngày/giờ không tồn tại → null. */
function vnDate(s) {
  const m = DATE_RE.exec(String(s ?? ""));
  if (!m) return null;
  const [y, mo, d, h, mi, se] = m.slice(1).map(Number);
  if (h > 23 || mi > 59 || se > 59) return null;
  const t = new Date(Date.UTC(y, mo - 1, d, h - 7, mi, se));
  const back = new Date(t.getTime() + 7 * 3_600_000);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return t;
}

/** Giao dịch hợp lệ hoặc null (webhook trả 400). Trường lạ bỏ qua. */
export function parseSepay(body) {
  if (!body || typeof body !== "object") return null;
  const id = toId(body.id);
  const amount = body.transferAmount;
  const transactedAt = vnDate(body.transactionDate);
  if (id === null || !Number.isInteger(amount) || amount < 1 || !transactedAt) return null;
  if (body.transferType !== "in" && body.transferType !== "out") return null;
  return {
    id,
    amount,
    direction: body.transferType,
    content: String(body.content ?? "").slice(0, 1000),
    accountNumber: body.accountNumber == null ? null : String(body.accountNumber).slice(0, 40),
    transactedAt,
  };
}

export const REF_PREFIX = "WDL";
// Không 0, 1, I, O: không nhầm khi đọc trên màn hình hay gõ tay.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const defaultRand = (n) => crypto.getRandomValues(new Uint8Array(n));

/** WDL + 8 ký tự. 32 ký hiệu chia hết 256 nên byte % 32 không lệch. */
export function newRefCode(rand = defaultRand) {
  const bytes = rand(8);
  let out = REF_PREFIX;
  for (let i = 0; i < 8; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/** Mã WDL trong nội dung chuyển khoản (ngân hàng có thể đổi hoa/thường, chèn dấu cách). */
export function extractRefCodes(content) {
  const norm = String(content ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return [...new Set(norm.match(/WDL[2-9A-HJ-NP-Z]{8}/g) ?? [])];
}

/** `Authorization: Apikey <khoá>` — so sánh thời gian hằng; chưa cấu hình khoá → false. */
export function apikeyMatches(header, key) {
  if (!key) return false;
  const m = /^apikey\s+(.+)$/i.exec(String(header ?? "").trim());
  if (!m) return false;
  const a = Buffer.from(m[1].trim());
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
