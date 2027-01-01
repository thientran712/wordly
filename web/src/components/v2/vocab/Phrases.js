"use client";

// Sổ từ → Câu hay (spec §4.4 ⑨, lát G): ghi nhanh câu/bài học, nhóm theo ngày, xoá có Hoàn tác.
// Logic + API giữ nguyên qua useJournal (dùng chung với Journal v1); đây chỉ là lớp Cozy.
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import IconButton from "@/components/ui/cozy/IconButton";
import ListState from "@/components/ui/cozy/ListState";
import Toast from "@/components/ui/cozy/Toast";
import { groupByDate, timeAgo, useJournal } from "@/components/review/useJournal";

export default function Phrases() {
  const { entries, status, content, setContent, adding, notice, undo, inputRef, reload, add, remove, handleUndo } = useJournal();

  return (
    <div className="flex flex-col gap-4">
      <Card as="form" onSubmit={add} className="flex flex-col gap-3">
        <label htmlFor="journal-input" className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Câu hay mới</label>
        <textarea
          id="journal-input"
          ref={inputRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Câu, bài học, hoặc câu hỏi bạn gặp hôm nay..."
          rows={3}
          className="cz-auth-input cz-text-body w-full px-4 py-3 resize-none outline-none"
          style={{ background: "var(--cz-bg)", borderRadius: "var(--cz-radius-md)", boxShadow: "inset 0 0 0 2px var(--cz-line-2)", color: "var(--cz-ink)" }}
        />
        <CozyButton type="submit" block icon="k-plus" loading={adding} disabled={!content.trim()}>
          {adding ? "Đang lưu..." : "Thêm vào Câu hay"}
        </CozyButton>
      </Card>

      {notice && (
        <p role="alert" className="cz-text-body-soft px-3 py-2" style={{ color: "var(--cz-ink)", background: "var(--cz-coral-100)", borderRadius: "var(--cz-radius-md)" }}>
          {notice}
        </p>
      )}

      {status === "loading" ? (
        <ListState state="loading" title="Đang mở Câu hay…" />
      ) : status === "error" ? (
        <ListState state="error" title="Không tải được sổ tay" actionLabel="Thử lại" onAction={reload} />
      ) : entries.length === 0 ? (
        <ListState state="empty" title="Chưa có câu hay nào" description="Ghi lại điều đầu tiên bạn học được hôm nay." />
      ) : (
        groupByDate(entries).map(([dateLabel, dayEntries]) => (
          <section key={dateLabel} className="flex flex-col gap-1">
            <h3 className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{dateLabel}</h3>
            <Card padding="0 8px 0 14px">
              <ul className="flex flex-col">
                {dayEntries.map((entry, i) => (
                  <li
                    key={entry.id}
                    className="flex items-start gap-3"
                    style={{ padding: "10px 0", borderTop: i ? "2px solid var(--cz-line)" : undefined }}
                  >
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5 pt-0.5">
                      <p className="cz-text-body whitespace-pre-wrap break-words">{entry.content}</p>
                      <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)", fontVariantNumeric: "tabular-nums" }}>
                        {timeAgo(entry.created_at)}
                      </span>
                    </div>
                    <IconButton icon="k-trash" label="Xoá ghi chú" title="Xoá ghi chú" onClick={() => remove(entry.id)} style={{ boxShadow: "none", background: "transparent" }} />
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        ))
      )}

      {undo && (
        <div className="fixed inset-x-0 z-[310] flex justify-center px-4 pointer-events-none bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6">
          <div className="pointer-events-auto max-w-full"><Toast icon="k-trash" actionLabel="Hoàn tác" onAction={handleUndo}>Đã xoá</Toast></div>
        </div>
      )}
    </div>
  );
}
