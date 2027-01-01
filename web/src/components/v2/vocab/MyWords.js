"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import FilterChips from "@/components/ui/cozy/FilterChips";
import Icon from "@/components/ui/cozy/Icon";
import ListState from "@/components/ui/cozy/ListState";
import ProgressBar from "@/components/ui/cozy/ProgressBar";
import Toast from "@/components/ui/cozy/Toast";
import { ROUTES } from "@/lib/routes";
import { quizCount, savedQuota } from "@/lib/learning/vocabulary";
import { VOCAB_CHIPS, dueCount, vocabFilter, vocabGroups } from "@/lib/learning/notebook";
import { formatTimeVn, sourcesLabel } from "@/lib/learning/reminded";
import WordRow from "./WordRow";
import WordDetailSheet from "./WordDetailSheet";

// Sổ từ → Từ của tôi (spec §4.4 ⑨): tìm, chip lọc, nhóm theo độ nhớ, n/30, "Ôn n từ này",
// sheet chi tiết. Chip "Đã nhắc 7 ngày" = danh sách theo ngày như tab "Đã nhắc" cũ (gồm từ kho).
export default function MyWords({ notebook, chip, onChip }) {
  const nb = notebook;
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null); // { word, personal }
  // Mốc "hôm nay" cho nhãn lần ôn tới — chỉ dùng sau khi tải xong (ở trình duyệt).
  const [at] = useState(() => new Date());

  const { loadReminded, reminded } = nb;
  useEffect(() => {
    if (chip === "reminded" && reminded.status === "idle") loadReminded();
  }, [chip, reminded.status, loadReminded]);

  const due = dueCount(nb.words, at);
  const options = VOCAB_CHIPS.map((c) => ({
    value: c.key,
    label: c.key === "due" && nb.status === "ok" ? `${c.label} · ${due}` : c.label,
  }));
  const quota = savedQuota(nb.billing);
  const shown = vocabFilter(nb.words, chip, at, { query, pinnedIds: nb.pinnedIds });
  const groups = vocabGroups(shown);

  const openPersonal = (word) => setSelected({ word, personal: true });
  const openReminded = (row) => {
    const mine = row.entryId && nb.words.find((w) => w.id === row.entryId);
    setSelected(
      mine
        ? { word: mine, personal: true }
        : { word: { id: `bank-${row.bankWordId || row.id}`, source_text: row.word, translated_text: row.meaning, direction: "EN→VI" }, personal: false },
    );
  };

  const remove = async (word) => {
    if (await nb.remove(word)) setSelected(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {quota && (
        <Card padding={14} className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="cz-text-label">{quota.label}</span>
            {quota.warn && (
              <Link href={ROUTES.pro} className="cz-text-label inline-flex items-center gap-1" style={{ color: "var(--cz-ink)" }}>
                <Icon name="k-pro" size={20} /> Lưu không giới hạn
              </Link>
            )}
          </div>
          <ProgressBar value={quota.used} max={quota.limit} label={quota.label} tone={quota.warn ? "coral" : "leaf"} />
        </Card>
      )}

      <label className="flex items-center gap-2 px-3" style={{ background: "var(--cz-card)", borderRadius: "var(--cz-radius-pill)", boxShadow: "var(--cz-shadow-chip)", minHeight: 48 }}>
        <Icon name="k-search" size={22} style={{ color: "var(--cz-ink-soft)" }} />
        <span className="sr-only">Tìm trong Sổ từ</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm từ hoặc nghĩa…"
          className="flex-1 bg-transparent outline-none cz-text-body"
          style={{ color: "var(--cz-ink)", minHeight: 44 }}
        />
      </label>

      <FilterChips label="Lọc từ" options={options} value={chip} onChange={onChip} />

      {chip === "reminded" ? (
        <RemindedList reminded={reminded} onRetry={loadReminded} onOpen={openReminded} />
      ) : nb.status === "loading" ? (
        <ListState state="loading" title="Đang mở Sổ từ…" />
      ) : nb.status === "error" ? (
        <ListState state="error" title="Không tải được Sổ từ" actionLabel="Thử lại" onAction={nb.retry} />
      ) : nb.words.length === 0 ? (
        <EmptyNotebook />
      ) : (
        <>
          <Link href={`${ROUTES.review}?tab=quiz`} className="block" tabIndex={-1}>
            <CozyButton size="lg" block icon="k-bolt">Ôn {quizCount(nb.words.length)} từ này</CozyButton>
          </Link>
          {groups.length === 0 ? (
            <ListState state="empty" title="Không có từ nào khớp" description="Thử chip khác hoặc từ khoá khác nhé." />
          ) : (
            groups.map((g) => (
              <section key={g.key} className="flex flex-col gap-1">
                <h3 className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>
                  {g.title} · {g.words.length}
                </h3>
                <Card padding="0 14px">
                  <ul className="flex flex-col">
                    {g.words.map((w, i) => (
                      <WordRow key={w.id} word={w} now={at} first={i === 0} onOpen={openPersonal} />
                    ))}
                  </ul>
                </Card>
              </section>
            ))
          )}
        </>
      )}

      {nb.notice && (
        <p role="alert" className="cz-text-body-soft" style={{ color: "var(--cz-coral-600)" }}>{nb.notice}</p>
      )}

      {selected && (
        <WordDetailSheet
          key={selected.word.id}
          word={selected.word}
          personal={selected.personal}
          now={at}
          pinned={nb.pinnedIds.includes(selected.word.id)}
          canPin={selected.personal && nb.pinReady && selected.word.direction === "EN→VI"}
          onTogglePin={nb.togglePinned}
          onRate={nb.rate}
          onDelete={remove}
          onClose={() => setSelected(null)}
        />
      )}

      {nb.undo && (
        <div className="fixed inset-x-0 z-[310] flex justify-center px-4 pointer-events-none bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6">
          <div className="pointer-events-auto max-w-full"><Toast icon="k-trash" actionLabel="Hoàn tác" onAction={nb.restore}>{nb.undo.label}</Toast></div>
        </div>
      )}
    </div>
  );
}

function EmptyNotebook() {
  return (
    <div className="flex flex-col items-center gap-3">
      <ListState state="empty" title="Sổ từ còn trống" description="Dịch một từ rồi bấm Lưu — từ sẽ vào đây, vào quiz, widget và thông báo nhắc ôn." />
      <Link href={ROUTES.translate} tabIndex={-1}>
        <CozyButton icon="k-translate">Đi dịch ngay</CozyButton>
      </Link>
    </div>
  );
}

function RemindedList({ reminded, onRetry, onOpen }) {
  if (reminded.status === "idle" || reminded.status === "loading") return <ListState state="loading" title="Đang tải từ đã nhắc…" />;
  if (reminded.status === "error") return <ListState state="error" title="Không tải được danh sách đã nhắc" actionLabel="Thử lại" onAction={onRetry} />;
  if (reminded.sections.length === 0) {
    return <ListState state="empty" title="Chưa nhắc từ nào" description="Bật thông báo nhắc ôn trên app iPhone hoặc thêm widget." />;
  }
  return (
    <>
      <Link href={`${ROUTES.review}?tab=quiz`} className="block" tabIndex={-1}>
        <CozyButton size="lg" block icon="k-bolt">Ôn bằng quiz</CozyButton>
      </Link>
      {reminded.sections.map((s) => (
        <section key={s.key} className="flex flex-col gap-1">
          <h3 className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{s.title}</h3>
          <Card padding="0 14px">
            <ul className="flex flex-col">
              {s.rows.map((row, i) => (
                <li key={row.id} style={i ? { borderTop: "2px solid var(--cz-line)" } : undefined}>
                  <button
                    type="button"
                    onClick={() => onOpen(row)}
                    className="w-full flex items-center gap-3 text-left"
                    style={{ minHeight: 56, padding: "8px 0", color: "var(--cz-ink)" }}
                  >
                    <span className="flex-1 min-w-0 flex flex-col">
                      <span className="cz-text-title-3 truncate">{row.word}</span>
                      {row.meaning && <span className="cz-text-body-soft line-clamp-2" style={{ color: "var(--cz-ink-soft)" }}>{row.meaning}</span>}
                    </span>
                    <span className="flex flex-col items-end shrink-0">
                      <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>{sourcesLabel(row.sources)}</span>
                      <span className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>{formatTimeVn(row.latest)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </>
  );
}
