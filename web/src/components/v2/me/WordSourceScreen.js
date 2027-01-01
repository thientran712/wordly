"use client";

// Tôi › Nguồn từ (Cozy). Logic, API, gửi sau 1 giây, ghim tối đa 30: useWordSource (chung v1).
import Link from "next/link";
import Card from "@/components/ui/cozy/Card";
import CozyButton from "@/components/ui/cozy/CozyButton";
import Icon from "@/components/ui/cozy/Icon";
import SettingRow, { SettingGroup } from "@/components/ui/cozy/SettingRow";
import Switch from "@/components/ui/cozy/Switch";
import { useWordSource } from "@/components/profile/useWordSource";
import { MAX_PINNED } from "@/lib/word-source/pool";
import { bankLocked, setIncludeSaved, setIncludeBank } from "@/lib/word-source/ui";
import { ROUTES } from "@/lib/routes";
import SubPage, { LoadingRows } from "./SubPage";

export default function WordSourceScreen() {
  const { phase, settings, words, query, setQuery, saved, notice, error, retry, update, pin, pinCount, shown } = useWordSource();

  return (
    <SubPage title="Nguồn từ" saved={saved ? "Đã lưu" : ""}>
      {phase === "loading" && <LoadingRows />}
      {phase === "error" && (
        <Card className="flex flex-col gap-3">
          <p className="cz-text-body font-extrabold">Không tải được nguồn từ.</p>
          <CozyButton tone="white" onClick={retry}>Thử lại</CozyButton>
        </Card>
      )}
      {phase === "ready" && settings && (
        <>
          <SettingGroup title="Dùng cho widget và thông báo nhắc ôn" footer="Chưa có từ đã lưu thì Wordly dùng từ mới trong kho.">
            <SettingRow
              icon="k-bookmark"
              title="Từ đã lưu"
              subtitle="Những từ bạn bấm Lưu khi dịch"
              right={<Switch checked={settings.include_saved} onChange={(on) => update(setIncludeSaved(settings, on))} label="Từ đã lưu" />}
            />
            <SettingRow
              icon="k-book"
              title="Trộn từ mới trong kho"
              subtitle={bankLocked(settings) ? "Đang là nguồn duy nhất nên luôn bật" : "1 từ mới sau mỗi 2 từ của bạn, theo trình độ"}
              right={<Switch checked={settings.include_bank} disabled={bankLocked(settings)} onChange={(on) => update(setIncludeBank(settings, on))} label="Trộn từ mới trong kho" />}
            />
          </SettingGroup>

          <SettingGroup title="Từ ghim" footer="Từ ghim được nhắc nhiều gấp đôi.">
            <SettingRow
              icon="k-pin"
              title="Chỉ dùng từ ghim"
              subtitle={settings.pinned_only && pinCount === 0 ? "Chưa có từ ghim nào — đang dùng nguồn từ ở trên." : null}
              right={<Switch checked={settings.pinned_only} onChange={(on) => update({ ...settings, pinned_only: on })} label="Chỉ dùng từ ghim" />}
            />
            {words.length === 0 ? (
              <div className="px-4 py-4 flex flex-col gap-2">
                <p className="cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Lưu từ khi dịch để ghim.</p>
                <Link href={ROUTES.translate} className="cz-text-action" style={{ color: "var(--cz-leaf-700)" }}>Đi dịch ngay</Link>
              </div>
            ) : (
              <div className="px-4 py-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="cz-text-label" style={{ color: "var(--cz-ink-soft)" }}>Đã ghim {pinCount}/{MAX_PINNED}</span>
                  {notice && <span role="status" className="cz-text-action" style={{ color: "var(--cz-coral-600)" }}>{notice}</span>}
                </div>
                <label className="flex items-center gap-2 px-3" style={{ background: "var(--cz-bg)", borderRadius: "var(--cz-radius-md)", boxShadow: "inset 0 0 0 2px var(--cz-line-2)" }}>
                  <Icon name="k-search" size={22} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm từ đã lưu"
                    aria-label="Tìm từ đã lưu"
                    className="flex-1 min-w-0 py-3 cz-text-body outline-none"
                    style={{ background: "transparent", color: "var(--cz-ink)", border: "none" }}
                  />
                </label>
                <ul className="flex flex-col max-h-[50vh] overflow-y-auto -mx-2">
                  {shown.length === 0 && <li className="px-2 py-3 cz-text-body-soft" style={{ color: "var(--cz-ink-soft)" }}>Không thấy từ nào khớp.</li>}
                  {shown.map((w) => {
                    const on = settings.pinned_ids.includes(w.id);
                    return (
                      <li key={w.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => pin(w.id)}
                          className="cz-setting-row flex items-center gap-3 px-2 py-2 text-left"
                          style={{ borderRadius: "var(--cz-radius-md)", minHeight: 48, width: "100%" }}
                        >
                          <span className="flex-1 min-w-0">
                            <span className="block cz-text-body font-extrabold">{w.word}</span>
                            <span className="block cz-text-body-soft truncate" style={{ color: "var(--cz-ink-soft)" }}>{w.meaning}</span>
                          </span>
                          <span className="inline-flex items-center justify-center" style={{ width: 36, height: 36, borderRadius: 99, background: on ? "var(--cz-leaf-100)" : "transparent", opacity: on ? 1 : 0.45 }}>
                            <Icon name="k-pin" size={24} />
                          </span>
                          <span className="sr-only">{on ? "Bỏ ghim" : "Ghim"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </SettingGroup>
          {error && <p role="alert" className="cz-text-body-soft px-1" style={{ color: "var(--cz-coral-600)" }}>{error}</p>}
        </>
      )}
    </SubPage>
  );
}
