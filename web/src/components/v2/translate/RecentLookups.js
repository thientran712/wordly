import Card from "@/components/ui/cozy/Card";
import Icon from "@/components/ui/cozy/Icon";

// Chip "Vừa tra" (spec §4.2): mục lịch sử gần nhất; "Xem hết" mở sheet Lịch sử.
export default function RecentLookups({ items, onPick, onSeeAll }) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Icon name="k-history" size={28} />
        <h2 className="flex-1 cz-text-title-3">Vừa tra</h2>
        <button type="button" onClick={onSeeAll} className="cz-text-action underline" style={{ color: "var(--cz-leaf-700)", minHeight: 44 }}>
          Xem hết
        </button>
      </div>
      {items.length === 0 ? (
        <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Từ bạn tra sẽ hiện ở đây.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((r) => (
            <li key={`${r.direction}|${r.text}`}>
              <button
                type="button"
                onClick={() => onPick(r)}
                className="cz-press inline-flex items-center gap-1 cz-text-action"
                style={{ minHeight: 44, padding: "0 14px", borderRadius: "var(--cz-radius-pill)", background: "var(--cz-bg)", border: "2px solid var(--cz-line)", color: "var(--cz-ink)", maxWidth: 220 }}
              >
                <span className="truncate">{r.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
