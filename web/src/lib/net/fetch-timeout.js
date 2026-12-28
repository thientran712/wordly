// Timeout cho mọi fetch ra dịch vụ ngoài (rà soát NFR 28/12/2026, mục C4).
//
// fetch của Node không tự hết hạn: nhà cung cấp treo thì request (và lượt
// cron) treo theo. Mỗi chỗ gọi ra ngoài dùng withTimeout() với giá trị theo
// loại dưới đây. File này KHÔNG import gì để test được bằng node --test.

/** Mili giây. AI tính cho MỘT lượt gọi một model (callAI tự sang bậc kế khi hết hạn). */
export const TIMEOUTS = {
  ai: {
    fast: 20_000,      // JSON nhỏ, p50 ~1-2 s
    vision: 30_000,    // đọc ảnh
    translate: 25_000, // engines.js tự đặt timeout theo độ dài, đây là trần
    quality: 60_000,   // chat Alex stream SSE — timeout tính cả lúc đọc stream
  },
  transcribe: 45_000,  // upload audio + Whisper
  external: 10_000,    // DeepL, Google OAuth/TTS, FCM, Resend, Apple
  jwks: 5_000,         // có cache cũ để lùi về khi lỗi
};

/**
 * Signal hết hạn sau `ms` (lý do TimeoutError); có `signal` của caller thì
 * gộp lại — cái nào abort trước thắng.
 */
export function withTimeout(ms, signal) {
  const t = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, t]) : t;
}
