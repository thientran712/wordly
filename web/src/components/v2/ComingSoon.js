import Link from "next/link";
import Icon from "@/components/ui/cozy/Icon";
import Card from "@/components/ui/cozy/Card";
import SpeechBubble from "@/components/ui/cozy/SpeechBubble";

// Màn "sắp có" có linh vật (spec §8 Phase 2): Hành trình (Phase 4), Thi đấu (Phase 6).
// `extra` = thẻ lối tắt (vd. Luyện nói tự do ở Hành trình).
export default function ComingSoon({ title, line, character = "c-mochi", extra }) {
  return (
    <div className="mx-auto w-full flex flex-col gap-6 px-4 py-6 md:py-10" style={{ maxWidth: 640 }}>
      <h1 className="cz-text-title-1" style={{ color: "var(--cz-ink)" }}>{title}</h1>
      <SpeechBubble character={character} animate>{line}</SpeechBubble>
      {extra}
    </div>
  );
}

export function ShortcutCard({ href, icon, title, description }) {
  return (
    <Link href={href} className="block cz-press" style={{ textDecoration: "none", color: "inherit" }}>
      <Card className="flex items-center gap-4">
        <span className="flex items-center justify-center" style={{ width: 56, height: 56, borderRadius: "var(--cz-radius-md)", background: "var(--cz-lilac-100)" }}>
          <Icon name={icon} size={36} />
        </span>
        <span className="flex-1 flex flex-col gap-1">
          <span className="cz-text-title-3">{title}</span>
          <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{description}</span>
        </span>
        <Icon name="k-chevron" size={22} style={{ color: "var(--cz-ink-soft)" }} />
      </Card>
    </Link>
  );
}
