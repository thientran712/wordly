"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/cozy/Icon";
import { TABS, ROUTES } from "@/lib/routes";
import { shellChrome, tabAction } from "@/lib/ui/shell";
import GuestInvite from "./GuestInvite";

// Vỏ UI Cozy (spec §4.0): ≥ 768px TopNav, < 768px thanh tab dưới (thay hamburger).
// Chip hộp thư bật ở Phase 3; Lv + chuỗi ngày ở Phase 5.
export default function AppShell({ signedIn, children }) {
  const path = usePathname();
  const { nav, active } = shellChrome(path);
  const [invite, setInvite] = useState(null);

  if (!nav) return <main id="main">{children}</main>;

  const onTab = (e, tab) => {
    if (tabAction(tab.key, signedIn) === "invite") {
      e.preventDefault();
      setInvite(tab.key);
    }
  };

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] cz-text-label" style={{ background: "var(--cz-card)", padding: 8, borderRadius: 12 }}>
        Bỏ qua thanh điều hướng
      </a>
      <header
        className="hidden md:flex sticky top-0 z-50 items-center gap-6 px-6"
        style={{ height: 68, background: "var(--cz-bg)", borderBottom: "2px solid var(--cz-line)" }}
      >
        <Link href={ROUTES.translate} className="flex items-center gap-2" aria-label="Wordly, về trang Dịch">
          <Icon name="c-mochi" size={40} />
          <span className="cz-text-title-2" style={{ color: "var(--cz-ink)" }}>Wordly</span>
        </Link>
        <nav aria-label="Điều hướng chính" className="flex items-center gap-1">
          {TABS.map((tab) => (
            <TabLink key={tab.key} tab={tab} active={active === tab.key} onClick={(e) => onTab(e, tab)} layout="row" />
          ))}
        </nav>
      </header>

      <main id="main" className="pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-0">{children}</main>

      <nav
        aria-label="Điều hướng chính"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 grid grid-cols-5"
        style={{
          background: "var(--cz-card)",
          borderTop: "2px solid var(--cz-line)",
          paddingBottom: "env(safe-area-inset-bottom)",
          boxShadow: "0 -4px 0 var(--cz-line)",
        }}
      >
        {TABS.map((tab) => (
          <TabLink key={tab.key} tab={tab} active={active === tab.key} onClick={(e) => onTab(e, tab)} layout="stack" />
        ))}
      </nav>

      <GuestInvite tab={invite} onClose={() => setInvite(null)} />
    </>
  );
}

function TabLink({ tab, active, onClick, layout }) {
  const stack = layout === "stack";
  return (
    <Link
      href={tab.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex items-center justify-center ${stack ? "flex-col gap-0.5 py-2" : "gap-2 px-3 py-2"}`}
      style={{
        minHeight: 56,
        borderRadius: stack ? 0 : "var(--cz-radius-pill)",
        background: active && !stack ? "var(--cz-leaf-100)" : "transparent",
        color: active ? "var(--cz-leaf-700)" : "var(--cz-ink-soft)",
      }}
    >
      <span
        className="flex items-center justify-center"
        style={{
          width: stack ? 44 : 30, height: stack ? 32 : 30, borderRadius: "var(--cz-radius-pill)",
          background: active && stack ? "var(--cz-leaf-100)" : "transparent",
          opacity: active ? 1 : 0.6,
        }}
      >
        <Icon name={tab.icon} size={stack ? 26 : 26} />
      </span>
      <span className={stack ? "cz-text-action whitespace-nowrap" : "cz-text-body"} style={{ fontWeight: active ? 900 : 800, fontSize: stack ? 12 : undefined }}>
        {tab.label}
      </span>
    </Link>
  );
}
