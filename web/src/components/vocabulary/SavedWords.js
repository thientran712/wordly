"use client";

// Tab "Đã lưu" (mặc định) — bản web của SavedWordsView (iOS): từ đã lưu, mỗi
// từ một dòng; thanh "Đã lưu x/30 từ" khi bản miễn phí đang bị chặn; nút ôn
// bằng quiz; bấm dòng mở chi tiết.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Volume2, Zap } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/ListState";
import SavedWordDetail from "@/components/vocabulary/SavedWordDetail";
import { dedupeSaved, quizCount, savedQuota, speakLangOf } from "@/lib/learning/vocabulary";
import { speak } from "@/lib/ui/speak";

async function fetchSaved() {
  const res = await fetch("/api/translate-history?saved=1&limit=200");
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  return dedupeSaved(data.history);
}

async function fetchStatus() {
  const res = await fetch("/api/billing/status");
  return res.ok ? res.json() : null;
}

export default function SavedWords() {
  const [state, setState] = useState({ status: "loading", words: [] });
  const [billing, setBilling] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = (promise) =>
    promise
      .then((words) => setState({ status: "ok", words }))
      .catch(() => setState({ status: "error", words: [] }));

  useEffect(() => {
    load(fetchSaved());
    fetchStatus().then(setBilling).catch(() => {});
  }, []);

  const retry = () => {
    setState({ status: "loading", words: [] });
    load(fetchSaved());
  };

  const { status, words } = state;
  const quota = savedQuota(billing);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold" style={{ color: "var(--ink)" }}>
        Từ đã lưu{status === "ok" ? ` (${words.length})` : ""}
      </h2>

      {quota && <SavedQuota quota={quota} />}

      {status === "ok" && words.length > 0 && (
        <Link href="/review?tab=quiz" className="block">
          <Button size="lg" fullWidth icon={Zap} tabIndex={-1}>Ôn {quizCount(words.length)} từ này</Button>
        </Link>
      )}

      {status === "loading" && <LoadingState />}
      {status === "error" && <ErrorState message="Không tải được từ đã lưu." onRetry={retry} />}
      {status === "ok" && words.length === 0 && (
        <EmptyState
          icon={Bookmark}
          title="Chưa lưu từ nào"
          message="Dịch một từ rồi bấm Lưu — từ sẽ vào quiz, widget và thông báo nhắc ôn."
          action={
            <Link href="/" className="text-sm font-bold" style={{ color: "var(--electric-text)" }}>
              Đi dịch ngay
            </Link>
          }
        />
      )}
      {status === "ok" && words.length > 0 && (
        <Card padding="0.25rem 0.875rem">
          <ul>
            {words.map((w, i) => (
              <li
                key={w.id}
                className="flex items-center gap-2.5 py-2.5"
                style={i ? { borderTop: "1px solid var(--divider)" } : undefined}
              >
                <button
                  type="button"
                  onClick={() => setSelected(w)}
                  className="flex-1 min-w-0 text-left no-min-h"
                >
                  <span className="block font-bold truncate" style={{ color: "var(--ink)" }}>{w.source_text}</span>
                  <span className="block text-[13px] line-clamp-2" style={{ color: "var(--ink-soft)" }}>{w.translated_text}</span>
                </button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Volume2}
                  iconOnly
                  aria-label={`Phát âm ${w.source_text}`}
                  onClick={() => speak(w.source_text, speakLangOf(w))}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {selected && <SavedWordDetail key={selected.id} entry={selected} pinnable onClose={() => setSelected(null)} />}
    </div>
  );
}

/** "Đã lưu x/30 từ" + thanh tiến độ; từ 80% chuyển cam và mời nâng cấp (S3 iOS). */
function SavedQuota({ quota }) {
  const color = quota.warn ? "var(--duo-orange)" : "var(--electric)";
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span style={{ color: "var(--ink-soft)" }}>{quota.label}</span>
        {quota.warn && (
          <Link href="/pro" className="font-bold" style={{ color: "var(--orange-text)" }}>
            Nâng cấp để lưu không giới hạn
          </Link>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={quota.limit}
        aria-valuenow={quota.used}
        aria-label={quota.label}
        className="h-1.5 rounded-full overflow-hidden"
        style={{ background: "var(--hover-bg)" }}
      >
        <div className="h-full rounded-full" style={{ width: `${quota.progress * 100}%`, background: color }} />
      </div>
    </div>
  );
}
