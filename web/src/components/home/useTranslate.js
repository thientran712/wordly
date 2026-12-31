"use client";

// Logic màn Dịch (tách nguyên văn từ InlineTranslate.js, plan Phase 2 lát B) — dùng chung cho
// giao diện cũ (InlineTranslate) và UI Cozy (components/v2/translate). Chỉ dời chỗ, không đổi hành vi:
// debounce, quota_key, ghi lịch sử, chống race, cache, giới hạn lưu, 402 → paywall.
import { useState, useEffect, useRef, useCallback } from "react";
import { createQuotaKeySession } from "@/lib/translate/quota-key";
import { translateErrorMessage } from "@/lib/translate/save-rules";
import { showsLimits, remainingOf } from "@/lib/billing/pro-ui";
import { trackEvent } from "@/lib/analytics";
import { lookupWord, normalizeWordKey } from "@/lib/ai/dictionary-client";


export async function speak(text, lang = "en-US") {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
    });
    if (!res.ok) throw new Error("TTS API failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    audio.play();
  } catch {
    // Fallback to browser TTS
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }
}

const translateCache = new Map();
export const dictCache = new Map();

export function useTranslate({ onTranslated, initialPick, isLoggedIn = false }) {
  const [input, setInput] = useState("");
  const [translated, setTranslated] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [direction, setDirection] = useState("EN→VI");

  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggLoading, setSuggLoading] = useState(false);

  const [wordDetail, setWordDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [detailWord, setDetailWord] = useState("");
  const [saved, setSaved] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [saveToast, setSaveToast] = useState(null); // { word, isFirstTime } | null
  const saveToastTimerRef = useRef(null);
  const quotaKeyRef = useRef(createQuotaKeySession());

  const [isReadingImage, setIsReadingImage] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [imageError, setImageError] = useState(null);
  const [translateError, setTranslateError] = useState("");
  // Trạng thái gói (spec 2026-12-03 §3): bộ đếm + ổ khoá chỉ khi đang chặn và chưa Pro
  const [billing, setBilling] = useState(null);
  const refreshBilling = useCallback(() => {
    if (!isLoggedIn) return;
    fetch("/api/billing/status").then((r) => (r.ok ? r.json() : null)).then((d) => d && setBilling(d)).catch(() => {});
  }, [isLoggedIn]);
  useEffect(() => {
    if (!isLoggedIn) return;
    fetch("/api/billing/status").then((r) => (r.ok ? r.json() : null)).then((d) => d && setBilling(d)).catch(() => {});
  }, [isLoggedIn]);
  const limited = showsLimits(billing);
  const imageLeft = limited ? remainingOf(billing, "image") : null;
  const voiceLeft = limited ? remainingOf(billing, "voice") : null;
  const sentenceLeft = limited ? remainingOf(billing, "advanced_translate") : null;
  const [voiceError, setVoiceError] = useState(null);

  const debounceRef = useRef(null);
  const suggestRef = useRef(null);
  const inputRef = useRef(null);
  const suppressSuggestRef = useRef(false);
  const translateReqRef = useRef(0);
  const autoLogRef = useRef(null);
  const autoLogSentRef = useRef(new Set()); // "direction::text" keys already auto-logged this session, avoid duplicate rows while translated text is stable
  const imageInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const speechRecognitionRef = useRef(null);

  const CHAR_LIMIT = 10000;
  const isOverLimit = input.length > CHAR_LIMIT;

  // Auto-resize textarea to fit content
  const autoResize = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, []);

  const isEN = direction === "EN→VI";

  // Auto-resize whenever input changes
  useEffect(() => { autoResize(); }, [input, autoResize]);

  // ── Load entry picked from history ──
  useEffect(() => {
    if (!initialPick) return;
    suppressSuggestRef.current = true;
    setDirection(initialPick.direction);
    setInput(initialPick.text);
    setTranslated(initialPick.translated);
    setWordDetail(null);
    setSuggestions([]); setShowSuggestions(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    // scroll to translator
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    inputRef.current?.focus();
  }, [initialPick]);

  // ── Datamuse — exact match always first ──
  const fetchSuggestions = useCallback(async (text) => {
    if (suppressSuggestRef.current) return;
    const word = text.trim();
    if (!word || word.length < 2 || !isEN) {
      setSuggestions([]); setShowSuggestions(false); return;
    }
    setSuggLoading(true);
    try {
      const res = await fetch(
        `https://api.datamuse.com/words?sp=${encodeURIComponent(word)}*&max=8`,
        { cache: "force-cache" }
      );
      const data = await res.json();
      let words = (data || []).map(d => d.word);
      const exact = word.toLowerCase();
      if (!words[0] || words[0].toLowerCase() !== exact) {
        words = [exact, ...words.filter(w => w.toLowerCase() !== exact)].slice(0, 8);
      }
      setSuggestions(words);
      setShowSuggestions(words.length > 0);
    } catch {
      setSuggestions([]);
    } finally {
      setSuggLoading(false);
    }
  }, [isEN]);

  // ── DeepL ──
  const translate = useCallback(async (text, dir) => {
    const reqId = ++translateReqRef.current;
    if (!text.trim()) { setTranslated(""); return; }
    const key = `${dir}::${text.trim()}`;
    if (translateCache.has(key)) {
      const cached = translateCache.get(key);
      if (reqId === translateReqRef.current) setTranslated(cached);
      return;
    }
    setIsTranslating(true);
    try {
      const [src, tgt] = dir === "EN→VI" ? ["EN", "VI"] : ["VI", "EN"];
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, source: src, target: tgt, quota_key: quotaKeyRef.current.current() }),
      });
      const data = await res.json().catch(() => ({}));
      const result = res.ok ? data.translated || "" : "";
      const errMsg = res.ok ? "" : (res.status === 422 && data.error) || translateErrorMessage(res.status);
      if (result) {
        translateCache.set(key, result);
        if (translateCache.size > 100) translateCache.delete(translateCache.keys().next().value);
        trackEvent("translate", { direction: dir });
      }
      // Bail on writing the result if a newer translate() call has started —
      // otherwise a slow stale response can overwrite a faster, newer result.
      // isTranslating always clears below regardless of reqId, so a stale
      // request finishing late can never leave the UI stuck on "Đang dịch...".
      if (reqId === translateReqRef.current) {
        setTranslated(result);
        setTranslateError(errMsg);
        setSaved(false); // reset saved state on new translation
      }
      // Câu dài (> 3 từ) tốn lượt → cập nhật bộ đếm
      if (text.trim().split(/\s+/).length > 3) refreshBilling();
    } catch {
      if (reqId === translateReqRef.current) { setTranslated(""); setTranslateError(translateErrorMessage(0)); }
    } finally {
      setIsTranslating(false);
    }
  }, [refreshBilling]);

  // ── AI dictionary (cached server-side in word_dictionary_cache) ──
  // Trước đây mọi thất bại đều thành setWordDetail(null), và khối nghĩa từ
  // chỉ hiện khi (detailLoading || wordDetail) — nên khi API lỗi cả khối
  // BIẾN MẤT: người dùng bấm vào từ và không thấy gì xảy ra, không biết là
  // lỗi hay từ đó không có nghĩa. Chính vì vô hình mà sự cố Groq ngừng model
  // không ai báo. Giờ tách rõ: lỗi thì hiện thông báo + nút thử lại.
  const loadWordDetail = useCallback(async (word) => {
    const key = normalizeWordKey(word);
    if (!key) return;

    setDetailWord(key);
    setDetailError(null);

    if (dictCache.has(key)) { setWordDetail(dictCache.get(key)); return; }

    setDetailLoading(true);
    const { detail, error, notFound } = await lookupWord(key);

    if (detail) {
      dictCache.set(key, detail);
      if (dictCache.size > 50) dictCache.delete(dictCache.keys().next().value);
    }
    setWordDetail(detail);
    setDetailError(error || (notFound ? `Không tìm thấy "${key}" trong từ điển.` : null));
    setDetailLoading(false);
  }, []);

  // Suggestions debounce
  useEffect(() => {
    if (suggestRef.current) clearTimeout(suggestRef.current);
    if (isEN && input.trim().length >= 2) {
      suggestRef.current = setTimeout(() => fetchSuggestions(input), 150);
    } else {
      setSuggestions([]); setShowSuggestions(false);
    }
    return () => clearTimeout(suggestRef.current);
  }, [input, isEN, fetchSuggestions]);

  // Translation debounce — skip if over limit.
  // 500ms (trước là 280ms): mỗi lượt gửi CẢ đoạn lên server, chờ người dùng
  // ngừng gõ lâu hơn chút thì bớt hẳn lượt dịch trả phí cho câu đang gõ dở.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!isOverLimit) {
      debounceRef.current = setTimeout(() => translate(input, direction), 500);
    }
    return () => clearTimeout(debounceRef.current);
  }, [input, direction, translate, isOverLimit]);

  // Auto-log to history 10s after the user stops changing the input — separate,
  // longer debounce than the translate one above so casual typing/edits don't
  // spam rows. Every stable translation gets its own row (is_saved: false);
  // the "Lưu" button later marks the matching row is_saved: true. Doesn't
  // require picking a suggestion or single-word input — any translated text.
  useEffect(() => {
    if (autoLogRef.current) clearTimeout(autoLogRef.current);
    if (!isLoggedIn || !input.trim() || !translated || isOverLimit) return;

    const sourceText = input.trim();
    const key = `${direction}::${sourceText}`;
    autoLogRef.current = setTimeout(() => {
      if (autoLogSentRef.current.has(key)) return;
      autoLogSentRef.current.add(key);
      fetch("/api/translate-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_text: sourceText, translated_text: translated, direction, is_saved: false }),
      }).catch(() => autoLogSentRef.current.delete(key));
    }, 10000);

    return () => clearTimeout(autoLogRef.current);
  }, [input, translated, direction, isLoggedIn, isOverLimit]);

  const isSingleWord = (text) => /^\s*[a-zA-Z'-]+\s*$/.test(text);

  const pickSuggestion = (word) => {
    suppressSuggestRef.current = true;
    setShowSuggestions(false);
    setSuggestions([]);
    setWordDetail(null);
    setSaved(false);
    setInput(word); // triggers useEffect → translate via debounce
    if (isEN && isSingleWord(word)) loadWordDetail(word);
    inputRef.current?.focus();
  };

  const flipDirection = () => {
    const next = direction === "EN→VI" ? "VI→EN" : "EN→VI";
    setDirection(next);
    setSuggestions([]); setShowSuggestions(false);
    setWordDetail(null);
    suppressSuggestRef.current = false;
    quotaKeyRef.current.reset();
    if (translated) { setInput(translated); setTranslated(input); }
  };

  const clear = () => {
    suppressSuggestRef.current = false;
    quotaKeyRef.current.reset();
    setInput(""); setTranslated(""); setWordDetail(null); setTranslateError("");
    setSuggestions([]); setShowSuggestions(false);
    setSaved(false);
    inputRef.current?.focus();
  };

  const handleSave = async () => {
    if (!input.trim() || !translated || saved || !isLoggedIn) return;
    setSaved(true);
    const word = input.trim();
    try {
      const res = await fetch("/api/translate-history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_text: word, translated_text: translated, direction }),
      });
      if (!res.ok) throw new Error("save failed");
      trackEvent("save_word", { direction });
      refreshBilling();
      showSaveToast(word);
      onTranslated?.();
    } catch {
      setSaved(false);
    }
  };

  const showSaveToast = (word) => {
    if (saveToastTimerRef.current) clearTimeout(saveToastTimerRef.current);
    let isFirstTime = false;
    try {
      isFirstTime = !localStorage.getItem("wordly-seen-save-explainer");
      if (isFirstTime) localStorage.setItem("wordly-seen-save-explainer", "1");
    } catch { /* localStorage unavailable — just skip the first-time variant */ }
    setSaveToast({ word, isFirstTime });
    saveToastTimerRef.current = setTimeout(() => {
      setSaveToast(null);
    }, isFirstTime ? 6000 : 2500);
  };


  const handleInputChange = (e) => {
    suppressSuggestRef.current = false;
    setWordDetail(null);
    setSaved(false);
    setInput(e.target.value);
    setShowSuggestions(true);
  };

  // ── Chụp ảnh để dịch (OCR + dịch trong 1 lần gọi, luôn Anh→Việt) ──────────
  const handleImagePick = () => imageInputRef.current?.click();

  const handleImageSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng file lần sau
    if (!file) return;

    setImageError(null);
    setIsReadingImage(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Không đọc được ảnh"));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/translate/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        // 402: paywall tự mở, không lặp lỗi ở đây
        if (res.status !== 402) setImageError(data.error || "Không đọc được ảnh, thử lại nhé");
        return;
      }

      setDirection("EN→VI");
      setWordDetail(null);
      setSaved(false);
      setInput(data.source_text);
      setTranslated(data.translated_text);
    } catch {
      setImageError("Mất kết nối. Kiểm tra mạng rồi thử lại nhé.");
    } finally {
      setIsReadingImage(false);
      refreshBilling();
    }
  };

  // ── Ghi âm để dịch — Web Speech API trước, Whisper dự phòng ───────────────
  const transcribeWithWhisper = async (blob) => {
    const form = new FormData();
    form.append("audio", blob, "recording.webm");
    const res = await fetch("/api/translate/voice", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    refreshBilling();
    // 402: paywall tự mở → lỗi rỗng để không hiện câu trùng
    if (!res.ok) throw new Error(res.status === 402 ? "" : data.error || "Không nghe được giọng nói");
    return data.text;
  };

  const startRecordingFallback = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        try {
          const text = await transcribeWithWhisper(blob);
          suppressSuggestRef.current = true;
          setWordDetail(null);
          setSaved(false);
          setInput(text);
        } catch (e) {
          setVoiceError(e.message === "" ? null : e.message || "Không nghe được giọng nói, thử lại nhé");
        } finally {
          setIsRecording(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setVoiceError("Không dùng được micro. Kiểm tra quyền truy cập micro rồi thử lại.");
    }
  };

  const handleMicClick = () => {
    setVoiceError(null);

    if (isRecording) {
      // Đang ghi (fallback) hoặc đang nghe (Web Speech) — bấm lại để dừng
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      } else if (speechRecognitionRef.current) {
        speechRecognitionRef.current.stop();
      }
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = isEN ? "en-US" : "vi-VN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript;
        if (text) {
          suppressSuggestRef.current = true;
          setWordDetail(null);
          setSaved(false);
          setInput(text);
        }
      };
      recognition.onerror = () => setVoiceError("Không nghe được giọng nói, thử lại nhé");
      recognition.onend = () => setIsRecording(false);
      speechRecognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } else {
      mediaRecorderRef.current = null;
      startRecordingFallback();
    }
  };

  const [srcLang, tgtLang] = isEN ? ["English", "Tiếng Việt"] : ["Tiếng Việt", "English"];

  const dismissKeyboard = () => inputRef.current?.blur();

  return {
    input,
    translated,
    isTranslating,
    suggestions,
    showSuggestions,
    setShowSuggestions,
    suggLoading,
    wordDetail,
    detailLoading,
    detailError,
    detailWord,
    saved,
    isFocused,
    setIsFocused,
    saveToast,
    setSaveToast,
    isReadingImage,
    isRecording,
    imageError,
    translateError,
    billing,
    imageLeft,
    voiceLeft,
    sentenceLeft,
    voiceError,
    inputRef,
    suppressSuggestRef,
    imageInputRef,
    CHAR_LIMIT,
    isOverLimit,
    isEN,
    translate,
    loadWordDetail,
    pickSuggestion,
    flipDirection,
    clear,
    handleSave,
    handleInputChange,
    handleImagePick,
    handleImageSelected,
    handleMicClick,
    srcLang,
    tgtLang,
    dismissKeyboard,
  };
}
