import Icon from "@/components/ui/cozy/Icon";
import ProBadge from "@/components/ui/cozy/ProBadge";
import { JOURNEY_GOAL_LABELS } from "@/lib/profile/me";

// Danh thiếp (spec §4.5). Trước phase 5/6 chỉ có tên, CEFR, mục tiêu (+ Pro); không streak.
export default function IdCard({ card, email, pro, onEdit }) {
  return (
    <div
      className="relative overflow-hidden p-4"
      style={{
        borderRadius: 26,
        color: "#fff",
        background: "linear-gradient(140deg, var(--cz-leaf-600), var(--cz-leaf-700))",
        boxShadow: "0 6px 0 var(--cz-leaf-700)",
      }}
    >
      <span aria-hidden="true" className="absolute rounded-full" style={{ right: -30, top: -40, width: 150, height: 150, background: "rgba(255,255,255,.12)" }} />
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Sửa tên: ${card.name}`}
        className="cz-press absolute inline-flex items-center justify-center"
        style={{ right: 10, top: 10, width: 40, height: 40, borderRadius: 12, background: "#fff", zIndex: 2 }}
      >
        <Icon name="k-pencil" size={24} />
      </button>
      <div className="relative flex items-center gap-3 pr-12" style={{ zIndex: 1 }}>
        <span className="grid place-items-center shrink-0" style={{ width: 70, height: 70, borderRadius: 24, background: "#fff", boxShadow: "0 3px 0 rgba(0,0,0,.12)" }}>
          <Icon name="c-mochi" size={62} />
        </span>
        <div className="min-w-0 flex flex-col gap-1">
          <span className="cz-text-title-2 truncate" style={{ opacity: card.named ? 1 : 0.85 }}>{card.name}</span>
          {email && <span className="cz-text-body-soft truncate" style={{ color: "rgba(255,255,255,.9)" }}>{email}</span>}
          <span className="flex flex-wrap gap-1.5">
            {card.cefr && <Meta icon="k-target">{card.cefr}</Meta>}
            <Meta icon="k-path">{JOURNEY_GOAL_LABELS[card.goal]}</Meta>
            {pro && <ProBadge size="sm" />}
          </span>
        </div>
      </div>
    </div>
  );
}

function Meta({ icon, children }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap"
      style={{ background: "#fff", color: "var(--cz-ink)", borderRadius: 99, padding: "1px 8px 1px 3px", font: '800 12px/1.55 var(--cz-font-baloo), "Baloo 2", system-ui, sans-serif' }}
    >
      <Icon name={icon} size={18} />
      {children}
    </span>
  );
}
