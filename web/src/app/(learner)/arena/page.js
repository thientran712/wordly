import { notFound } from "next/navigation";
import ComingSoon from "@/components/v2/ComingSoon";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export const metadata = { title: "Thi đấu · Wordly" };

// Phase 2: "sắp có" (Thi đấu làm ở Phase 6, spec riêng). Chỉ có ở v2.
export default async function ArenaPage() {
  if ((await currentUiVersion()) !== "v2") notFound();
  return (
    <ComingSoon
      title="Thi đấu"
      character="c-cat"
      line="Giải đấu tuần đang được chuẩn bị. Bạn cứ lưu từ và ôn đều, tới lúc mở là có lợi thế ngay."
    />
  );
}
