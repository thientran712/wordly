// Chặn theo gói ở các route có giới hạn (spec 2026-10-16 §1, §3, §8).
//
// Mọi truy cập DB đi qua `deps` (tiêm vào) để test được mọi nhánh không cần
// Supabase — bản thật: createBillingDeps() trong ./store.js.
//
// Nguyên tắc (chủ dự án chốt):
//  - BILLING_ENFORCE tắt → chạy Y NHƯ HÔM NAY, không đọc gì thêm từ DB.
//  - Chỉ tính lượt khi tính năng THÀNH CÔNG (2xx); AI lỗi/timeout/app huỷ thì
//    lượt đã giữ được HOÀN lại.
//  - Lượt miễn phí được GIỮ NGUYÊN TỬ TRƯỚC khi gọi AI (reserve_quota) — kiểm
//    rồi mới trừ sau khi chạy thì N request song song lúc còn 1 lượt đều qua
//    kiểm và cùng đốt tiền AI (NFR C8, 28/12/2026).
//  - Pro → không gọi hàm hạn mức (usage_today/reserve_quota) nào.
//  - DB billing lỗi (NFR C8, 28/12/2026 — trước đây cho qua tất cả):
//      · đường TỐN TIỀN AI (dịch câu/ảnh/giọng nói, thẻ từ điển mới) → ĐÓNG:
//        503 thân thiện (từ điển: vẫn trả từ cache, chỉ không gọi AI). DB lỗi
//        không được đồng nghĩa AI không giới hạn.
//      · Pro đã xác nhận mà trần chống lạm dụng lỗi → cho qua (người trả tiền,
//        rate limit thô vẫn chặn).
//      · đường RẺ (lưu từ, khung giờ nhắc) → cho qua và ghi log: không tốn
//        tiền, không chặn người dùng thật vì sự cố của mình.
import {
  FREE_LIMITS, PRO_LIMITS, PRO_ABUSE_CAPS, isPro, requiresUpdate, billingEnforced, appMinBuild,
  limitBody, UPDATE_REQUIRED_BODY,
} from "./plan.js";

export function billingConfig(env = process.env, userId) {
  return { enforced: billingEnforced(env, userId), minBuild: appMinBuild(env) };
}

const updateRequired = () => Response.json(UPDATE_REQUIRED_BODY, { status: 426 });
const limitReached = (code, limit, opts) => Response.json(limitBody(code, limit, opts), { status: 402 });
// DB billing lỗi trên đường tốn tiền AI. App iOS hiện trường `error` (mọi bản).
export const BILLING_UNAVAILABLE_BODY = Object.freeze({
  error: "Wordly đang bận một chút, bạn thử lại sau ít phút nhé.",
  code: "billing_unavailable",
});
const billingUnavailable = () => Response.json(BILLING_UNAVAILABLE_BODY, { status: 503 });
// Thành công VÀ app chưa huỷ request: app huỷ (người dùng bấm huỷ / thoát màn)
// thì không nhận được kết quả → không trừ lượt (spec §3).
const isSuccess = (res, signal) => res && res.status >= 200 && res.status < 300 && !signal?.aborted;

function logFail(where, e, outcome = "cho qua") {
  console.error(`[billing] ${where} lỗi, ${outcome}:`, e?.message || e);
}

/** Hoàn lượt đã giữ (AI lỗi / app huỷ / không ra kết quả). Lỗi hoàn chỉ log. */
async function refundQuietly(deps, reservation) {
  if (!reservation?.charge_id) return;
  try {
    await deps.refund(reservation.charge_id);
  } catch (e) {
    logFail("refund", e, "giữ lượt");
  }
}

/** Pro không? Lỗi đọc → null (không biết) để chỗ gọi cho qua. */
async function proOrNull(deps, now) {
  try {
    return isPro(await deps.getEntitlement(), now);
  } catch (e) {
    logFail("getEntitlement", e);
    return null;
  }
}

/**
 * Dịch nâng cao: câu (> 3 chữ, Gemini), ảnh, giọng nói. `kind` ∈ sentence|image|voice.
 * Miễn phí: câu 5 lượt/ngày, ảnh 1, giọng nói 1 (mỗi loại riêng) — GIỮ lượt
 * nguyên tử TRƯỚC khi gọi AI, không thành công thì hoàn. Pro: chỉ trần chống
 * lạm dụng theo từng loại.
 */
// quota_key: UUID app tạo cho mỗi lần soạn (dịch trực tiếp khi gõ/nói gửi
// nhiều request cho một câu). Câu/giọng nói: tối đa 1 lượt mỗi key mỗi ngày
// (40 lượt gọi/key, xem consume_quota). Ảnh luôn tính theo request.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function normalizeQuotaKey(kind, quotaKey) {
  if (kind === "image" || typeof quotaKey !== "string") return undefined;
  const k = quotaKey.trim().toLowerCase();
  return UUID_RE.test(k) ? k : undefined;
}

// App trước build 25 chỉ hiểu 4 mã giới hạn cũ — mã lạ thành dòng lỗi "HTTP 402"
// thay vì paywall. Gửi mã cũ (câu báo vẫn nói đúng ảnh / giọng nói).
export const IMAGE_VOICE_CODES_MIN_BUILD = 25;
function imageVoiceLimit(counter, limit, build) {
  const body = limitBody(`limit_${counter}`, limit);
  const b = Number.parseInt(String(build ?? ""), 10);
  if (counter !== "advanced_translate" && !(b >= IMAGE_VOICE_CODES_MIN_BUILD)) body.code = "limit_advanced_translate";
  return Response.json(body, { status: 402 });
}

export async function withAdvancedQuota({ config, user, build, kind, quotaKey: rawKey, deps, now = new Date(), signal }, run) {
  if (!config.enforced) return run();
  if (!user) return Response.json({ error: "Đăng nhập để dùng dịch câu, ảnh, giọng nói." }, { status: 401 });
  if (requiresUpdate(build, config.minBuild, true)) return updateRequired();

  const quotaKey = normalizeQuotaKey(kind, rawKey);
  const pro = await proOrNull(deps, now);
  // Không biết Pro hay không → không gọi AI tốn tiền
  if (pro === null) return billingUnavailable();

  if (pro) {
    const cap = PRO_ABUSE_CAPS[kind];
    try {
      const r = await deps.bumpProCap(kind, cap, quotaKey);
      if (!r.allowed) return limitReached("limit_advanced_translate", cap, { abuse: true });
    } catch (e) {
      logFail("bumpProCap", e);
    }
    return run();
  }

  // Ảnh / giọng nói: bộ đếm riêng mỗi loại; câu dài: bộ đếm advanced_translate
  const counter = kind === "image" || kind === "voice" ? kind : "advanced_translate";
  const limit = FREE_LIMITS[counter];
  // Giữ lượt nguyên tử. Câu đang soạn / đang nói đã trừ lượt hôm nay → hàm cho
  // qua không trừ thêm (charge_id null) — không chặn giữa câu dù đã hết lượt.
  let reservation;
  try {
    reservation = await deps.reserve(counter, limit, undefined, quotaKey);
  } catch (e) {
    logFail("reserve", e, "trả 503");
    return billingUnavailable();
  }
  if (!reservation?.allowed) return imageVoiceLimit(counter, limit, build);

  let res;
  try {
    res = await run();
  } catch (e) {
    await refundQuietly(deps, reservation);
    throw e;
  }
  if (!isSuccess(res, signal)) await refundQuietly(deps, reservation);
  return res;
}

/** DB billing lỗi khi tra từ: chỉ trả cache (không tốn AI); cache không có → 503. */
async function dictionaryCacheOnly(run) {
  const res = await run({ cacheOnly: true });
  try {
    if (res.ok && (await res.clone().json())?.detail) return res;
  } catch {
    // body lạ → coi như không có cache
  }
  return billingUnavailable();
}

/**
 * Thẻ từ điển chi tiết. Từ đã biết (đã tra/đã lưu/kho từ/đã gợi ý) → miễn
 * phí, kể cả app cũ (widget app cũ vẫn chạy). Từ mới: miễn phí 5/ngày.
 * `run({ cacheOnly })`: cacheOnly → route chỉ trả từ cache, không gọi AI
 * (tra ngầm cho widget `purpose=widget`, khách) — spec §3.
 */
export async function withDictionaryQuota({ config, user, build, wordKey, purpose, deps, now = new Date(), signal }, run) {
  if (!config.enforced) return run({ cacheOnly: false });
  if (!user) return run({ cacheOnly: true });

  const pro = await proOrNull(deps, now);
  if (pro === true) return run({ cacheOnly: false });
  if (pro === null) return dictionaryCacheOnly(run);

  const limit = FREE_LIMITS.dictionary;
  let usage;
  try {
    usage = await deps.usageToday(wordKey);
  } catch (e) {
    logFail("usageToday", e, "chỉ trả cache");
    return dictionaryCacheOnly(run);
  }
  if (usage?.known_word) return run({ cacheOnly: false });
  if (purpose === "widget") return run({ cacheOnly: true });
  if (requiresUpdate(build, config.minBuild, true)) return updateRequired();

  let reservation;
  try {
    reservation = await deps.reserve("dictionary", limit, wordKey);
  } catch (e) {
    logFail("reserve", e, "chỉ trả cache");
    return dictionaryCacheOnly(run);
  }
  if (!reservation?.allowed) return limitReached("limit_dictionary", limit);

  let res;
  try {
    res = await run({ cacheOnly: false });
  } catch (e) {
    await refundQuietly(deps, reservation);
    throw e;
  }
  let keep = isSuccess(res, signal);
  if (keep) {
    try {
      // Không phải từ thật (detail null) → không mất lượt
      keep = Boolean((await res.clone().json())?.detail);
    } catch {
      keep = false;
    }
  }
  if (!keep) await refundQuietly(deps, reservation);
  return res;
}

/**
 * Lưu thêm một từ: route quyết GIỚI HẠN áp cho người này, hàm SQL
 * save_translation / restore_translations khoá theo người rồi mới đếm + ghi
 * (đếm ở JS rồi chèn thì request song song vượt 30 từ — NFR C8).
 * → { limit: number|null } (null = không giới hạn) hoặc { blocked: Response }.
 * Đọc quyền Pro lỗi → không giới hạn ở JS; DB vẫn tự áp hạn mức của nó.
 * Hạn mức cuối cùng do DB quyết (migration 20261229030000): hàm SQL lấy
 * LEAST(limit truyền vào, quota_limits/is_pro) — số ở đây chỉ siết thêm được.
 */
export async function resolveSaveLimit({ config, user, build, deps, now = new Date() }) {
  if (!config.enforced || !user) return { limit: null };
  if (requiresUpdate(build, config.minBuild, true)) return { blocked: updateRequired() };
  const pro = await proOrNull(deps, now);
  return { limit: pro === false ? FREE_LIMITS.saved_words : null };
}

/** 402 khi hàm SQL báo đã đủ từ (hợp đồng iOS như checkSaveAllowed). */
export const saveLimitResponse = (limit = FREE_LIMITS.saved_words) => limitReached("limit_saved_words", limit);

/** Thêm / bật thêm một khung giờ nhắc ôn. Trả Response chặn hoặc null. */
export async function checkPushSlotAllowed({ config, user, build, deps, now = new Date() }) {
  if (!config.enforced || !user) return null;
  if (requiresUpdate(build, config.minBuild, true)) return updateRequired();
  const pro = await proOrNull(deps, now);
  if (pro === null) return null;
  const limit = pro ? PRO_LIMITS.push_slots : FREE_LIMITS.push_slots;
  try {
    if ((await deps.countEnabledSlots()) >= limit) return limitReached("limit_push_slots", limit);
  } catch (e) {
    logFail("countEnabledSlots", e);
  }
  return null;
}
