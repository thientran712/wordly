"use client";

// Tab "Đã nhắc" — bản web của RemindedWordsView (iOS): từ app iPhone đã nhắc
// 7 ngày qua (thông báo, widget), gom theo ngày giờ Việt Nam. Bấm từ → chi tiết.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Zap } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/ListState";
import SavedWordDetail from "@/components/vocabulary/SavedWordDetail";
import {
  REMINDED_PAGE_SIZE,
  formatTimeVn,
  groupReminded,
  shouldLoadMoreReminded,
  sourcesLabel,
} from "@/lib/learning/reminded";

/** Lật trang tới khi ra khỏi 7 ngày (tối đa 4 trang) rồi gom theo ngày. */
async function fetchReminded() {
  const all = [];
  for (let pages = 1; ; pages++) {
    const res = await fetch(`/api/suggestion-log?limit=${REMINDED_PAGE_SIZE}&offset=${all.length}`);
    if (!res.ok) throw new Error(String(res.status));
    const page = await res.json();
    const items = page.items || [];
    all.push(...items);
    if (!shouldLoadMoreReminded({ lastPage: items, hasMore: page.hasMore, pagesLoaded: pages })) break;
  }
  return groupReminded(all, new Date());
}

// Dòng đã nhắc → dạng một bản dịch đã lưu để mở chung popup chi tiết
const toEntry = (row) => ({
  id: row.entryId || `bank-${row.bankWordId || row.id}`,
  source_text: row.word,
  translated_text: row.meaning,
  direction: "EN→VI",
});

export default function RemindedWords() {
  const [state, setState] = useState({ status: "loading", sections: [] });
  const [selected, setSelected] = useState(null);

  const load = () =>
    fetchReminded()
      .then((sections) => setState({ status: "ok", sections }))
      .catch(() => setState({ status: "error", sections: [] }));

  useEffect(() => {
    load();
  }, []);

  const retry = () => {
    setState({ status: "loading", sections: [] });
    load();
  };

  const { status, sections } = state;
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold" style={{ color: "var(--ink)" }}>Đã nhắc 7 ngày qua</h2>

      {status === "ok" && sections.length > 0 && (
        <Link href="/review?tab=quiz" className="block">
          <Button size="lg" fullWidth icon={Zap} tabIndex={-1}>Ôn bằng quiz</Button>
        </Link>
      )}

      {status === "loading" && <LoadingState />}
      {status === "error" && <ErrorState message="Không tải được danh sách đã nhắc." onRetry={retry} />}
      {status === "ok" && sections.length === 0 && (
        <EmptyState
          icon={Bell}
          title="Chưa nhắc từ nào"
          message="Bật thông báo nhắc ôn trên app iPhone hoặc thêm widget."
        />
      )}

      {status === "ok" && sections.map((section) => (
        <section key={section.key} className="flex flex-col gap-2">
          <h3 className="text-[13px] font-bold" style={{ color: "var(--ink-soft)" }}>{section.title}</h3>
          <Card padding="0.25rem 0.875rem">
            <ul>
              {section.rows.map((row, i) => (
                <li key={row.id} style={i ? { borderTop: "1px solid var(--divider)" } : undefined}>
                  <button
                    type="button"
                    onClick={() => setSelected(toEntry(row))}
                    className="w-full flex items-center gap-3 py-2.5 text-left no-min-h"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold line-clamp-2" style={{ color: "var(--ink)" }}>{row.word}</span>
                      {row.meaning && (
                        <span className="block text-[13px] line-clamp-2" style={{ color: "var(--ink-soft)" }}>{row.meaning}</span>
                      )}
                    </span>
                    <span className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[11px] font-semibold" style={{ color: "var(--ink-soft)" }}>
                        {sourcesLabel(row.sources)}
                      </span>
                      <span className="text-[11px]" style={{ color: "var(--ink-ghost)" }}>{formatTimeVn(row.latest)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}

      {selected && <SavedWordDetail key={selected.id} entry={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
