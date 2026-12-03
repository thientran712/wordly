// /review — Ôn tập (?tab=quiz|journal). Route protected mặc định (middleware).
import { Suspense } from "react";
import ReviewHub from "@/components/review/ReviewHub";

export const metadata = { title: "Ôn tập · Wordly" };

export default function ReviewPage() {
  // ReviewHub đọc ?tab= bằng useSearchParams → cần Suspense khi prerender
  return (
    <Suspense fallback={null}>
      <ReviewHub />
    </Suspense>
  );
}
