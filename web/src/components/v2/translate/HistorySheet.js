"use client";

import BottomSheet from "@/components/ui/cozy/BottomSheet";
import Icon from "@/components/ui/cozy/Icon";
import IconButton from "@/components/ui/cozy/IconButton";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Toast from "@/components/ui/cozy/Toast";
import ListState from "@/components/ui/cozy/ListState";

// Sheet Lịch sử (spec §4.2): đủ chức năng cũ — mở lại, xoá, xoá hết mục chưa lưu, hoàn tác.
// `history` = kết quả useTranslateHistory (TranslateScreen giữ để chip "Vừa tra" dùng chung).
export default function HistorySheet({ open, onClose, history, onPick }) {
  const h = history;
  return (
    <>
      <BottomSheet open={open} onClose={onClose} ariaLabel="Lịch sử dịch">
        <div className="flex flex-col gap-3 pt-1">
          <h2 className="cz-text-title-2 pr-12">Lịch sử dịch</h2>

          {h.isLoading && h.groups.length === 0 ? (
            <ListState state="loading" title="Đang tải lịch sử…" />
          ) : h.groups.length === 0 ? (
            <ListState state="empty" title="Chưa có lịch sử" description="Từ và câu bạn dịch sẽ nằm ở đây." />
          ) : (
            h.groups.map(({ day, dateLabel, entries }) => (
              <section key={day} className="flex flex-col gap-1">
                <h3 className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{dateLabel}</h3>
                <ul className="flex flex-col">
                  {entries.map((e) => (
                    <li key={e.id} className="flex items-center gap-2 py-1" style={{ borderTop: "2px solid var(--cz-line)" }}>
                      <button
                        type="button"
                        onClick={() => onPick({ text: e.source_text, translated: e.translated_text, direction: e.direction })}
                        className="flex-1 min-w-0 flex flex-col text-left"
                        style={{ minHeight: 48, justifyContent: "center", color: "var(--cz-ink)" }}
                      >
                        <span className="cz-text-body truncate">
                          {e.source_text}
                          {e.is_saved && <Icon name="k-bookmark" size={16} title="Đã lưu" style={{ marginLeft: 6, verticalAlign: "-2px" }} />}
                        </span>
                        <span className="cz-text-body-soft truncate" style={{ color: "var(--cz-ink-soft)" }}>{e.translated_text}</span>
                      </button>
                      <IconButton icon="k-trash" label={`Xoá "${e.source_text}"`} size={44} iconSize={20} onClick={() => h.handleDelete(e.id)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}

          {h.hasMore && (
            <CozyButton tone="white" loading={h.isLoadingMore} onClick={h.loadMore}>Tải thêm</CozyButton>
          )}

          {h.unsavedCount > 0 && (
            h.confirmClear ? (
              <div className="flex flex-col gap-2 p-3" style={{ background: "var(--cz-coral-100)", borderRadius: "var(--cz-radius-md)" }}>
                <p className="cz-text-body">
                  Xoá {h.unsavedCount} mục chưa lưu? Từ đã <b>Lưu</b> vẫn được giữ (có trong quiz và widget). Bạn có thể hoàn tác ngay sau khi xoá.
                </p>
                <div className="flex gap-2">
                  <CozyButton tone="white" className="flex-1" onClick={() => h.setConfirmClear(false)}>Huỷ</CozyButton>
                  <CozyButton tone="coral" icon="k-trash" className="flex-1" onClick={h.handleClear}>Xoá</CozyButton>
                </div>
              </div>
            ) : (
              <CozyButton tone="ghost" icon="k-trash" onClick={() => h.setConfirmClear(true)}>Xoá lịch sử chưa lưu</CozyButton>
            )
          )}
        </div>
      </BottomSheet>

      {h.undo && (
        <div className="fixed left-1/2 -translate-x-1/2 z-[310] bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6">
          <Toast icon="k-trash" actionLabel="Hoàn tác" onAction={h.handleUndo}>{h.undo.label}</Toast>
        </div>
      )}
    </>
  );
}
