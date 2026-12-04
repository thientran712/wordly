"use client";

import Badge from "@/components/ui/Badge";

// Thẻ chọn gói Pro (design system: PlanCard). Tổng tiền thật là chữ to nhất.
export default function PlanCard({ title, price, detail, badge, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="text-left rounded-2xl p-4 w-full transition-colors"
      style={{
        background: selected ? "var(--green-subtle)" : "var(--card-bg)",
        border: selected ? "2px solid var(--electric)" : "1px solid var(--card-border)",
        padding: selected ? "15px" : "16px",
        color: "var(--ink)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold">{title}</span>
        {badge && <Badge tone="accent">{badge}</Badge>}
      </div>
      <div className="mt-2 font-extrabold whitespace-nowrap" style={{ fontSize: "clamp(26px, 4vw, 32px)", lineHeight: 1.1 }}>{price}</div>
      <div className="text-[13px] mt-1" style={{ color: "var(--ink-soft)" }}>{detail}</div>
    </button>
  );
}
