// /speak — Luyện nói tự do: vòng quay IELTS / Phỏng vấn / Deep Talk. Công khai cho khách
// (middleware, spec §4.0). UI_V2: bản Cozy; v1 giữ nguyên (SpeakV1). Logic chung ở useSpinMode.
import SpeakV1 from "@/components/spinner/SpeakV1";
import SpeakScreen from "@/components/v2/speak/SpeakScreen";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export const metadata = { title: "Luyện nói" };

export default async function SpeakPage() {
  return (await currentUiVersion()) === "v2" ? <SpeakScreen /> : <SpeakV1 />;
}
