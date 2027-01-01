"use client";

import Card from "@/components/ui/cozy/Card";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import CefrTag from "@/components/ui/cozy/CefrTag";
import CozyButton from "@/components/ui/cozy/CozyButton";
import { speak } from "@/components/home/useTranslate";
import { cefrFromLevel } from "@/lib/ui/translate-view";

const POS_LABEL = {
  noun: "Danh từ", verb: "Động từ", adjective: "Tính từ", adverb: "Trạng từ", pronoun: "Đại từ",
  preposition: "Giới từ", conjunction: "Liên từ", interjection: "Thán từ", exclamation: "Thán từ",
};

// ② Thẻ từ (spec §4.2): thanh mini, từ + nghĩa chính + CEFR (khi có), IPA US/UK có nút phát,
// nghĩa đánh số + ví dụ, thanh hành động Lưu / Sao chép. "Hỏi Alex" ẩn (§9-D4).
// Hết lượt tra từ mới (Free) → phần nghĩa mờ + lớp khoá "Mở khoá với Pro".
export default function WordCard({
  word, meaning, detail, loading, error, locked, onUnlock, onRetry, onClose,
  canSave, saved, onSave, onCopy,
}) {
  const cefr = cefrFromLevel(detail?.level ?? detail?.cefr);
  return (
    <Card padding={0} className="flex flex-col">
      <div className="flex items-center gap-2 px-4 py-2" style={{ borderBottom: "2px solid var(--cz-line)" }}>
        <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Anh → Việt</span>
        <span className="flex-1 cz-text-label truncate" style={{ color: "var(--cz-ink)" }}>· {word}</span>
        <IconButton icon="k-close" label="Đóng thẻ từ" size={36} iconSize={18} onClick={onClose} />
      </div>

      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="cz-text-display" style={{ overflowWrap: "anywhere" }}>{word}</h2>
            {meaning && <p className="cz-text-title-3" style={{ color: "var(--cz-leaf-700)" }}>{meaning}</p>}
          </div>
          {cefr && <CefrTag level={cefr} showName />}
        </div>

        {(detail?.phoneticUs || detail?.phoneticUk || !detail) && (
          <div className="flex flex-wrap gap-2">
            <Ipa accent="US" ipa={detail?.phoneticUs} onPlay={() => speak(word, "en-US")} />
            <Ipa accent="UK" ipa={detail?.phoneticUk} onPlay={() => speak(word, "en-GB")} />
          </div>
        )}

        <div className="relative">
          {loading ? (
            <div className="flex items-center gap-2" style={{ color: "var(--cz-ink-soft)" }}>
              <Icon name="k-spinner" size={20} className="cz-anim-pulse" />
              <span className="cz-text-body-soft">Đang tra từ điển…</span>
            </div>
          ) : locked ? (
            <LockedOverlay onUnlock={onUnlock} />
          ) : error ? (
            <div className="flex items-center gap-3">
              <p className="flex-1 cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{error}</p>
              <CozyButton tone="white" icon="k-refresh" onClick={onRetry}>Thử lại</CozyButton>
            </div>
          ) : detail ? (
            <Meanings meanings={detail.meanings} />
          ) : null}
        </div>
      </div>

      <ActionBar canSave={canSave} saved={saved} onSave={onSave} onCopy={onCopy} />
    </Card>
  );
}

function Ipa({ accent, ipa, onPlay }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Phát âm giọng ${accent === "US" ? "Mỹ" : "Anh"}`}
      className="cz-press inline-flex items-center gap-2 cz-text-body"
      style={{ minHeight: 44, padding: "0 12px 0 6px", borderRadius: "var(--cz-radius-pill)", background: "var(--cz-sky-100)", color: "var(--cz-ink)" }}
    >
      <Icon name="k-speaker" size={24} />
      <span className="cz-text-label">{accent}</span>
      {ipa && <span style={{ fontFamily: "ui-monospace, monospace" }}>{ipa}</span>}
    </button>
  );
}

export function Meanings({ meanings = [] }) {
  return (
    <div className="flex flex-col gap-4">
      {meanings.map((m, mi) => (
        <div key={mi} className="flex flex-col gap-2">
          <span className="self-start cz-text-label" style={{ background: "var(--cz-lilac-100)", color: "var(--cz-lilac-600)", borderRadius: 999, padding: "1px 10px" }}>
            {POS_LABEL[m.pos] || m.pos}
          </span>
          <ol className="flex flex-col gap-2">
            {m.defs.map((d, di) => (
              <li key={di} className="flex gap-2">
                <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)", minWidth: 18 }}>{di + 1}.</span>
                <span className="flex flex-col gap-1">
                  <span className="cz-text-body">
                    {d.def_vi ? <b>{d.def_vi}</b> : d.def}
                    {d.def_vi && <span style={{ color: "var(--cz-ink-soft)" }}> — {d.def}</span>}
                  </span>
                  {d.example && (
                    <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", fontStyle: "italic", borderLeft: "3px solid var(--cz-leaf-100)", paddingLeft: 8 }}>
                      “{d.example}”
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

function LockedOverlay({ onUnlock }) {
  return (
    <div className="relative" style={{ minHeight: 140 }}>
      <div aria-hidden="true" className="flex flex-col gap-2" style={{ filter: "blur(5px)", opacity: 0.5 }}>
        <span className="cz-text-body">1. ████████ ██████ ████</span>
        <span className="cz-text-body">2. ██████ ████████████</span>
        <span className="cz-text-body">3. ████ ██████████ ███</span>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
        <Icon name="k-lock" size={32} />
        <span className="cz-text-body">Hết lượt tra từ mới hôm nay</span>
        <CozyButton tone="butter" icon="k-pro" onClick={onUnlock}>Mở khoá với Pro</CozyButton>
      </div>
    </div>
  );
}

// Thanh hành động dính đáy (trên thanh tab ở mobile).
export function ActionBar({ canSave, saved, onSave, onCopy, children }) {
  return (
    <div
      className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] md:bottom-0 flex items-center gap-2 p-3"
      style={{ background: "var(--cz-card)", borderTop: "2px solid var(--cz-line)", borderRadius: "0 0 var(--cz-radius-lg) var(--cz-radius-lg)" }}
    >
      {canSave && (
        <CozyButton tone={saved ? "mint" : "primary"} icon={saved ? "k-check" : "k-bookmark"} disabled={saved} onClick={onSave} className="flex-1">
          {saved ? "Đã lưu ✓" : "Lưu từ"}
        </CozyButton>
      )}
      <CozyButton tone="white" icon="k-copy" onClick={onCopy} className={canSave ? undefined : "flex-1"}>Sao chép</CozyButton>
      {children}
    </div>
  );
}
