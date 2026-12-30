import { progressWidth } from "@/lib/design/variants";

// Thanh tiến độ (spec §3.5, mockup .bar). tone = tên màu token (mặc định leaf).
export default function ProgressBar({ value, max, label, tone = "leaf", height = 10 }) {
  const pct = progressWidth(value, max);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max > 0 ? max : 0}
      aria-valuenow={Number.isFinite(value) ? Math.max(0, Math.min(value, max > 0 ? max : 0)) : 0}
      style={{ height, borderRadius: 999, background: "var(--cz-line)", overflow: "hidden" }}
    >
      <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: `var(--cz-${tone})` }} />
    </div>
  );
}
