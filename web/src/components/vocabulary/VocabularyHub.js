"use client";

// Trang Từ vựng — bản web của VocabularyHubView (iOS): HubTabs Đã nhắc / Đã lưu
// (mặc định) / Từ mới. Tab nằm trên URL (?tab=) để chia sẻ link; tab đã mở được
// giữ lại (ẩn đi) để đổi qua lại không tải lại từ đầu — như iOS giữ ViewModel.
import { useState } from "react";
import { useRouter } from "next/navigation";
import HubTabs from "@/components/ui/HubTabs";
import NewWords from "@/components/vocabulary/NewWords";
import RemindedWords from "@/components/vocabulary/RemindedWords";
import SavedWords from "@/components/vocabulary/SavedWords";
import { VOCAB_TABS } from "@/lib/learning/vocabulary";

const PANELS = { reminded: RemindedWords, saved: SavedWords, new: NewWords };

export default function VocabularyHub({ initialTab }) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [visited, setVisited] = useState(() => [initialTab]);
  const [prevInitial, setPrevInitial] = useState(initialTab);

  const show = (key) => {
    setTab(key);
    setVisited((v) => (v.includes(key) ? v : [...v, key]));
  };

  // URL đổi từ ngoài (link khác trỏ ?tab=new khi đang ở trang) → theo URL
  if (initialTab !== prevInitial) {
    setPrevInitial(initialTab);
    show(initialTab);
  }

  const change = (key) => {
    show(key);
    router.replace(`/vocabulary?tab=${key}`, { scroll: false });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-16">
      <h1 className="text-2xl font-extrabold mb-4" style={{ color: "var(--ink)" }}>Từ vựng</h1>
      <div className="mb-6">
        <HubTabs tabs={VOCAB_TABS} value={tab} onChange={change} label="Từ vựng" />
      </div>
      {VOCAB_TABS.filter((t) => visited.includes(t.key)).map((t) => {
        const Panel = PANELS[t.key];
        return (
          <div key={t.key} role="tabpanel" aria-label={t.label} hidden={t.key !== tab}>
            <Panel />
          </div>
        );
      })}
    </div>
  );
}
