import Link from "next/link";
import Icon from "./Icon";

// Dòng cài đặt Cozy (spec §3.5 SettingRow): icon + tên + dòng tóm tắt + phần phải.
// `href` = điều hướng (Link), `onClick` = hành động (button), không có cả hai = dòng chứa control.
export default function SettingRow({ icon, title, subtitle, href, onClick, right, tone, external = false, busy = false }) {
  const danger = tone === "danger";
  const body = (
    <>
      {icon && <Icon name={icon} size={32} />}
      <span className="flex-1 min-w-0 text-left">
        <span className="block cz-text-body font-extrabold" style={{ color: danger ? "var(--cz-coral-600)" : "var(--cz-ink)" }}>{title}</span>
        {subtitle && <span className="block cz-text-body-soft mt-0.5" style={{ color: "var(--cz-ink-soft)" }}>{subtitle}</span>}
      </span>
      {right}
      {busy && <Icon name="k-spinner" size={22} className="cz-anim-pulse" />}
      {(href || onClick) && !right && !busy && !danger && <Icon name="k-chevron" size={20} />}
    </>
  );
  const cls = "cz-setting-row flex items-center gap-3 w-full px-4 py-3";
  if (href) {
    return (
      <Link href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={busy} aria-busy={busy || undefined} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

/** Nhóm dòng cài đặt: tiêu đề nhỏ + thẻ trắng, vạch ngăn giữa các dòng. */
export function SettingGroup({ title, footer, children }) {
  return (
    <section className="flex flex-col gap-2">
      {title && <h2 className="cz-text-label px-1" style={{ color: "var(--cz-ink-soft)" }}>{title}</h2>}
      <div className="cz-setting-group overflow-hidden" style={{ background: "var(--cz-card)", borderRadius: "var(--cz-radius-lg)", boxShadow: "var(--cz-shadow-card)" }}>
        {children}
      </div>
      {footer && <p className="cz-text-body-soft px-1" style={{ color: "var(--cz-ink-soft)" }}>{footer}</p>}
    </section>
  );
}
