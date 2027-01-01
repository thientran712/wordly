// /review — Ôn tập (?tab=quiz|journal). Route protected mặc định (middleware).
// UI_V2: màn Ôn tập Cozy; Sổ tay câu hay chuyển sang Sổ từ → Câu hay.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import ReviewHub from "@/components/review/ReviewHub";
import ReviewScreen from "@/components/v2/review/ReviewScreen";
import { currentUiVersion } from "@/lib/ui/ui-version-server";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Ôn tập · Wordly" };

export default async function ReviewPage({ searchParams }) {
  if ((await currentUiVersion()) === "v2") {
    const { tab } = await searchParams;
    if (tab === "journal") redirect(`${ROUTES.vocabulary}?tab=phrases`);
    return <ReviewScreen key={tab === "quiz" ? "quiz" : "home"} startInQuiz={tab === "quiz"} />;
  }
  // ReviewHub đọc ?tab= bằng useSearchParams → cần Suspense khi prerender
  return (
    <Suspense fallback={null}>
      <ReviewHub />
    </Suspense>
  );
}
