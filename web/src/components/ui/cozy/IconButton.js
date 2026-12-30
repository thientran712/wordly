import Icon from "./Icon";
import { iconButtonProps } from "@/lib/design/variants";

// Nút chỉ có icon (spec §3.5). Bắt buộc `label` → aria-label (thiếu là ném lỗi).
export default function IconButton({ icon, label, size = 44, iconSize = 22, className, style, type = "button", ...rest }) {
  const p = iconButtonProps({ label, size });
  return (
    <button
      type={type}
      aria-label={p["aria-label"]}
      className={["cz-press inline-grid place-items-center", className].filter(Boolean).join(" ")}
      style={{
        ...p.style,
        borderRadius: "var(--cz-radius-sm)",
        background: "var(--cz-card)",
        color: "var(--cz-ink-soft)",
        boxShadow: "var(--cz-shadow-chip)",
        border: "none",
        cursor: "pointer",
        ...style,
      }}
      {...rest}
    >
      <Icon name={icon} size={iconSize} />
    </button>
  );
}
