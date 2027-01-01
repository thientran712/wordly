"use client";

import IconButton from "@/components/ui/cozy/IconButton";
import MemoryBar from "@/components/ui/cozy/MemoryBar";
import { speak } from "@/components/home/useTranslate";
import { speakLangOf } from "@/lib/learning/vocabulary";
import { nextReviewLabel } from "@/lib/learning/notebook";

// Hàng từ (spec §4.4 ⑨, mockup .wr): từ, nghĩa, MemoryBar, nhãn lần ôn tới, nút phát.
export function ReviewTag({ dueAt, now }) {
  const next = nextReviewLabel(dueAt, now);
  if (!next) return null;
  const due = next.tone === "due";
  return (
    <span
      className="cz-text-label whitespace-nowrap"
      style={{
        borderRadius: "var(--cz-radius-pill)",
        padding: "0 10px",
        background: due ? "var(--cz-coral-100)" : "var(--cz-mint-100)",
        color: "var(--cz-ink)",
      }}
    >
      {next.label}
    </span>
  );
}

export default function WordRow({ word, now, onOpen, first = false, showMemory = true }) {
  return (
    <li className="flex items-center gap-2" style={first ? undefined : { borderTop: "2px solid var(--cz-line)" }}>
      <button
        type="button"
        onClick={() => onOpen(word)}
        className="flex-1 min-w-0 flex flex-col text-left gap-0.5"
        style={{ minHeight: 56, justifyContent: "center", padding: "8px 0", color: "var(--cz-ink)" }}
      >
        <span className="cz-text-title-3 truncate">{word.source_text}</span>
        <span className="cz-text-body-soft line-clamp-2" style={{ color: "var(--cz-ink-soft)" }}>{word.translated_text}</span>
        {showMemory && (
          <span className="flex items-center gap-2 mt-1">
            <MemoryBar reviewCount={word.review_count ?? 0} state={word.state} />
            <ReviewTag dueAt={word.due_at} now={now} />
          </span>
        )}
      </button>
      <IconButton
        icon="k-speaker"
        label={`Phát âm ${word.source_text}`}
        size={44}
        iconSize={22}
        onClick={() => speak(word.source_text, speakLangOf(word))}
      />
    </li>
  );
}
