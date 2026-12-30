import { cefrTone } from "@/lib/design/variants";

// Nhãn CEFR (spec §3.5). Giá trị không phải A1–C2 (vd "intermediate") → ẩn.
export default function CefrTag({ level, showName = false }) {
  const t = cefrTone(level);
  if (!t.label) return null;
  return (
    <span
      title={t.name}
      className="inline-flex items-center gap-1 whitespace-nowrap"
      style={{
        background: t.bg,
        color: t.fg,
        borderRadius: 8,
        padding: "1px 7px",
        font: '800 11px/1.6 var(--cz-font-nunito), "Nunito", system-ui, sans-serif',
      }}
    >
      {t.label}
      {showName && <span style={{ fontWeight: 700 }}>· {t.name}</span>}
    </span>
  );
}
