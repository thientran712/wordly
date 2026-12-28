import ErrorView from "@/components/layout/ErrorView";
import { NOT_FOUND_COPY } from "@/lib/ui/error-copy";

export const metadata = { title: "Wordly · Không tìm thấy trang" };

// 404 cho đường dẫn không khớp route nào và khi gọi notFound().
export default function NotFound() {
  return <ErrorView kind="not-found" title={NOT_FOUND_COPY.title} body={NOT_FOUND_COPY.body} />;
}
