"use client";

// Chi tiết một từ đã lưu / đã nhắc — bản web của SavedWordDetailSheet (iOS).
// Từ đơn tiếng Anh: tra từ điển AI để có đủ nghĩa, ví dụ; câu/cụm từ hoặc
// chiều VI→EN: chỉ hiện bản dịch đã lưu. Render với key={entry id} để mỗi từ
// có state riêng.
import { useEffect, useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import WordDefinitions from "@/components/ui/WordDefinitions";
import { lookupWord } from "@/lib/ai/dictionary-client";
import { canLookUpEntry, speakLangOf } from "@/lib/learning/vocabulary";
import { speak } from "@/lib/ui/speak";

export default function SavedWordDetail({ entry, onClose }) {
  const lookUp = canLookUpEntry(entry);
  const [lookup, setLookup] = useState(() => (lookUp ? { loading: true } : { loading: false }));

  useEffect(() => {
    if (!lookUp) return;
    const ctrl = new AbortController();
    lookupWord(entry.source_text, { signal: ctrl.signal }).then((r) => {
      if (!r.aborted) setLookup({ loading: false, detail: r.detail });
    });
    return () => ctrl.abort();
  }, [lookUp, entry.source_text]);

  const text = entry.source_text;
  return (
    <Modal onClose={onClose} maxWidth="32rem">
      <div className="flex items-center gap-3 pr-10 mb-4">
        <h2
          className={lookUp ? "text-3xl font-extrabold" : "text-xl font-bold"}
          style={{ color: "var(--ink)", wordBreak: "break-word" }}
        >
          {text}
        </h2>
        <Button
          variant="secondary"
          size="sm"
          icon={Volume2}
          iconOnly
          aria-label="Phát âm"
          onClick={() => speak(text, speakLangOf(entry))}
        />
      </div>

      {lookup.loading ? (
        <div className="flex justify-center py-6" style={{ color: "var(--electric)" }}>
          <Loader2 size={20} className="animate-spin" aria-label="Đang tra từ" />
        </div>
      ) : lookup.detail ? (
        // Alex đang tắt (như iOS alexPracticeEnabled=false) → bỏ nút "Hỏi AI"
        <WordDefinitions detail={{ ...lookup.detail, hasMoreMeanings: false }} />
      ) : (
        <div>
          <p className="text-[13px] font-bold mb-1" style={{ color: "var(--ink-soft)" }}>Nghĩa</p>
          <p className="text-base" style={{ color: "var(--ink)" }}>{entry.translated_text || "—"}</p>
        </div>
      )}
    </Modal>
  );
}
