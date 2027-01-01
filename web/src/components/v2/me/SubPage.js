import Link from "next/link";
import Icon from "@/components/ui/cozy/Icon";
import { ROUTES } from "@/lib/routes";

// Khung trang con của Tôi: nút về Tôi, tiêu đề, trạng thái "Đã lưu" (tự lưu).
export default function SubPage({ title, saved, children }) {
  return (
    <div className="mx-auto w-full flex flex-col gap-5 px-4 py-5 md:py-8" style={{ maxWidth: 560, color: "var(--cz-ink)" }}>
      <header className="flex items-center gap-3">
        <Link
          href={ROUTES.me}
          aria-label="Về Tôi"
          className="cz-press inline-flex items-center justify-center shrink-0"
          style={{ width: 44, height: 44, borderRadius: "var(--cz-radius-pill)", background: "var(--cz-card)", boxShadow: "var(--cz-shadow-chip)", color: "var(--cz-ink)" }}
        >
          <Icon name="k-back" size={22} />
        </Link>
        <div className="flex flex-col flex-1 min-w-0">
          <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Tôi</span>
          <h1 className="cz-text-title-2">{title}</h1>
        </div>
        {saved && (
          <span role="status" className="inline-flex items-center gap-1 cz-text-action" style={{ color: "var(--cz-leaf-700)" }}>
            <Icon name="k-check" size={20} /> {saved}
          </span>
        )}
      </header>
      {children}
    </div>
  );
}

export function LoadingRows() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      {[0, 1, 2].map((i) => <div key={i} className="cz-anim-pulse" style={{ height: 56, borderRadius: "var(--cz-radius-lg)", background: "var(--cz-line)" }} />)}
    </div>
  );
}
