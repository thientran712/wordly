"use client";

import { canSaveText } from "@/lib/translate/save-rules";
import { formatNumber } from "@/lib/ui/format";
import { openPaywall } from "@/components/pro/PaywallModal";
import RenewalBanner from "@/components/pro/RenewalBanner";
import { ArrowLeftRight, Volume2, X, Loader2, Search, Camera, Mic, Lock } from "lucide-react";
import WordDefinitions from "@/components/ui/WordDefinitions";
import { useTranslate, speak, dictCache } from "./useTranslate";

export default function InlineTranslate({ onTranslated, initialPick, isLoggedIn = false }) {
  const {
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
  } = useTranslate({ onTranslated, initialPick, isLoggedIn });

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
