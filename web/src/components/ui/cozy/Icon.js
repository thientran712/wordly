import { iconProps } from "@/lib/design/icon-props";

// Icon Cozy từ sprite /icons/sprite.svg (spec 2026-12-28 §3.6).
// title → icon mang nghĩa (role="img"); không title → trang trí (aria-hidden).
// Icon nét (k-swap, k-close…) nhuộm theo `color` của phần tử cha.
export default function Icon({ name, size = 24, title, className, style }) {
  const { svg, title: label, href } = iconProps({ name, size, title });
  return (
    <svg {...svg} className={className} style={{ flexShrink: 0, ...style }}>
      {label && <title>{label}</title>}
      <use href={href} />
    </svg>
  );
}
