// Công tắc Cozy (spec §3.5): <button role="switch">, rãnh lá khi bật, núm trắng có bóng đặc.
export default function Switch({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex shrink-0 items-center disabled:cursor-not-allowed"
      style={{
        width: 52, height: 32, borderRadius: 99, border: "none", padding: 0,
        background: checked ? "var(--cz-leaf-600)" : "var(--cz-line-2)",
        opacity: disabled ? 0.5 : 1,
        transition: "background .15s",
      }}
    >
      <span
        aria-hidden="true"
        className="inline-block"
        style={{
          width: 26, height: 26, borderRadius: 99, background: "#fff", boxShadow: "0 2px 0 rgba(0,0,0,.15)",
          transform: checked ? "translateX(23px)" : "translateX(3px)", transition: "transform .15s",
        }}
      />
    </button>
  );
}

/** Nhóm nút chọn một (tần suất, giọng đọc…): rãnh nhạt, mục đang chọn nổi thẻ trắng. */
export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 p-1" style={{ background: "var(--cz-line)", borderRadius: "var(--cz-radius-pill)" }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.key)}
            className="flex-1 cz-text-action px-3 py-2"
            style={{ background: on ? "var(--cz-card)" : "transparent", borderRadius: "var(--cz-radius-pill)", boxShadow: on ? "var(--cz-shadow-chip)" : "none", color: on ? "var(--cz-ink)" : "var(--cz-ink-soft)", border: "none" }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
