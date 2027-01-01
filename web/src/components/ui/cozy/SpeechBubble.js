import Icon from "./Icon";

// Linh vật nói (spec §3.5, mockup .say). character = icon nhân vật (c-*).
// animate: linh vật nhấp nhô (tắt khi Giảm chuyển động — app/cozy.css).
export default function SpeechBubble({ character = "c-mochi", characterLabel, animate = false, children }) {
  return (
    <div className="flex items-end gap-2">
      <Icon name={character} size={56} title={characterLabel} className={animate ? "cz-anim-bob" : undefined} />
      <div
        style={{
          background: "var(--cz-card)",
          color: "var(--cz-ink)",
          borderRadius: "18px 18px 18px 5px",
          padding: "8px 12px",
          boxShadow: "var(--cz-shadow-chip)",
          font: '800 14px/1.45 var(--cz-font-nunito), "Nunito", system-ui, sans-serif',
        }}
      >
        {children}
      </div>
    </div>
  );
}
