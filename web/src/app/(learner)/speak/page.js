// /speak — Luyện nói tự do: vòng quay IELTS / Phỏng vấn / Deep Talk. Công khai cho khách
// (middleware, spec §4.0). Logic chung ở useSpinMode.
import SpeakV1 from "@/components/spinner/SpeakV1";

export const metadata = { title: "Luyện nói" };

export default function SpeakPage() {
  return <SpeakV1 />;
}
