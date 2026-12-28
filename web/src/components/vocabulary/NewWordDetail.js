"use client";

// Chi tiết một từ trong kho — bản web của TopicWordDetailSheet (iOS). Lưu từ là
// bước kích hoạt (từ đã lưu mới vào quiz + widget) → nút chính. Nghĩa lưu kèm
// phải là tiếng Việt, lấy từ /api/dictionary (từ trong kho tra miễn phí).
import { useEffect, useState } from "react";
import { Bookmark, Check, Volume2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { lookupWord } from "@/lib/ai/dictionary-client";
import { shortMeaningVi } from "@/lib/learning/vocabulary";
import { speak } from "@/lib/ui/speak";

const ACCENTS = [
  { lang: "en-US", label: "🇺🇸 US" },
  { lang: "en-GB", label: "🇬🇧 UK" },
];

export default function NewWordDetail({ word, onClose }) {
  const [vi, setVi] = useState({ loading: true, value: null });
  const [save, setSave] = useState("idle"); // idle | saving | saved | error

  useEffect(() => {
    const ctrl = new AbortController();
    lookupWord(word.word, { signal: ctrl.signal }).then((r) => {
      if (!r.aborted) setVi({ loading: false, value: shortMeaningVi(r.detail) });
    });
    return () => ctrl.abort();
  }, [word.word]);

  const saveWord = async () => {
    setSave("saving");
    try {
      const res = await fetch("/api/translate-history", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_text: word.word, translated_text: vi.value, direction: "EN→VI" }),
      });
      // 402 (đủ 30 từ): paywall toàn cục tự mở — không báo lỗi trùng
      if (res.status === 402) return setSave("idle");
      setSave(res.ok ? "saved" : "error");
    } catch {
      setSave("error");
    }
  };

  const en = (word.def_en || "").trim();
  const main = vi.value || en;
  const notes = (word.usage_notes || "").trim();

  return (
    <Modal onClose={onClose} maxWidth="32rem">
      <div className="flex flex-col gap-4">
        <div className="flex items-center flex-wrap gap-2 pr-10">
          <h2 className="text-3xl font-extrabold" style={{ color: "var(--ink)" }}>{word.word}</h2>
          {word.pos && <Badge>{word.pos}</Badge>}
          {word.level && <Badge tone="accent">{word.level}</Badge>}
        </div>

        <div className="flex gap-2">
          {ACCENTS.map((a) => (
            <Button key={a.lang} variant="secondary" size="sm" icon={Volume2} onClick={() => speak(word.word, a.lang)}>
              {a.label}
            </Button>
          ))}
        </div>

        {main && (
          <Field title="Nghĩa">
            <p className="font-semibold" style={{ color: "var(--ink)" }}>{main}</p>
            {vi.value && en && <p className="text-[13px] mt-0.5" style={{ color: "var(--ink-soft)" }}>{en}</p>}
          </Field>
        )}
        {word.ex_en && (
          <Field title="Ví dụ">
            <p className="text-[15px]" style={{ color: "var(--blue-text)" }}>&ldquo;{word.ex_en}&rdquo;</p>
          </Field>
        )}
        {word.collocations?.length > 0 && (
          <Field title="Cụm từ hay đi kèm">
            <div className="flex flex-wrap gap-2">
              {word.collocations.map((c) => (
                <span key={c} className="px-2.5 py-1 rounded-full text-[13px]" style={{ background: "var(--hover-bg)", color: "var(--ink)" }}>
                  {c}
                </span>
              ))}
            </div>
          </Field>
        )}
        {notes && (
          <Field title="Lưu ý khi dùng">
            <p className="text-[15px]" style={{ color: "var(--ink)" }}>{notes}</p>
          </Field>
        )}

        <div>
          <Button
            size="lg"
            fullWidth
            icon={save === "saved" ? Check : Bookmark}
            disabled={save === "saved" || save === "saving" || vi.loading || !vi.value}
            onClick={saveWord}
          >
            {save === "saved" ? "Đã lưu" : save === "saving" ? "Đang lưu…" : "Lưu từ này"}
          </Button>
          {save === "error" && (
            <p role="alert" className="text-[13px] mt-2 text-center" style={{ color: "var(--error-text)" }}>
              Không lưu được, thử lại nhé.
            </p>
          )}
          {!vi.loading && !vi.value && (
            <p className="text-[13px] mt-2 text-center" style={{ color: "var(--ink-soft)" }}>
              Chưa có nghĩa tiếng Việt để lưu từ này.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Field({ title, children }) {
  return (
    <div>
      <p className="text-[13px] font-bold mb-1" style={{ color: "var(--ink-soft)" }}>{title}</p>
      {children}
    </div>
  );
}
