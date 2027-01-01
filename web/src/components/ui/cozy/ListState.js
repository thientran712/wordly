import Icon from "./Icon";
import CozyButton from "./CozyButton";

// Trạng thái danh sách (spec §3.5): đang tải / trống / lỗi, mỗi cái có linh vật.
const LOOK = {
  loading: { character: "c-mochi", role: "status", anim: "cz-anim-bob" },
  empty: { character: "c-bun", role: undefined, anim: undefined },
  error: { character: "c-cat", role: "alert", anim: undefined },
};

export default function ListState({ state = "empty", title, description, actionLabel, onAction }) {
  const look = LOOK[state] ?? LOOK.empty;
  return (
    <div role={look.role} className="flex flex-col items-center text-center" style={{ gap: 8, padding: "24px 16px", color: "var(--cz-ink)" }}>
      <Icon name={look.character} size={88} className={look.anim} />
      {title && <p className="cz-text-title-3">{title}</p>}
      {description && <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", maxWidth: 320 }}>{description}</p>}
      {actionLabel && (
        <CozyButton tone={state === "error" ? "white" : "primary"} icon={state === "error" ? "k-refresh" : undefined} onClick={onAction}>
          {actionLabel}
        </CozyButton>
      )}
    </div>
  );
}
