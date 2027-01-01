// /vocabulary — Từ vựng: Đã nhắc / Đã lưu (mặc định) / Từ mới (như tab Từ vựng
// app iOS). Route protected mặc định (middleware) — khách bị chuyển /login.
// UI_V2: Sổ từ Cozy (Từ của tôi · Kho từ · Câu hay), ?tab= cũ vẫn mở đúng chỗ.
import VocabularyHub from "@/components/vocabulary/VocabularyHub";
import NotebookScreen from "@/components/v2/vocab/NotebookScreen";
import { pickTab } from "@/lib/ui/tabs";
import { currentUiVersion } from "@/lib/ui/ui-version-server";
import { VOCAB_DEFAULT_TAB, VOCAB_TABS } from "@/lib/learning/vocabulary";
import { notebookView } from "@/lib/learning/notebook";

export const metadata = { title: "Từ vựng" };

export default async function VocabularyPage({ searchParams }) {
  const { tab, chip } = await searchParams;
  if ((await currentUiVersion()) === "v2") {
    return <NotebookScreen initialView={notebookView(tab, chip)} />;
  }
  return <VocabularyHub initialTab={pickTab(tab, VOCAB_TABS, VOCAB_DEFAULT_TAB)} />;
}
