"use client"; // Error boundary bắt buộc là Client Component

import { useEffect } from "react";
import ErrorView from "@/components/layout/ErrorView";
import { errorPageCopy } from "@/lib/ui/error-copy";
import { useOnline } from "@/lib/ui/use-online";

// Lỗi khi render trang (trong root layout) — thay trang mặc định tiếng Anh.
export default function Error({ error, retry, reset }) {
  const online = useOnline();

  useEffect(() => {
    console.error(error);
  }, [error]);

  const copy = errorPageCopy(error, { online });
  const again = copy.reload ? () => window.location.reload() : retry || reset;
  return (
    <ErrorView
      kind={online ? "error" : "offline"}
      title={copy.title}
      body={copy.body}
      code={copy.code}
      onRetry={again}
      retryLabel={copy.reload ? "Tải lại trang" : "Thử lại"}
    />
  );
}
