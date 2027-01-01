// /profile/word-source — Nguồn từ (v1 / Cozy khi UI_V2). Route protected mặc định (middleware).
import WordSourceV1 from "@/components/profile/WordSourceV1";
import WordSourceScreen from "@/components/v2/me/WordSourceScreen";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export default async function WordSourcePage() {
  return (await currentUiVersion()) === "v2" ? <WordSourceScreen /> : <WordSourceV1 />;
}
