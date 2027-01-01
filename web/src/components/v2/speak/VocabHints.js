"use client";

// Gợi ý 2 từ vựng (AI) cho câu vừa quay — bản Cozy của VocabSuggestions (lát G).
// Lỗi / không có từ → không hiện gì (tính năng phụ, không chặn luồng quay + nói).
// Phát âm qua speak() chung (TTS cache, dự phòng giọng trình duyệt).
import Card from "@/components/ui/cozy/Card";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import { speak } from "@/lib/ui/speak";

export default function VocabHints({ words, loading }) {
  if (!loading && (!words || words.length === 0)) return null;
  return (
    <Card padding={14} className="flex flex-col gap-3">
      <span className="flex items-center gap-1.5 cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>
        <Icon name="k-sparkle" size={20} /> Gợi ý từ vựng
      </span>
      {loading ? (
        <div aria-busy="true" className="flex flex-col gap-2.5">
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-col gap-1.5 cz-anim-pulse">
              <div style={{ height: 16, width: 96, borderRadius: 6, background: "var(--cz-line)" }} />
              <div style={{ height: 12, width: "100%", borderRadius: 6, background: "var(--cz-line)" }} />
            </div>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {words.map((w, i) => (
            <li key={i} className="flex items-start gap-2">
              <IconButton icon="k-speaker" label={`Phát âm ${w.word}`} onClick={() => speak(w.word, "en")} size={44} iconSize={20} />
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="flex items-baseline gap-2 flex-wrap">
                  <span className="cz-text-title-3">{w.word}</span>
                  {w.ipa && <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{w.ipa}</span>}
                </span>
                {w.meaning_vi && <span className="cz-text-body">{w.meaning_vi}</span>}
                {w.example && <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>&ldquo;{w.example}&rdquo;</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
