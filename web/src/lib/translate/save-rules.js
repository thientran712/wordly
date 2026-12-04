// Quy tắc ô dịch trên web — như app iOS (TranslateLogic.swift).
export const SAVE_MAX_WORDS = 6;
export const SAVE_MAX_CHARS = 60;

/** Chỉ lưu từ / cụm ngắn (≤ 6 từ, ≤ 60 ký tự); câu dài chỉ nằm trong lịch sử. */
export function canSaveText(text) {
  const t = String(text ?? "").trim();
  if (!t || t.length > SAVE_MAX_CHARS) return false;
  return t.split(/\s+/).length <= SAVE_MAX_WORDS;
}

/** Câu báo lỗi dịch theo mã HTTP (0 = mất mạng). 402 → "" vì paywall tự mở. */
export function translateErrorMessage(status) {
  if (status === 402) return "";
  if (status === 401) return "Đăng nhập để dịch câu dài, ảnh và giọng nói.";
  if (status === 429) return "Bạn dịch hơi nhanh, đợi vài giây rồi thử lại nhé.";
  if (!status) return "Mất kết nối — thử lại nhé.";
  return "Chưa dịch được, thử lại sau nhé.";
}
