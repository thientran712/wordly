// Giọng đọc mặc định US/UK (spec §4.5 ★). Lưu ở máy (localStorage), không lên server.
// Bảng ca chung với iOS: design/phase2-cases.json › voice.

export const VOICE_KEY = "wordly.ttsVoice";

export const VOICE_OPTIONS = [
  { key: "US", label: "Giọng Mỹ", lang: "en-US" },
  { key: "UK", label: "Giọng Anh", lang: "en-GB" },
];

/** Giá trị đã lưu → "US" | "UK"; trống/lạ → "US". */
export function ttsVoicePreference(raw) {
  const v = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return VOICE_OPTIONS.some((o) => o.key === v) ? v : "US";
}

/** "en" = tiếng Anh chưa chọn giọng → theo tuỳ chọn; mã ghi rõ (en-US, en-GB, vi-VN) giữ nguyên. */
export function resolveSpeakLang(lang, pref) {
  if (lang !== "en") return lang;
  return VOICE_OPTIONS.find((o) => o.key === ttsVoicePreference(pref)).lang;
}

/** Mã đọc cho một mục lịch sử/Sổ từ: EN→VI đọc tiếng Anh theo giọng mặc định. */
export const entrySpeakLang = (entry) => (entry?.direction === "EN→VI" ? "en" : "vi-VN");
