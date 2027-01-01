import Icon from "./Icon";

// Huy hiệu Pro (spec §5): nền bơ, icon lá + sao, chữ ink.
export default function ProBadge({ size = "md" }) {
  const sm = size === "sm";
  return (
    <span
      className="inline-flex items-center whitespace-nowrap"
      style={{
        gap: 4,
        background: "var(--cz-butter)",
        color: "var(--cz-ink)",
        borderRadius: "var(--cz-radius-pill)",
        padding: sm ? "1px 8px 1px 2px" : "2px 10px 2px 3px",
        boxShadow: "0 2px 0 var(--cz-butter-600)",
        font: `800 ${sm ? 12 : 14}px/1.55 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif`,
      }}
    >
      <Icon name="k-pro" size={sm ? 18 : 22} />
      Pro
    </span>
  );
}
