import { currentUiContext } from "@/lib/ui/ui-version-server";
import HomeV1 from "@/components/home/HomeV1";
import TranslateScreen from "@/components/v2/translate/TranslateScreen";

// Trang Dịch: cờ UI_V2 đọc theo từng request (layout gốc đã động).
export default async function Home() {
  const { version, signedIn } = await currentUiContext();
  return version === "v2" ? <TranslateScreen signedIn={signedIn} /> : <HomeV1 />;
}
