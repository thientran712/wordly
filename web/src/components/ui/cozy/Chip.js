import Icon from "./Icon";

// Chip (Baloo 14, có icon) và Pill (Nunito 12.5, nhỏ hơn) — spec §3.5, mockup .chip/.pill.
export function Chip({ icon, children, className, style }) {
  return (
    <span
      className={["inline-flex items-center gap-1 whitespace-nowrap", className].filter(Boolean).join(" ")}
      style={{
        background: "var(--cz-card)",
        color: "var(--cz-ink)",
        borderRadius: "var(--cz-radius-pill)",
        padding: icon ? "3px 12px 3px 4px" : "3px 12px",
        boxShadow: "var(--cz-shadow-chip)",
        font: '800 14px/1.55 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif',
        ...style,
      }}
    >
      {icon && <Icon name={icon} size={24} />}
      {children}
    </span>
  );
}

export function Pill({ icon, children, className, style }) {
  return (
    <span
      className={["inline-flex items-center gap-1 whitespace-nowrap", className].filter(Boolean).join(" ")}
      style={{
        background: "var(--cz-card)",
        color: "var(--cz-ink)",
        borderRadius: "var(--cz-radius-pill)",
        padding: "4px 10px",
        boxShadow: "0 2px 0 var(--cz-line-2)",
        font: '800 12.5px/1.45 var(--cz-font-nunito), "Nunito", system-ui, sans-serif',
        ...style,
      }}
    >
      {icon && <Icon name={icon} size={18} />}
      {children}
    </span>
  );
}

export default Chip;
