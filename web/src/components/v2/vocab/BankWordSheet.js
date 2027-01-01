"use client";

// Chi tiết một từ trong Kho từ (lát G) — logic ở useNewWordDetail (dùng chung với NewWordDetail v1):
// nghĩa tiếng Việt tra qua từ điển, "Lưu từ này" đưa từ vào Sổ từ (quiz + widget).
import BottomSheet from "@/components/ui/cozy/BottomSheet";
import CefrTag from "@/components/ui/cozy/CefrTag";
import { Pill } from "@/components/ui/cozy/Chip";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import { useNewWordDetail } from "@/components/vocabulary/useNewWordDetail";
import { speak } from "@/lib/ui/speak";

const ACCENTS = [
  { lang: "en-US", label: "US", icon: "f-us" },
  { lang: "en-GB", label: "UK", icon: "f-uk" },
];

export default function BankWordSheet({ word, onClose }) {
  const { vi, save, saveWord, en, main, notes } = useNewWordDetail(word);

  return (
    <BottomSheet onClose={onClose} ariaLabel={`Chi tiết từ ${word.word}`}>
      <div className="flex flex-col gap-4 pt-1 pb-2" style={{ color: "var(--cz-ink)" }}>
        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 pr-12">
          <h2 className="cz-text-display" style={{ overflowWrap: "anywhere" }}>{word.word}</h2>
          {word.pos && <span className="cz-text-body" style={{ color: "var(--cz-ink-soft)" }}>{word.pos}</span>}
          <CefrTag level={word.level} showName />
        </div>

        <div className="flex gap-2">
          {ACCENTS.map((a) => (
            <CozyButton key={a.lang} tone="white" icon={a.icon} onClick={() => speak(word.word, a.lang)} aria-label={`Phát âm ${a.label}`}>
              <Icon name="k-speaker" size={20} style={{ color: "var(--cz-ink-soft)" }} />
              {a.label}
            </CozyButton>
          ))}
        </div>

        {vi.loading && !main ? (
          <div className="flex items-center gap-2" style={{ color: "var(--cz-ink-soft)" }}>
            <Icon name="k-spinner" size={20} className="cz-anim-pulse" />
            <span className="cz-text-body-soft">Đang tra nghĩa…</span>
          </div>
        ) : main ? (
          <Field title="Nghĩa">
            <p className="cz-text-title-3">{main}</p>
            {vi.value && en && <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{en}</p>}
          </Field>
        ) : null}
        {word.ex_en && (
          <Field title="Ví dụ">
            <p className="cz-text-body px-3 py-2" style={{ background: "var(--cz-sky-100)", borderRadius: "var(--cz-radius-md)" }}>
              &ldquo;{word.ex_en}&rdquo;
            </p>
          </Field>
        )}
        {word.collocations?.length > 0 && (
          <Field title="Cụm từ hay đi kèm">
            <div className="flex flex-wrap gap-2">
              {word.collocations.map((c) => <Pill key={c}>{c}</Pill>)}
            </div>
          </Field>
        )}
        {notes && (
          <Field title="Lưu ý khi dùng">
            <p className="cz-text-body">{notes}</p>
          </Field>
        )}

        <div className="flex flex-col gap-2">
          <CozyButton
            size="lg"
            block
            icon={save === "saved" ? "k-check" : "k-bookmark"}
            loading={save === "saving"}
            disabled={save === "saved" || vi.loading || !vi.value}
            onClick={saveWord}
          >
            {save === "saved" ? "Đã lưu" : save === "saving" ? "Đang lưu…" : "Lưu từ này"}
          </CozyButton>
          {save === "error" && (
            <p role="alert" className="cz-text-body-soft text-center px-3 py-1.5" style={{ color: "var(--cz-ink)", background: "var(--cz-coral-100)", borderRadius: "var(--cz-radius-md)" }}>Không lưu được, thử lại nhé.</p>
          )}
          {!vi.loading && !vi.value && (
            <p className="cz-text-body-soft text-center" style={{ color: "var(--cz-ink-soft)" }}>Chưa có nghĩa tiếng Việt để lưu từ này.</p>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}

function Field({ title, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{title}</span>
      {children}
    </div>
  );
}
