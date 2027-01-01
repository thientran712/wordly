"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/ui/cozy/Icon";
import NewWords from "@/components/vocabulary/NewWords";
import Journal from "@/components/review/Journal";
import { ROUTES } from "@/lib/routes";
import { NOTEBOOK_TABS } from "@/lib/learning/notebook";
import { useNotebook } from "./useNotebook";
import MyWords from "./MyWords";

// ⑨ Sổ từ (spec §4.4, plan Phase 2 lát C): Từ của tôi · Kho từ · Câu hay.
// Kho từ và Câu hay dùng lại component có sẵn (logic + API giữ nguyên) trong khung Cozy.
// Đoạn + chip nằm trên URL (?tab=&chip=) để link cũ (?tab=saved|reminded|new) vẫn đúng chỗ.
export default function NotebookScreen({ initialView }) {
  const router = useRouter();
  const [view, setView] = useState(initialView);
  const [visited, setVisited] = useState(() => [initialView.tab]);
  const [prevInitial, setPrevInitial] = useState(initialView);
  const notebook = useNotebook();

  if (initialView.tab !== prevInitial.tab || initialView.chip !== prevInitial.chip) {
    setPrevInitial(initialView);
    setView(initialView);
    setVisited((v) => (v.includes(initialView.tab) ? v : [...v, initialView.tab]));
  }

  const go = (next) => {
    setView(next);
    setVisited((v) => (v.includes(next.tab) ? v : [...v, next.tab]));
    const qs = next.tab === "mine" ? `?tab=mine&chip=${next.chip}` : `?tab=${next.tab}`;
    router.replace(`${ROUTES.vocabulary}${qs}`, { scroll: false });
  };

  return (
    <div className="mx-auto w-full flex flex-col gap-4 px-4 py-5 md:py-8" style={{ maxWidth: 720, color: "var(--cz-ink)" }}>
      <header className="flex items-center gap-3">
        <Link
          href={ROUTES.review}
          aria-label="Về Ôn tập"
          className="cz-press inline-flex items-center justify-center"
          style={{ width: 44, height: 44, borderRadius: "var(--cz-radius-pill)", background: "var(--cz-card)", boxShadow: "var(--cz-shadow-chip)", color: "var(--cz-ink)" }}
        >
          <Icon name="k-back" size={22} />
        </Link>
        <div className="flex flex-col">
          <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Ôn tập</span>
          <h1 className="cz-text-title-1">Sổ từ</h1>
        </div>
        <Icon name="k-book" size={48} className="ml-auto" />
      </header>

      <Segments value={view.tab} onChange={(tab) => go({ tab, chip: tab === "mine" ? view.chip : "all" })} />

      {NOTEBOOK_TABS.filter((t) => visited.includes(t.key)).map((t) => (
        <div key={t.key} role="tabpanel" id={`notebook-${t.key}`} aria-label={t.label} hidden={t.key !== view.tab}>
          {t.key === "mine" && <MyWords notebook={notebook} chip={view.chip} onChip={(chip) => go({ tab: "mine", chip })} />}
          {t.key === "bank" && <NewWords />}
          {t.key === "phrases" && <Journal />}
        </div>
      ))}
    </div>
  );
}

function Segments({ value, onChange }) {
  return (
    <div role="tablist" aria-label="Sổ từ" className="grid grid-cols-3 gap-1 p-1" style={{ background: "var(--cz-line)", borderRadius: "var(--cz-radius-pill)" }}>
      {NOTEBOOK_TABS.map((t) => {
        const on = t.key === value;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={`notebook-${t.key}`}
            onClick={() => onChange(t.key)}
            className="cz-text-action"
            style={{
              minHeight: 44,
              borderRadius: "var(--cz-radius-pill)",
              background: on ? "var(--cz-card)" : "transparent",
              boxShadow: on ? "var(--cz-shadow-chip)" : "none",
              color: on ? "var(--cz-ink)" : "var(--cz-ink-soft)",
            }}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
