"use client";

// Nguồn từ — bản web của WordSourceView + PinnedWordsView iOS. Cùng cài đặt với
// widget và thông báo nhắc ôn (/api/word-source, spec 2026-10-15 §5.2). Sửa là
// gửi server sau 1 giây không sửa (như WordSourceStore iOS), không có nút "Lưu".
import Link from "next/link";
import { Check, Pin, Search } from "lucide-react";
import BackButton from "@/components/ui/BackButton";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Switch from "@/components/ui/Switch";
import SettingRow, { SettingGroup } from "@/components/ui/SettingRow";
import { useWordSource } from "@/components/profile/useWordSource";
import { MAX_PINNED } from "@/lib/word-source/pool";
import { bankLocked, setIncludeSaved, setIncludeBank } from "@/lib/word-source/ui";

export default function WordSourceV1() {
  const { phase, settings, words, query, setQuery, saved, notice, error, retry, update, pin, pinCount, shown } = useWordSource();

  return (
    <main className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 py-8 pb-16">
      <div className="flex items-center gap-3 mb-6">
        <BackButton fallbackHref="/profile" />
        <h1 className="text-xl font-bold flex-1" style={{ color: "var(--ink)" }}>Nguồn từ</h1>
        {saved && (
          <span role="status" className="flex items-center gap-1 text-[13px] font-semibold" style={{ color: "var(--electric-text)" }}>
            <Check size={14} /> Đã lưu
          </span>
        )}
      </div>

      {phase === "loading" && (
        <div className="grid gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-2xl animate-pulse" style={{ background: "var(--hover-bg)" }} />)}
        </div>
      )}

      {phase === "error" && (
        <Card padding="1.25rem">
          <p className="font-semibold mb-3" style={{ color: "var(--ink)" }}>Không tải được nguồn từ.</p>
          <Button variant="secondary" onClick={retry}>Thử lại</Button>
        </Card>
      )}

      {phase === "ready" && settings && (
        <>
          <SettingGroup title="Dùng cho widget và thông báo nhắc ôn" footer="Chưa có từ đã lưu thì Wordly dùng từ mới trong kho.">
            <SettingRow
              title="Từ đã lưu"
              subtitle="Những từ bạn bấm Lưu khi dịch"
              right={<Switch checked={settings.include_saved} onChange={(on) => update(setIncludeSaved(settings, on))} label="Từ đã lưu" />}
            />
            <SettingRow
              title="Trộn từ mới trong kho"
              subtitle={bankLocked(settings) ? "Đang là nguồn duy nhất nên luôn bật" : "1 từ mới sau mỗi 2 từ của bạn, theo trình độ"}
              right={
                <Switch checked={settings.include_bank} disabled={bankLocked(settings)}
                  onChange={(on) => update(setIncludeBank(settings, on))} label="Trộn từ mới trong kho" />
              }
            />
          </SettingGroup>

          <SettingGroup title="Từ ghim" footer="Từ ghim được nhắc nhiều gấp đôi.">
            <SettingRow
              title="Chỉ dùng từ ghim"
              subtitle={settings.pinned_only && pinCount === 0 ? "Chưa có từ ghim nào — đang dùng nguồn từ ở trên." : null}
              right={<Switch checked={settings.pinned_only} onChange={(on) => update({ ...settings, pinned_only: on })} label="Chỉ dùng từ ghim" />}
            />
            {words.length === 0 ? (
              <div className="px-4 py-4">
                <p className="text-sm mb-2" style={{ color: "var(--ink-soft)" }}>Lưu từ khi dịch để ghim.</p>
                <Link href="/" className="text-sm font-bold" style={{ color: "var(--electric-text)" }}>Đi dịch ngay</Link>
              </div>
            ) : (
              <div className="px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>
                    Đã ghim {pinCount}/{MAX_PINNED}
                  </span>
                  {notice && <span role="status" className="text-xs font-semibold" style={{ color: "var(--orange-text)" }}>{notice}</span>}
                </div>
                <Input icon={Search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm từ đã lưu" aria-label="Tìm từ đã lưu" />
                <ul className="mt-2 max-h-[50vh] overflow-y-auto -mx-2">
                  {shown.length === 0 && (
                    <li className="px-2 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>Không thấy từ nào khớp.</li>
                  )}
                  {shown.map((w) => {
                    const on = settings.pinned_ids.includes(w.id);
                    return (
                      <li key={w.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => pin(w.id)}
                          className="no-min-h w-full flex items-center gap-3 px-2 py-2 rounded-xl text-left hover:bg-(--hover-bg) transition-colors"
                        >
                          <span className="flex-1 min-w-0">
                            <span className="block text-[15px] font-semibold" style={{ color: "var(--ink)" }}>{w.word}</span>
                            <span className="block text-xs truncate" style={{ color: "var(--ink-soft)" }}>{w.meaning}</span>
                          </span>
                          <Pin size={16} fill={on ? "currentColor" : "none"} style={{ color: on ? "var(--electric-text)" : "var(--ink-ghost)" }} />
                          <span className="sr-only">{on ? "Bỏ ghim" : "Ghim"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </SettingGroup>

          {error && <p role="alert" className="text-sm px-1" style={{ color: "var(--error-text)" }}>{error}</p>}
        </>
      )}
    </main>
  );
}
