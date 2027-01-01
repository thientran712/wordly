import { formatVnd, monthlyEquivalent, yearlySavingsPercent } from "@/lib/billing/pro-ui";

// Hai thẻ gói (spec §5.2): Năm chọn sẵn ("Tiết kiệm X%", "≈ Y/tháng") và Tháng; chọn → viền + bóng bơ.
export default function PlanPicker({ prices, value, onChange }) {
  const savings = yearlySavingsPercent(prices.month, prices.year);
  const plans = [
    { key: "year", title: "Gói năm", price: formatVnd(prices.year), detail: `12 tháng · ≈ ${formatVnd(monthlyEquivalent(prices.year))}/tháng`, badge: savings > 0 ? `Tiết kiệm ${savings}%` : null },
    { key: "month", title: "Gói tháng", price: formatVnd(prices.month), detail: "1 tháng" },
  ];
  return (
    <div role="radiogroup" aria-label="Chọn gói" className="grid grid-cols-2 gap-3">
      {plans.map((p) => {
        const on = p.key === value;
        return (
          <button
            key={p.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(p.key)}
            className="cz-press relative flex flex-col items-start gap-0.5 p-3 text-left"
            style={{
              background: on ? "var(--cz-butter-100)" : "var(--cz-card)",
              borderRadius: "var(--cz-radius-lg)",
              border: "none",
              boxShadow: on ? "0 0 0 3px var(--cz-butter-600), 0 5px 0 var(--cz-butter-600)" : "var(--cz-shadow-card)",
              color: "var(--cz-ink)",
            }}
          >
            {p.badge && (
              <span className="cz-text-label absolute" style={{ top: -10, right: 10, background: "var(--cz-coral-600)", color: "#fff", borderRadius: 99, padding: "1px 8px" }}>{p.badge}</span>
            )}
            <span className="cz-text-action">{p.title}</span>
            <span className="cz-text-title-2">{p.price}</span>
            <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{p.detail}</span>
          </button>
        );
      })}
    </div>
  );
}
