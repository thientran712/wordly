import { notFound } from "next/navigation";
import ComingSoon, { ShortcutCard } from "@/components/v2/ComingSoon";
import { currentUiVersion } from "@/lib/ui/ui-version-server";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Hành trình · Wordly" };

// Phase 2: "sắp có" + Luyện nói tự do đặt tạm ở đây (spec §4.3, §8). Chỉ có ở v2.
export default async function JourneyPage() {
  if ((await currentUiVersion()) !== "v2") notFound();
  return (
    <ComingSoon
      title="Hành trình"
      line="Mình đang vẽ bản đồ các chặng: sân bay, quán cà phê, phỏng vấn… Sắp xong rồi!"
      extra={
        <ShortcutCard
          href={ROUTES.speak}
          icon="k-spinner"
          title="Luyện nói tự do"
          description="Quay chủ đề IELTS, phỏng vấn, Deep Talk rồi nói thử."
        />
      }
    />
  );
}
