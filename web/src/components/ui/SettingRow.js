"use client";

// Một dòng cài đặt: icon + tên + dòng tóm tắt + phần bên phải (mũi tên ›,
// công tắc…) — bản web của settingRow trong ProfileView.swift. Thêm vào
// components/ui vì trang Cá nhân và 2 trang con dùng ~12 dòng cùng kiểu; viết
// tay từng dòng sẽ lệch nhau. Dòng điều hướng dùng `href` (next/link), dòng
// hành động dùng `onClick` (<button>), dòng chỉ chứa control (công tắc) thì
// không truyền cả hai — đúng luật "nút làm việc, link điều hướng".
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function SettingRow({ icon: Icon, iconColor = "var(--electric-text)", title, subtitle, href, onClick, right, external = false, tone }) {
  const titleColor = tone === "danger" ? "var(--error-text)" : "var(--ink)";
  const body = (
    <>
      {Icon && (
        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--hover-bg)", color: iconColor }}>
          <Icon size={16} />
        </span>
      )}
      <span className="flex-1 min-w-0 text-left">
        <span className="block text-[15px] font-medium" style={{ color: titleColor }}>{title}</span>
        {subtitle && <span className="block text-xs truncate mt-0.5" style={{ color: "var(--ink-soft)" }}>{subtitle}</span>}
      </span>
      {right}
      {href && !right && <ChevronRight size={16} className="shrink-0" style={{ color: "var(--ink-ghost)" }} />}
    </>
  );
  const cls = "no-min-h flex items-center gap-3 w-full px-4 py-3 transition-colors";

  if (href) {
    return (
      <Link href={href} className={`${cls} hover:bg-(--hover-bg)`} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${cls} hover:bg-(--hover-bg)`}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

/** Nhóm dòng trong một thẻ, có tiêu đề nhỏ phía trên (như Section của Form iOS). */
export function SettingGroup({ title, footer, children }) {
  return (
    <section className="mb-5">
      {title && <h2 className="text-xs font-bold uppercase tracking-wider mb-2 px-1" style={{ color: "var(--ink-soft)" }}>{title}</h2>}
      <div className="rounded-2xl overflow-hidden divide-y divide-(--divider)" style={{ background: "var(--surface)", border: "1px solid var(--card-border)" }}>
        {children}
      </div>
      {footer && <p className="text-xs mt-2 px-1" style={{ color: "var(--ink-soft)" }}>{footer}</p>}
    </section>
  );
}
