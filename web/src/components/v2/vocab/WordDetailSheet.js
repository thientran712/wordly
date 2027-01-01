"use client";

import { useEffect, useState } from "react";
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import MemoryBar from "@/components/ui/cozy/MemoryBar";
import { Meanings } from "@/components/v2/translate/WordCard";
import { speak } from "@/lib/ui/speak";
import { entrySpeakLang } from "@/lib/ui/voice";
import { lookupWord } from "@/lib/ai/dictionary-client";
import { canLookUpEntry } from "@/lib/learning/vocabulary";
import { ReviewTag } from "./WordRow";

const RATINGS = [
  { key: "easy", label: "Nhớ rồi", tone: "mint" },
  { key: "hard", label: "Còn khó", tone: "coral" },
  { key: "skip_longer", label: "Nhắc thưa hơn", tone: "white" },
];

// Chi tiết từ (spec §4.4 ⑨): phát âm, sao chép, ghim/bỏ ghim (nguồn widget/thông báo),
// xoá có hoàn tác, Nhớ rồi / Còn khó / Nhắc thưa hơn (PATCH /api/learning/schedule).
// `personal` = từ của chính mình (có lịch ôn); từ kho trong "Đã nhắc" chỉ xem được.
// Render với key={id} để mỗi từ có state riêng.
export default function WordDetailSheet({ word, personal, now, pinned, canPin, onTogglePin, onRate, onDelete, onClose }) {
  const lookUp = canLookUpEntry(word);
  const [lookup, setLookup] = useState(() => (lookUp ? { loading: true } : { loading: false }));
  const [current, setCurrent] = useState(word);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!lookUp) return;
    const ctrl = new AbortController();
    lookupWord(word.source_text, { signal: ctrl.signal }).then((r) => {
      if (!r.aborted) setLookup({ loading: false, detail: r.detail });
    });
    return () => ctrl.abort();
  }, [lookUp, word.source_text]);

  const text = current.source_text;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Đã sao chép");
    } catch {
      setNote("Không sao chép được");
    }
  };

  const pin = async () => {
    setBusy("pin");
    const r = await onTogglePin(current.id);
    setBusy(null);
    setNote(r === "limit" ? "Tối đa 30 từ ghim" : r === "error" ? "Không lưu được, thử lại nhé." : r === "pinned" ? "Đã ghim lên widget" : "Đã bỏ ghim");
  };

  const rate = async (key) => {
    setBusy(key);
    try {
      const next = await onRate(current, key);
      setCurrent(next);
      setNote(`Hẹn ôn lại sau ${next.scheduled_days} ngày`);
    } catch {
      setNote("Chưa lưu được, thử lại nhé.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <BottomSheet open onClose={onClose} ariaLabel={`Chi tiết từ ${text}`}>
      <div className="flex flex-col gap-4 pt-1" style={{ color: "var(--cz-ink)" }}>
        <div className="flex items-start gap-2 pr-12">
          <h2 className={lookUp ? "cz-text-display flex-1 min-w-0" : "cz-text-title-2 flex-1 min-w-0"} style={{ overflowWrap: "anywhere" }}>
            {text}
          </h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <IconButton icon="k-speaker" label="Phát âm" onClick={() => speak(text, entrySpeakLang(current))} />
          <IconButton icon="k-copy" label="Sao chép" onClick={copy} />
          {canPin && (
            <CozyButton tone={pinned ? "sky" : "white"} icon="k-pin" loading={busy === "pin"} onClick={pin} aria-pressed={pinned}>
              {pinned ? "Đã ghim" : "Ghim"}
            </CozyButton>
          )}
          {personal && (
            <span className="flex items-center gap-2 ml-auto">
              <MemoryBar reviewCount={current.review_count ?? 0} state={current.state} />
              <ReviewTag dueAt={current.due_at} now={now} />
            </span>
          )}
        </div>

        {lookup.loading ? (
          <div className="flex items-center gap-2" style={{ color: "var(--cz-ink-soft)" }}>
            <Icon name="k-spinner" size={20} className="cz-anim-pulse" />
            <span className="cz-text-body-soft">Đang tra từ điển…</span>
          </div>
        ) : lookup.detail ? (
          <Meanings meanings={lookup.detail.meanings} />
        ) : (
          <div className="flex flex-col gap-1">
            <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Nghĩa</span>
            <p className="cz-text-body">{current.translated_text || "—"}</p>
          </div>
        )}

        {personal && (
          <div className="flex flex-col gap-2">
            <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Bạn nhớ từ này thế nào?</span>
            <div className="grid grid-cols-3 gap-2">
              {RATINGS.map((r) => (
                <CozyButton key={r.key} tone={r.tone} loading={busy === r.key} disabled={busy !== null && busy !== r.key} onClick={() => rate(r.key)}>
                  {r.label}
                </CozyButton>
              ))}
            </div>
          </div>
        )}

        {note && <p role="status" className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{note}</p>}

        {personal && (
          <CozyButton tone="ghost" icon="k-trash" onClick={() => onDelete(current)}>Xoá khỏi Sổ từ</CozyButton>
        )}
      </div>
    </BottomSheet>
  );
}
