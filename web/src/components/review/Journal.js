"use client";

// Sổ tay câu hay (tab Ôn tập) — bản web của JournalView iOS: thêm nhanh,
// danh sách theo ngày, xoá có "Hoàn tác" (server xoá mềm, khôi phục qua
// POST /api/journal/restore).

import { Plus, Trash2, Loader2, NotebookPen, Undo2 } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { groupByDate, timeAgo, useJournal } from "./useJournal";

export default function Journal() {
  const { entries, status, content, setContent, adding, notice, undo, inputRef, reload, add, remove, handleUndo } = useJournal();

  return (
    <div>
      <Card as="form" elevated padding="1.25rem" onSubmit={add} className="mb-6">
        <label htmlFor="journal-input" className="sr-only">Ghi chú mới</label>
        <textarea
          id="journal-input"
          ref={inputRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Câu, bài học, hoặc câu hỏi bạn gặp hôm nay..."
          rows={3}
          className="w-full px-4 py-3 rounded-xl resize-none text-sm focus:outline-none mb-3"
          style={{ background: "var(--input-bg)", border: "1.5px solid var(--input-border)", color: "var(--ink)" }}
        />
        <Button type="submit" icon={Plus} disabled={adding || !content.trim()} fullWidth>
          {adding ? "Đang lưu..." : "Thêm vào journal"}
        </Button>
      </Card>

      {notice && (
        <p role="alert" className="mb-4 text-sm" style={{ color: "var(--error-text)" }}>{notice}</p>
      )}

      {status === "loading" ? (
        <div className="text-center py-16">
          <Loader2 size={28} className="animate-spin mx-auto mb-3" style={{ color: "var(--electric-text)" }} />
          <p className="text-sm" style={{ color: "var(--ink-soft)" }}>Đang tải...</p>
        </div>
      ) : status === "error" ? (
        <div className="text-center py-16">
          <p className="font-semibold mb-3" style={{ color: "var(--ink)" }}>Không tải được sổ tay</p>
          <Button variant="secondary" onClick={reload}>Thử lại</Button>
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-16">
          <NotebookPen size={40} className="mx-auto mb-3" style={{ color: "var(--ink-ghost)" }} />
          <p className="font-semibold" style={{ color: "var(--ink-soft)" }}>Chưa có ghi chú nào</p>
          <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>Ghi lại điều đầu tiên bạn học được hôm nay</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupByDate(entries).map(([dateLabel, dayEntries]) => (
            <section key={dateLabel}>
              <h3
                className="text-[11px] font-bold uppercase tracking-widest mb-2 px-1"
                style={{ color: "var(--ink-soft)" }}
              >
                {dateLabel}
              </h3>
              <ul className="space-y-2">
                {dayEntries.map((entry) => (
                  <li key={entry.id}>
                    <Card elevated padding="0.875rem 1rem" className="flex items-start gap-3">
                      <p className="flex-1 min-w-0 text-sm leading-snug whitespace-pre-wrap break-words" style={{ color: "var(--ink)" }}>
                        {entry.content}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[11px] tabular-nums" style={{ color: "var(--ink-soft)" }}>
                          {timeAgo(entry.created_at)}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          iconOnly
                          aria-label="Xoá ghi chú"
                          title="Xoá ghi chú"
                          onClick={() => remove(entry.id)}
                        />
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {undo && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 pl-4 pr-2 py-2 rounded-xl text-sm font-semibold"
          style={{ background: "var(--surface-elevated)", border: "1px solid var(--card-border)", color: "var(--ink)", boxShadow: "0 8px 24px rgba(0,0,0,0.25)" }}
        >
          <span>Đã xoá</span>
          <button
            type="button"
            onClick={handleUndo}
            className="no-min-h flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold"
            style={{ color: "var(--electric-text)", background: "var(--green-subtle)" }}
          >
            <Undo2 size={14} /> Hoàn tác
          </button>
        </div>
      )}
    </div>
  );
}
