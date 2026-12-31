"use client";

import Card from "@/components/ui/cozy/Card";
import IconButton from "@/components/ui/cozy/IconButton";
import CozyButton from "@/components/ui/cozy/CozyButton";
import { ActionBar } from "./WordCard";

// ③ Thẻ câu (spec §4.2): câu gốc, bản dịch, phát / sao chép / chia sẻ.
// Chia sẻ: Web Share API; trình duyệt không có thì sao chép. Giải mã câu / sắc thái là ★ (Phase 4).
export default function SentenceCard({
  source, translated, onSpeak, onSpeakSource, onCopy, onCopied, canSave, saved, onSave, onDetail,
}) {
  const share = async () => {
    const text = `${source}\n→ ${translated}`;
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* người dùng huỷ */ }
      return;
    }
    try { await navigator.clipboard.writeText(text); onCopied?.("Đã sao chép để chia sẻ"); }
    catch { onCopied?.("Không sao chép được"); }
    setTimeout(() => onCopied?.(null), 2000);
  };

  return (
    <Card padding={0} className="flex flex-col">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-2">
          <p className="flex-1 cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", overflowWrap: "anywhere" }}>{source}</p>
          <IconButton icon="k-speaker" label="Phát câu gốc" size={40} iconSize={20} onClick={onSpeakSource} />
        </div>
        <div className="flex items-start gap-2">
          <p className="flex-1 cz-text-title-2" style={{ overflowWrap: "anywhere" }}>{translated}</p>
          <IconButton icon="k-speaker" label="Phát bản dịch" size={44} onClick={onSpeak} style={{ background: "var(--cz-leaf-100)", color: "var(--cz-leaf-700)" }} />
        </div>
        {onDetail && (
          <CozyButton tone="sky" icon="k-book" onClick={onDetail} className="self-start">Xem nghĩa chi tiết</CozyButton>
        )}
      </div>
      <ActionBar canSave={canSave} saved={saved} onSave={onSave} onCopy={onCopy}>
        <IconButton icon="k-share" label="Chia sẻ bản dịch" onClick={share} />
      </ActionBar>
    </Card>
  );
}
