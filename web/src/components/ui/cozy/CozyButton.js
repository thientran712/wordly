import Icon from "./Icon";
import { buttonVariant } from "@/lib/design/variants";

// Nút Cozy (spec §3.5): primary | sky | mint | lilac | butter | coral | white | ghost,
// size md | lg. Nhấn lún, loading → aria-busy + khoá bấm.
export default function CozyButton({
  tone = "primary", size = "md", icon, loading = false, disabled = false, block = false,
  type = "button", children, className, style, ...rest
}) {
  const v = buttonVariant({ tone, size, disabled, loading, block });
  return (
    <button
      type={type}
      disabled={v.disabled}
      aria-busy={v["aria-busy"]}
      className={[v.className, className].filter(Boolean).join(" ")}
      style={{ ...v.style, ...style }}
      {...rest}
    >
      {loading ? (
        <Icon name="k-spinner" size={v.iconSize} className="cz-anim-pulse" />
      ) : (
        icon && <Icon name={icon} size={v.iconSize} />
      )}
      {children}
    </button>
  );
}
