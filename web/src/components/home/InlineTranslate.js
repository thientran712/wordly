"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createQuotaKeySession } from "@/lib/translate/quota-key";
import { canSaveText, translateErrorMessage } from "@/lib/translate/save-rules";
import { showsLimits, remainingOf } from "@/lib/billing/pro-ui";
import { formatNumber } from "@/lib/ui/format";
import { openPaywall } from "@/components/pro/PaywallModal";
import RenewalBanner from "@/components/pro/RenewalBanner";
import { ArrowLeftRight, Volume2, X, Loader2, Search, Camera, Mic, Lock } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { lookupWord, normalizeWordKey } from "@/lib/ai/dictionary-client";
import WordDefinitions from "@/components/ui/WordDefinitions";

async function speak(text, lang = "en-US") {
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
const dictCache = new Map();

export default function InlineTranslate({ onTranslated, initialPick, isLoggedIn = false }) {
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

  return (
    <div className="w-full">
      <RenewalBanner status={billing} />

      {/* ── Mobile keyboard toolbar — fixed above keyboard when focused ── */}
      {isFocused && (
        <div
          className="sm:hidden fixed left-0 right-0 z-[200] flex items-center justify-between px-4 py-2 border-t"
          style={{
            bottom: 0,
            background: "var(--card-bg)",
            borderColor: "var(--divider)",
            boxShadow: "0 -4px 20px rgba(0,0,0,0.15)",
          }}
        >
          <span className="text-xs font-medium" style={{ color: "var(--ink-soft)" }}>
            {isTranslating ? "Đang dịch..." : translated ? "✓ Đã dịch" : isEN ? "Nhập từ hoặc câu..." : "Nhập tiếng Việt..."}
          </span>
          <button
            onMouseDown={e => e.preventDefault()}
            onClick={dismissKeyboard}
            className="no-min-h px-4 py-1.5 rounded-xl text-sm font-bold active:scale-95 transition-all"
            style={{ background: "var(--electric)", color: "var(--on-electric)" }}
          >
            Xong
          </button>
        </div>
      )}

      {/* ── Language bar ── */}
      <div
        className="flex items-center gap-2 px-4 py-2.5 border-b"
        style={{ borderColor: "var(--divider)" }}
      >
        <span className="font-bold text-sm flex-1 text-center" style={{ color: "var(--ink)" }}>
          {srcLang}
        </span>
        <button
          onClick={flipDirection}
          className="w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition-all flex-shrink-0"
          style={{
            background: "var(--green-subtle)",
            border: "1.5px solid var(--green-subtle-border)",
            color: "var(--electric-text)",
          }}
        >
          <ArrowLeftRight size={15} />
        </button>
        <span className="font-bold text-sm flex-1 text-center" style={{ color: "var(--electric-text)" }}>
          {tgtLang}
        </span>
      </div>

      {/* ── Body: stacked on mobile, side-by-side on sm+ ── */}
      <div className="flex flex-col sm:flex-row">

        {/* Input panel */}
        <div
          className="relative flex flex-col flex-1 border-b sm:border-b-0 sm:border-r"
          style={{ borderColor: "var(--divider)" }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onFocus={() => {
              setIsFocused(true);
              if (suggestions.length > 0 && !suppressSuggestRef.current) setShowSuggestions(true);
            }}
            onBlur={() => {
              setIsFocused(false);
              setTimeout(() => setShowSuggestions(false), 180);
            }}
            onKeyDown={e => {
              if (e.key === "Enter" && window.innerWidth < 640) {
                e.preventDefault();
                inputRef.current?.blur();
              }
            }}
            placeholder={isEN ? "Enter text or a word..." : "Nhập văn bản..."}
            enterKeyHint="done"
            className="w-full resize-none text-base focus:outline-none px-4 pt-3 pb-2"
            style={{
              background: "transparent",
              color: isOverLimit ? "var(--error-text)" : "var(--ink)",
              lineHeight: 1.7,
              minHeight: 96,
              height: "auto",
              overflow: "hidden",
              border: "none",
            }}
          />
          {/* Char counter — only show when nearing limit */}
          {input.length > CHAR_LIMIT * 0.8 && (
            <div className="px-4 pb-1 text-right">
              <span className="text-[11px] font-semibold tabular-nums" style={{ color: isOverLimit ? "var(--error-text)" : "var(--ink-ghost)" }}>
                {formatNumber(input.length)} / {formatNumber(CHAR_LIMIT)}
              </span>
            </div>
          )}

          {/* Action row */}
          <div className="flex items-center gap-2 px-4 pb-3">
            {/* Chụp ảnh / ghi âm — chỉ hiện khi ô trống, giống Google Dịch */}
            {!input && (
              <div className="flex items-center gap-1">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic"
                  capture="environment"
                  className="hidden"
                  onChange={handleImageSelected}
                />
                <button
                  onClick={imageLeft === 0 ? () => openPaywall("limit_image", billing.limits.image.limit) : handleImagePick}
                  disabled={isReadingImage}
                  className="no-min-h relative w-8 h-8 flex items-center justify-center rounded-xl active:scale-95 transition-all disabled:opacity-50"
                  style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
                  title={imageLeft === 0 ? "Hết lượt dịch ảnh hôm nay" : "Chụp ảnh để dịch"}
                >
                  {isReadingImage ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />}
                  {imageLeft === 0 && <LockDot />}
                </button>
                <button
                  onClick={voiceLeft === 0 && !isRecording ? () => openPaywall("limit_voice", billing.limits.voice.limit) : handleMicClick}
                  className="no-min-h relative w-8 h-8 flex items-center justify-center rounded-xl active:scale-95 transition-all"
                  style={{
                    background: isRecording ? "var(--error-soft)" : "var(--hover-bg)",
                    color: isRecording ? "var(--error-text)" : "var(--ink-soft)",
                  }}
                  title={isRecording ? "Dừng ghi âm" : voiceLeft === 0 ? "Hết lượt dịch giọng nói hôm nay" : "Ghi âm để dịch"}
                >
                  <Mic size={15} />
                  {voiceLeft === 0 && !isRecording && <LockDot />}
                </button>
              </div>
            )}
            {/* Phát âm input — US/UK accent buttons for English, single button for Vietnamese */}
            {input && (isEN ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => speak(input, "en-US")}
                  className="no-min-h px-2 h-8 flex items-center gap-1 rounded-xl text-[11px] font-bold active:scale-95 transition-all"
                  style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
                  title="Phát âm giọng Mỹ"
                >
                  <Volume2 size={13} /> US
                </button>
                <button
                  onClick={() => speak(input, "en-GB")}
                  className="no-min-h px-2 h-8 flex items-center gap-1 rounded-xl text-[11px] font-bold active:scale-95 transition-all"
                  style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
                  title="Phát âm giọng Anh"
                >
                  <Volume2 size={13} /> UK
                </button>
              </div>
            ) : (
              <button
                onClick={() => speak(input, "vi-VN")}
                className="no-min-h w-8 h-8 flex items-center justify-center rounded-xl active:scale-95 transition-all"
                style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
                title="Phát âm"
              >
                <Volume2 size={15} />
              </button>
            ))}
            {/* Lưu chỉ cho từ / cụm ngắn như iOS; câu dài chỉ nằm trong lịch sử */}
            {translated && !canSaveText(input) && (
              <span className="text-[11px]" style={{ color: "var(--ink-soft)" }}>Câu dài chỉ lưu trong lịch sử</span>
            )}
            {translated && canSaveText(input) && (
              <button
                onClick={handleSave}
                disabled={saved}
                className="no-min-h px-2 h-8 rounded-xl text-[11px] font-bold active:scale-95 transition-all"
                style={{
                  background: saved ? "var(--green-subtle)" : "var(--hover-bg)",
                  color: saved ? "var(--electric-text)" : "var(--ink-soft)",
                  border: saved ? "1px solid var(--green-subtle-border)" : "1px solid transparent",
                }}
                title={saved ? "Đã lưu — sẽ có trong ôn tập" : "Lưu để ôn tập sau"}
              >
                {saved ? "Đã lưu" : "Lưu"}
              </button>
            )}
            {suggLoading && (
              <Loader2 size={11} className="animate-spin" style={{ color: "var(--electric-text)" }} />
            )}
            {input && (
              <button
                onMouseDown={e => e.preventDefault()}
                onClick={clear}
                className="no-min-h ml-auto p-2 rounded-xl active:scale-95 transition-colors"
                style={{ color: "var(--ink-soft)", background: "var(--hover-bg)" }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {(imageError || voiceError || translateError) && (
            <p role="alert" className="px-4 pb-3 text-xs" style={{ color: "var(--error-text)" }}>
              {imageError || voiceError || translateError}
            </p>
          )}
          {sentenceLeft !== null && sentenceLeft <= 2 && (
            <p className="px-4 pb-3 text-xs" style={{ color: sentenceLeft === 0 ? "var(--orange-text)" : "var(--ink-soft)" }}>
              {sentenceLeft === 0 ? "Hết lượt dịch câu hôm nay" : `Còn ${sentenceLeft} lượt dịch câu hôm nay`}
            </p>
          )}

          {/* Suggestions dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div
              className="absolute left-0 right-0 z-30 overflow-hidden rounded-b-2xl"
              style={{
                top: "100%",
                background: "var(--card-bg)",
                border: "1px solid var(--green-subtle-border)",
                borderTop: "none",
                boxShadow: "0 16px 40px rgba(0,0,0,0.25)",
              }}
            >
              {suggestions.map((word, i) => {
                const isExact = word === input.trim().toLowerCase();
                return (
                  <div
                    key={word}
                    role="button"
                    tabIndex={0}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => pickSuggestion(word)}
                    onKeyDown={e => { if (e.key === "Enter" || e.key === " ") pickSuggestion(word); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium active:scale-[0.98] transition-all cursor-pointer"
                    style={{
                      borderTop: i > 0 ? "1px solid var(--divider)" : "none",
                      background: "transparent",
                      color: isExact ? "var(--electric-text)" : "var(--ink)",
                      minHeight: 44,
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "var(--hover-bg)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  >
                    <Search size={12} style={{ color: isExact ? "var(--electric-text)" : "var(--ink-ghost)", flexShrink: 0 }} />
                    <span className="flex-1">{word}</span>
                    {isExact && (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{ background: "var(--green-subtle)", color: "var(--electric-text)" }}
                      >
                        Xem nghĩa chi tiết
                      </span>
                    )}
                    <button
                      onMouseDown={e => e.preventDefault()}
                      onClick={e => { e.stopPropagation(); speak(word); }}
                      className="p-1.5 rounded-lg opacity-40 hover:opacity-100 active:scale-90 transition-all no-min-h"
                      style={{ color: "var(--electric-text)" }}
                    >
                      <Volume2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Word definitions — desktop only here (mobile renders below output panel) */}
          {(detailLoading || wordDetail || detailError) && (
            <div className="hidden sm:block border-t px-4 py-3" style={{ borderColor: "var(--divider)" }}>
              {detailLoading ? (
                <div className="flex items-center gap-2" style={{ color: "var(--electric-text)" }}>
                  <Loader2 size={13} className="animate-spin" />
                  <span className="text-xs">Đang tra từ điển...</span>
                </div>
              ) : detailError ? (
                <div>
                  <p className="text-xs mb-2" style={{ color: "var(--ink-soft)" }}>{detailError}</p>
                  <button
                    onClick={() => { dictCache.delete(detailWord); loadWordDetail(detailWord); }}
                    className="text-xs font-bold underline"
                    style={{ color: "var(--electric-text)" }}
                  >
                    Thử lại
                  </button>
                </div>
              ) : (
                <WordDefinitions detail={wordDetail} />
              )}
            </div>
          )}
        </div>

        {/* Translation output panel */}
        <div
          className="flex flex-col gap-3 p-4"
          style={{ background: "var(--whisper)", minWidth: 0, flex: 1, minHeight: 96 }}
        >
          {isOverLimit ? (
            <p className="text-sm font-semibold" style={{ color: "var(--error-text)", lineHeight: 1.7 }}>
              ⚠️ Văn bản quá dài — tối đa {formatNumber(CHAR_LIMIT)} ký tự.
            </p>
          ) : isTranslating ? (
            <div className="flex items-center gap-2 pt-1" style={{ color: "var(--electric-text)" }}>
              <Loader2 size={14} className="animate-spin" />
              <span className="text-sm">Đang dịch...</span>
            </div>
          ) : translated ? (
            <p className="text-base font-semibold" style={{ color: "var(--ink)", lineHeight: 1.7 }}>
              {translated}
            </p>
          ) : (
            <p className="text-sm pt-1 select-none" style={{ color: "var(--ink-ghost)" }}>
              {input ? "..." : "Bản dịch sẽ hiện ở đây"}
            </p>
          )}
        </div>

        {/* Word definitions — mobile only, appears after translation output */}
        {(detailLoading || wordDetail || detailError) && (
          <div className="sm:hidden border-t px-4 py-3" style={{ borderColor: "var(--divider)" }}>
            {detailLoading ? (
              <div className="flex items-center gap-2" style={{ color: "var(--electric-text)" }}>
                <Loader2 size={13} className="animate-spin" />
                <span className="text-xs">Đang tra từ điển...</span>
              </div>
            ) : detailError ? (
                <div>
                  <p className="text-xs mb-2" style={{ color: "var(--ink-soft)" }}>{detailError}</p>
                  <button
                    onClick={() => { dictCache.delete(detailWord); loadWordDetail(detailWord); }}
                    className="text-xs font-bold underline"
                    style={{ color: "var(--electric-text)" }}
                  >
                    Thử lại
                  </button>
                </div>
            ) : (
              <WordDefinitions detail={wordDetail} />
            )}
          </div>
        )}

      </div>

      {/* ── Save toast — confirms the word was saved ── */}
      {saveToast && (
        <div
          className="fixed left-1/2 z-[300] -translate-x-1/2 flex items-start gap-2.5 px-4 py-3 rounded-2xl animate-fade-in"
          style={{
            bottom: "max(1.5rem, env(safe-area-inset-bottom))",
            maxWidth: "min(90vw, 380px)",
            background: "var(--card-bg)",
            border: "1px solid var(--green-subtle-border)",
            boxShadow: "0 12px 32px rgba(0,0,0,0.3)",
          }}
        >
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>
              ✓ Đã lưu &ldquo;{saveToast.word}&rdquo;
            </p>
            <p className="text-xs mt-0.5" style={{ color: "var(--ink-soft)" }}>
              {saveToast.isFirstTime
                ? "Từ đã lưu sẽ có trong quiz, widget và thông báo nhắc ôn trên app."
                : "Đã thêm vào danh sách ôn tập."}
            </p>
          </div>
          <button
            onClick={() => setSaveToast(null)}
            className="no-min-h p-1 rounded-lg flex-shrink-0"
            style={{ color: "var(--ink-ghost)" }}
          >
            <X size={14} />
          </button>
        </div>
      )}

    </div>
  );
}

// Ổ khoá nhỏ trên nút ảnh / giọng nói khi hết lượt miễn phí (như iOS)
function LockDot() {
  return (
    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center"
      style={{ background: "var(--duo-orange)", color: "#FFFFFF" }}>
      <Lock size={9} strokeWidth={3} />
    </span>
  );
}
