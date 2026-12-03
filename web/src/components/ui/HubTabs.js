"use client";

// Thanh chọn mục con dạng viên thuốc — bản web của HubPicker iOS
// (design system: HubTabs). Trang giữ tab trên URL (?tab=) để chia sẻ link.
export default function HubTabs({ tabs, value, onChange, label }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex p-1 rounded-full max-w-full overflow-x-auto"
      style={{ background: "var(--surface)", border: "1px solid var(--card-border)" }}
    >
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className="no-min-h px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors"
            style={{
              background: on ? "var(--electric)" : "transparent",
              color: on ? "var(--on-electric)" : "var(--ink-soft)",
              fontWeight: on ? 700 : 600,
            }}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
