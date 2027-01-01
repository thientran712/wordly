// Đọc to một từ/câu bằng Google TTS phía server (/api/tts, có cache R2) — giọng
// tốt hơn speechSynthesis của trình duyệt; speechSynthesis chỉ là dự phòng khi
// API lỗi. Chỉ chạy trên trình duyệt.
// lang "en" = tiếng Anh theo giọng mặc định người dùng chọn ở Tôi (US/UK, lưu ở máy).
import { VOICE_KEY, resolveSpeakLang } from "./voice.js";

export function storedVoice() {
  try {
    return window.localStorage.getItem(VOICE_KEY);
  } catch {
    return null;
  }
}

export async function speak(text, rawLang = "en-US") {
  const lang = resolveSpeakLang(rawLang, storedVoice());
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
    });
    if (!res.ok) throw new Error("TTS API failed");
    const url = URL.createObjectURL(await res.blob());
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
  } catch {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }
}
