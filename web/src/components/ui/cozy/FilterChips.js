"use client";

import { useEffect, useRef } from "react";

// Hàng chip lọc (spec §3.5, mockup .fchips). Mỗi chip là nút bật/tắt
// (aria-pressed); chỉ một chip được chọn.
export default function FilterChips({ options, value, onChange, label }) {
  // Chip đang chọn nằm ngoài khung (vd. mở thẳng ?chip=reminded trên điện thoại) → cuộn ngang tới nó.
  const rowRef = useRef(null);
  useEffect(() => {
    const row = rowRef.current;
    const on = row?.querySelector('[aria-pressed="true"]');
    if (!row || !on) return;
    const left = on.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft || left + on.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollLeft = Math.max(0, left - 16);
    }
  }, [value]);
  return (
    <div ref={rowRef} role="group" aria-label={label} className="flex gap-2 overflow-x-auto pb-1.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange?.(o.value)}
            className="cz-press whitespace-nowrap"
            style={{
              minHeight: 44,
              padding: "6px 14px",
              border: "none",
              cursor: "pointer",
              borderRadius: "var(--cz-radius-pill)",
              background: on ? "var(--cz-leaf-600)" : "var(--cz-card)",
              color: on ? "var(--cz-card)" : "var(--cz-ink)",
              boxShadow: on ? "0 3px 0 var(--cz-leaf-700)" : "var(--cz-shadow-chip)",
              font: '800 18px/1.55 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif',
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
