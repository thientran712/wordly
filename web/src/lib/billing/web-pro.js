// Wordly Pro mua trên website, trả bằng VietQR, xác nhận qua webhook SePay
// (spec 2026-12-03 §2). Logic thuần — route chỉ nối DB vào đây.
import { parseSepay, extractRefCodes, apikeyMatches } from "./sepay.js";

export const PLAN_MONTHS = Object.freeze({ month: 1, year: 12 });
export const ORDER_TTL_MS = 30 * 60_000;
// Một lần gửi của SePay dưới 1 KB.
export const SEPAY_MAX_BODY = 16 * 1024;

const price = (v, fallback) => {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** Giá mặc định = giá App Store (29.000đ / 249.000đ). ready = đủ cấu hình để bán. */
export function webProConfig(env = process.env) {
  const c = {
    prices: { month: price(env.WEB_PRO_PRICE_MONTH, 29000), year: price(env.WEB_PRO_PRICE_YEAR, 249000) },
    key: env.SEPAY_WEBHOOK_KEY || "",
    bank: env.SEPAY_BANK || "",
    accountNumber: env.SEPAY_ACCOUNT_NUMBER || "",
    accountName: env.SEPAY_ACCOUNT_NAME || "",
  };
  return { ...c, ready: Boolean(c.key && c.bank && c.accountNumber && c.accountName) };
}

/** Bản JS của phép cộng hạn trong apply_sepay_transfer (SQL) — sửa cả hai. */
export function extendWebPro(currentExpiresAt, plan, now = new Date()) {
  const cur = currentExpiresAt ? new Date(currentExpiresAt) : null;
  const base = cur && cur > now ? cur : now;
  const d = new Date(base);
  d.setUTCMonth(d.getUTCMonth() + PLAN_MONTHS[plan]);
  return d;
}

/** Ảnh VietQR do SePay tạo (số tiền + nội dung điền sẵn). */
export function sepayQrUrl({ bank, accountNumber, amount, ref }) {
  const q = new URLSearchParams({ acc: accountNumber, bank, amount: String(amount), des: ref });
  return `https://qr.sepay.vn/img?${q}`;
}

/** Hình trả về của POST /api/billing/web-orders và GET .../[id]. */
export function orderBody(order, config) {
  return {
    order: {
      id: order.id,
      plan: order.plan,
      amount: order.amount,
      ref_code: order.ref_code,
      status: order.status,
      created_at: order.created_at,
      paid_at: order.paid_at ?? null,
      expires_at: new Date(new Date(order.created_at).getTime() + ORDER_TTL_MS).toISOString(),
    },
    qr: {
      url: sepayQrUrl({ bank: config.bank, accountNumber: config.accountNumber, amount: order.amount, ref: order.ref_code }),
      bank: config.bank,
      account_number: config.accountNumber,
      account_name: config.accountName,
    },
  };
}

const answer = (status) => ({ status, body: { success: status === 200 } });

/**
 * Một lần SePay gửi. Thứ tự: khoá (401, trước mọi thứ) → cỡ (413) → JSON (400)
 * → bỏ qua tiền ra và giao dịch không có mã WDL (tài khoản dùng chung với
 * Classora: không ghi gì) → `apply` (hàm SQL apply_sepay_transfer). Lỗi DB ném
 * ra: route trả 500 để SePay gửi lại; sepay_id UNIQUE chặn tính hai lần.
 */
export async function handleSepayWebhook({ authorization, rawBody }, { key, accountNumber, apply }) {
  if (!apikeyMatches(authorization, key)) return answer(401);
  if (Buffer.byteLength(rawBody ?? "", "utf8") > SEPAY_MAX_BODY) return answer(413);
  let json;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return answer(400);
  }
  const t = parseSepay(json);
  if (!t) return answer(400);
  if (t.direction !== "in") return answer(200);
  const [ref] = extractRefCodes(t.content);
  if (!ref) return answer(200);

  const accountOk = !(accountNumber && t.accountNumber && t.accountNumber !== accountNumber);
  const result = await apply({
    p_sepay_id: t.id, p_ref: ref, p_amount: t.amount, p_account_ok: accountOk, p_transacted_at: t.transactedAt.toISOString(),
  });
  // Chỉ id + kết quả: không log nội dung chuyển khoản / số tài khoản
  console.log(`[sepay] ${t.id} ${result}`);
  return answer(200);
}
