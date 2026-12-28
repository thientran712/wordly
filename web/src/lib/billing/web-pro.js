// Wordly Pro mua trên website, trả bằng VietQR, xác nhận qua webhook SePay
// (spec 2026-12-03 §2). Logic thuần — route chỉ nối DB vào đây.
import { parseSepay, extractRefCodes, apikeyMatches, newRefCode, sepayRejectFields } from "./sepay.js";
import { hasActiveSubscription } from "./plan.js";

export const PLAN_MONTHS = Object.freeze({ month: 1, year: 12 });
export const ORDER_TTL_MS = 30 * 60_000;
// Một lần gửi của SePay dưới 1 KB.
export const SEPAY_MAX_BODY = 16 * 1024;

const price = (v, fallback) => {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/**
 * Giá mặc định = giá App Store (29.000đ / 249.000đ). ready = đủ cấu hình để bán.
 * `prices` CHỈ để hiển thị trên /pro; giá thật của đơn nằm ở bảng
 * web_pro_prices (migration 20261228000200) — đổi giá thì sửa cả hai.
 */
export function webProConfig(env = process.env) {
  const c = {
    prices: { month: price(env.WEB_PRO_PRICE_MONTH, 29000), year: price(env.WEB_PRO_PRICE_YEAR, 249000) },
    key: env.SEPAY_WEBHOOK_KEY || "",
    bank: env.SEPAY_BANK || "",
    accountNumber: env.SEPAY_ACCOUNT_NUMBER || "",
    accountName: env.SEPAY_ACCOUNT_NAME || "",
    // VietinBank qua SePay chỉ báo giao dịch có nội dung BẮT ĐẦU bằng "SEVQR"
    // (ghi trên trang tài khoản my.sepay.vn). Ngân hàng khác: đặt chuỗi rỗng.
    contentPrefix: env.SEPAY_CONTENT_PREFIX ?? "SEVQR",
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

/** Nội dung chuyển khoản: "SEVQR WDLxxxxxxxx" (≤ 25 ký tự — giới hạn VietQR). */
export function transferContent(ref, prefix = "SEVQR") {
  return prefix ? `${prefix} ${ref}` : ref;
}

/** Ảnh VietQR do SePay tạo (số tiền + nội dung điền sẵn). */
export function sepayQrUrl({ bank, accountNumber, amount, ref }) {
  const q = new URLSearchParams({ acc: accountNumber, bank, amount: String(amount), des: ref });
  return `https://qr.sepay.vn/img?${q}`;
}

/** Hình trả về của POST /api/billing/web-orders và GET .../[id]. */
export function orderBody(order, config) {
  const content = transferContent(order.ref_code, config.contentPrefix);
  return {
    order: {
      id: order.id,
      plan: order.plan,
      amount: order.amount,
      ref_code: order.ref_code,
      transfer_content: content,
      status: order.status,
      created_at: order.created_at,
      paid_at: order.paid_at ?? null,
      expires_at: new Date(new Date(order.created_at).getTime() + ORDER_TTL_MS).toISOString(),
    },
    qr: {
      url: sepayQrUrl({ bank: config.bank, accountNumber: config.accountNumber, amount: order.amount, ref: content }),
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
export async function handleSepayWebhook({ authorization, rawBody }, { key, accountNumber, apply, log = (m) => console.log(m) }) {
  // Log chỉ ghi lý do + id SePay + tên trường: không nội dung CK, số TK, khoá.
  if (!apikeyMatches(authorization, key)) { log("[sepay] rejected 401 bad_apikey"); return answer(401); }
  const bytes = Buffer.byteLength(rawBody ?? "", "utf8");
  if (bytes > SEPAY_MAX_BODY) { log(`[sepay] rejected 413 bytes=${bytes}`); return answer(413); }
  let json;
  try {
    json = JSON.parse(rawBody);
  } catch {
    log("[sepay] rejected 400 invalid_json");
    return answer(400);
  }
  const t = parseSepay(json);
  if (!t) {
    const id = json && typeof json === "object" && /^\d{1,15}$/.test(String(json.id ?? "")) ? ` id=${json.id}` : "";
    log(`[sepay] rejected 400 fields=${sepayRejectFields(json).join(",")}${id}`);
    return answer(400);
  }
  if (t.direction !== "in") { log(`[sepay] ignored ${t.id} outgoing`); return answer(200); }
  const [ref] = extractRefCodes(t.content);
  if (!ref) { log(`[sepay] ignored ${t.id} no_wdl_code`); return answer(200); }

  const accountOk = !(accountNumber && t.accountNumber && t.accountNumber !== accountNumber);
  const result = await apply({
    p_sepay_id: t.id, p_ref: ref, p_amount: t.amount, p_account_ok: accountOk, p_transacted_at: t.transactedAt.toISOString(),
  });
  log(`[sepay] ${t.id} ${result}`);
  return answer(200);
}

/** Đọc body tối đa max+1 byte — body quá lớn không bao giờ bị giữ cả vào bộ nhớ. */
export async function readBodyCapped(stream, max) {
  if (!stream) return "";
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return Buffer.concat(chunks).subarray(0, max + 1).toString("utf8");
}

/**
 * POST /api/billing/web-orders. `create(args)` = rpc create_web_pro_order bằng
 * client NGƯỜI DÙNG (đơn gắn auth.uid()). Giá do hàm SQL tra bảng
 * web_pro_prices — người gọi không truyền được số tiền. Đang có gói Apple tự gia hạn → không bán thêm (trả tiền hai lần).
 */
export async function startWebOrder({ plan, config, entitlement, create }) {
  if (!config.ready) return { status: 503, body: { error: "Thanh toán trên web chưa mở. Thử lại sau nhé." } };
  if (!Object.hasOwn(PLAN_MONTHS, plan)) return { status: 400, body: { error: "Gói không hợp lệ" } };
  if (hasActiveSubscription(entitlement)) {
    return {
      status: 409,
      body: { error: "Bạn đang dùng Wordly Pro tự gia hạn qua Apple. Đổi hoặc huỷ gói trong app iPhone.", code: "apple_subscription_active" },
    };
  }
  for (let attempt = 0; ; attempt++) {
    try {
      // Giá do hàm SQL tự tra bảng web_pro_prices (NFR A1) — không gửi số tiền.
      const order = await create({ p_plan: plan, p_ref: newRefCode() });
      return { status: 201, body: orderBody(order, config) };
    } catch (e) {
      if (e?.code === "23505" && attempt === 0) continue; // trùng mã WDL (rất hiếm) → mã mới
      throw e;
    }
  }
}
