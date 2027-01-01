"use client";

import { useState } from "react";
import Card from "@/components/ui/cozy/Card";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import Toast from "@/components/ui/cozy/Toast";
import { openPaywall } from "@/components/pro/PaywallModal";
import { useTranslate } from "@/components/home/useTranslate";
import { speak } from "@/lib/ui/speak";
import { canSaveText } from "@/lib/translate/save-rules";
import { formatNumber } from "@/lib/ui/format";
import { toolState } from "@/lib/ui/translate-view";
import RenewalBannerCozy from "./RenewalBannerCozy";
import WordCard from "./WordCard";
import SentenceCard from "./SentenceCard";

// ① ô nhập + công cụ, ②/③ kết quả. Trả về 2 ô lưới (nhập · kết quả) để TranslateScreen xếp cột.
export default function TranslatePanel({ signedIn, initialPick, onTranslated, onGuestSave }) {
  const {
    CHAR_LIMIT, billing, clear, detailError, detailLoading, detailWord, flipDirection, handleImagePick, handleImageSelected, handleInputChange, handleMicClick, handleSave, imageError, imageInputRef, input, inputRef, isEN, isOverLimit, isReadingImage, isRecording, isTranslating, loadWordDetail, pickSuggestion, saveToast, saved, setIsFocused, setShowSuggestions, showSuggestions, srcLang, suggestions, suppressSuggestRef, tgtLang, translateError, translated, voiceError, wordDetail,
  } = useTranslate({ onTranslated, initialPick, isLoggedIn: signedIn });
  const [copied, setCopied] = useState(null);

  const image = toolState(billing, "image");
  const voice = toolState(billing, "voice");
  const sentence = toolState(billing, "advanced_translate");
  const dictionary = toolState(billing, "dictionary");

  const setText = (value) => handleInputChange({ target: { value } });
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setText(text.slice(0, CHAR_LIMIT));
    } catch { /* trình duyệt chặn đọc clipboard — người dùng vẫn dán tay được */ }
  };
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); setCopied("Đã sao chép"); }
    catch { setCopied("Không sao chép được"); }
    setTimeout(() => setCopied(null), 2000);
  };
  const save = () => (signedIn ? handleSave() : onGuestSave());

  const hasDetail = detailLoading || wordDetail || detailError;
  const isWord = isEN && /^\s*[a-zA-Z'-]+\s*$/.test(input);
  const srcCode = isEN ? "en" : "vi-VN";
  const tgtCode = isEN ? "vi-VN" : "en";

  return (
    <>
      <section aria-label="Nhập để dịch" className="flex flex-col gap-3 min-w-0">
        <RenewalBannerCozy status={billing} />
        <Card padding={0} className="cz-input-card" style={{ overflow: "visible" }}>
          <LangSwitch src={srcLang} tgt={tgtLang} isEN={isEN} onFlip={flipDirection} />
          <div className="relative">
            <label htmlFor="cz-translate-input" className="sr-only">Văn bản cần dịch</label>
            <textarea
              id="cz-translate-input"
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
              onKeyDown={(e) => {
                if (e.key === "Enter" && window.innerWidth < 640) { e.preventDefault(); inputRef.current?.blur(); }
              }}
              placeholder={isEN ? "Gõ từ hoặc câu tiếng Anh…" : "Gõ tiếng Việt…"}
              enterKeyHint="done"
              className="w-full resize-none focus:outline-none px-4 pt-3 pb-2"
              style={{
                background: "transparent",
                color: isOverLimit ? "var(--cz-coral-600)" : "var(--cz-ink)",
                caretColor: "var(--cz-leaf-600)",
                font: '700 22px/1.45 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif',
                minHeight: 110,
                overflow: "hidden",
                border: "none",
              }}
            />
            {input && (
              <IconButton
                icon="k-close"
                label="Xoá chữ"
                size={36}
                iconSize={18}
                onMouseDown={(e) => e.preventDefault()}
                onClick={clear}
                className="absolute top-2 right-2"
              />
            )}
            {showSuggestions && suggestions.length > 0 && isWord && (
              <Suggestions items={suggestions} input={input} onPick={pickSuggestion} />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              className="hidden"
              onChange={handleImageSelected}
            />
            <ToolButton icon="k-paste" label="Dán" onClick={paste} />
            <ToolButton
              icon="k-mic"
              label={isRecording ? "Dừng" : "Nói"}
              active={isRecording}
              locked={voice.state === "locked" && !isRecording}
              onClick={voice.state === "locked" && !isRecording ? () => openPaywall("limit_voice", billing.limits.voice.limit) : handleMicClick}
            />
            <ToolButton
              icon="k-camera"
              label="Ảnh"
              busy={isReadingImage}
              locked={image.state === "locked"}
              onClick={image.state === "locked" ? () => openPaywall("limit_image", billing.limits.image.limit) : handleImagePick}
            />
            {input.length > CHAR_LIMIT * 0.8 && (
              <span className="ml-auto cz-text-label tabular-nums" style={{ color: isOverLimit ? "var(--cz-coral-600)" : "var(--cz-ink-soft)" }}>
                {formatNumber(input.length)}/{formatNumber(CHAR_LIMIT)}
              </span>
            )}
          </div>

          {(imageError || voiceError || translateError) && (
            <p role="alert" className="px-4 pb-3 cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>
              {imageError || voiceError || translateError}
            </p>
          )}
          <ProCounterLine state={sentence} onUpgrade={() => openPaywall("limit_advanced_translate", billing.limits.advanced_translate?.limit)} />
        </Card>
      </section>

      <section aria-label="Kết quả dịch" aria-live="polite" className="flex flex-col gap-3 min-w-0">
        {isOverLimit ? (
          <Card><p className="cz-text-body" style={{ color: "var(--cz-coral-600)" }}>Văn bản quá dài — tối đa {formatNumber(CHAR_LIMIT)} ký tự.</p></Card>
        ) : hasDetail ? (
          <WordCard
            word={detailWord || input.trim()}
            meaning={translated}
            detail={wordDetail}
            loading={detailLoading}
            error={detailError}
            locked={dictionary.state === "locked" && !wordDetail && !detailLoading}
            onUnlock={() => openPaywall("limit_dictionary", billing.limits.dictionary?.limit)}
            onRetry={() => loadWordDetail(detailWord)}
            onClose={clear}
            canSave={Boolean(translated) && canSaveText(input)}
            saved={saved}
            onSave={save}
            onCopy={() => copy(translated || detailWord)}
          />
        ) : isTranslating ? (
          <Card className="flex items-center gap-3">
            <Icon name="k-spinner" size={22} className="cz-anim-pulse" />
            <span className="cz-text-body" style={{ color: "var(--cz-ink-soft)" }}>Đang dịch…</span>
          </Card>
        ) : translated ? (
          <SentenceCard
            source={input.trim()}
            translated={translated}
            onSpeak={() => speak(translated, tgtCode)}
            onSpeakSource={() => speak(input, srcCode)}
            onCopy={() => copy(translated)}
            onCopied={setCopied}
            canSave={canSaveText(input)}
            saved={saved}
            onSave={save}
            onDetail={isWord ? () => loadWordDetail(input) : null}
          />
        ) : (
          <Card className="hidden md:flex flex-col items-center gap-2 text-center" style={{ minHeight: 180, justifyContent: "center" }}>
            <Icon name="k-translate" size={40} />
            <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Bản dịch sẽ hiện ở đây</span>
          </Card>
        )}
      </section>

      {(saveToast || copied) && (
        <div className="fixed left-1/2 -translate-x-1/2 z-[300] bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6">
          {saveToast ? (
            <Toast icon="k-bookmark">Đã lưu vào Sổ từ +1</Toast>
          ) : (
            <Toast icon="k-copy">{copied}</Toast>
          )}
        </div>
      )}
    </>
  );
}

function LangSwitch({ src, tgt, isEN, onFlip }) {
  const pill = (code, name, strong) => (
    <span className="flex-1 flex items-center justify-center gap-2 cz-text-title-3" style={{ color: strong ? "var(--cz-leaf-700)" : "var(--cz-ink)" }}>
      <span aria-hidden="true" className="cz-text-label" style={{ background: strong ? "var(--cz-leaf-100)" : "var(--cz-sky-100)", borderRadius: 8, padding: "1px 7px" }}>{code}</span>
      {name}
    </span>
  );
  return (
    <div className="flex items-center gap-2 px-3 py-2.5" style={{ borderBottom: "2px solid var(--cz-line)" }}>
      {pill(isEN ? "EN" : "VI", src, false)}
      <IconButton icon="k-swap" label="Đổi chiều dịch" size={44} onClick={onFlip} style={{ background: "var(--cz-leaf-100)", color: "var(--cz-leaf-700)" }} />
      {pill(isEN ? "VI" : "EN", tgt, true)}
    </div>
  );
}

function Suggestions({ items, input, onPick }) {
  const exact = input.trim().toLowerCase();
  return (
    <ul
      role="listbox"
      aria-label="Gợi ý từ"
      className="absolute left-0 right-0 z-30 overflow-hidden"
      style={{ top: "100%", background: "var(--cz-card)", borderRadius: "0 0 var(--cz-radius-lg) var(--cz-radius-lg)", boxShadow: "var(--cz-shadow-card)" }}
    >
      {items.map((word, i) => (
        <li key={word} role="option" aria-selected={word === exact}>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(word)}
            className="w-full flex items-center gap-3 px-4 text-left cz-text-body"
            style={{ minHeight: 48, borderTop: i ? "2px solid var(--cz-line)" : "none", color: "var(--cz-ink)", background: "transparent" }}
          >
            <Icon name="k-search" size={18} style={{ color: "var(--cz-ink-ghost)" }} />
            <span className="flex-1">{word}</span>
            {word === exact && (
              <span className="cz-text-action" style={{ background: "var(--cz-leaf-100)", color: "var(--cz-leaf-700)", borderRadius: 999, padding: "1px 10px" }}>
                Xem nghĩa
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

// Nút công cụ (Dán / Nói / Ảnh): hết lượt → k-lock, bấm mở paywall đúng mã.
function ToolButton({ icon, label, onClick, locked = false, active = false, busy = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label={locked ? `${label} — hết lượt hôm nay, mở khoá với Pro` : label}
      className="cz-press relative inline-flex items-center gap-1.5 cz-text-action"
      style={{
        minHeight: 44,
        padding: "0 14px 0 8px",
        borderRadius: "var(--cz-radius-pill)",
        background: active ? "var(--cz-coral-100)" : "var(--cz-bg)",
        color: active ? "var(--cz-coral-600)" : "var(--cz-ink)",
        border: "2px solid var(--cz-line)",
        opacity: busy ? 0.6 : 1,
      }}
    >
      <Icon name={busy ? "k-spinner" : icon} size={24} className={busy ? "cz-anim-pulse" : undefined} />
      {label}
      {locked && (
        <span className="absolute -top-1.5 -right-1.5 grid place-items-center" style={{ width: 22, height: 22, borderRadius: 999, background: "var(--cz-butter-100)", boxShadow: "var(--cz-shadow-chip)" }}>
          <Icon name="k-lock" size={16} />
        </span>
      )}
    </button>
  );
}

// "Còn n lượt dịch câu hôm nay" khi ≤ 2, khoá khi hết (Free).
function ProCounterLine({ state, onUpgrade }) {
  if (state.state === "open") return null;
  const out = state.state === "locked";
  return (
    <div className="flex items-center gap-2 px-4 pb-3">
      <Icon name={out ? "k-lock" : "k-bolt"} size={20} />
      <span className="flex-1 cz-text-body-soft" style={{ color: out ? "var(--cz-coral-600)" : "var(--cz-ink-soft)" }}>
        {out ? "Hết lượt dịch câu hôm nay" : `Còn ${state.left} lượt dịch câu hôm nay`}
      </span>
      <button type="button" onClick={onUpgrade} className="cz-text-action underline" style={{ color: "var(--cz-leaf-700)", minHeight: 44 }}>
        Mở khoá với Pro
      </button>
    </div>
  );
}
