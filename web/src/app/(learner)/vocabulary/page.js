// /vocabulary — Từ vựng: Đã nhắc / Đã lưu (mặc định) / Từ mới (như tab Từ vựng
// app iOS). Route protected mặc định (middleware) — khách bị chuyển /login.
import VocabularyHub from "@/components/vocabulary/VocabularyHub";
import { pickTab } from "@/lib/ui/tabs";
import { VOCAB_DEFAULT_TAB, VOCAB_TABS } from "@/lib/learning/vocabulary";

export const metadata = { title: "Từ vựng" };

export default async function VocabularyPage({ searchParams }) {
  const { tab } = await searchParams;
  return <VocabularyHub initialTab={pickTab(tab, VOCAB_TABS, VOCAB_DEFAULT_TAB)} />;
}
