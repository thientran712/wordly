"use client";

// Trạng thái của một danh sách: đang tải / lỗi / trống — bản web của
// ProgressView, ErrorStateView, EmptyStateView (iOS). Mọi danh sách đều cần đủ ba.
import { Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

export function LoadingState({ label = "Đang tải…" }) {
  return (
    <div role="status" className="flex justify-center py-10" style={{ color: "var(--electric-text)" }}>
      <Loader2 size={22} className="animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <Card className="flex flex-col items-center text-center gap-3" padding="1.5rem">
      <p className="text-sm" style={{ color: "var(--ink)" }}>{message}</p>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Thử lại</Button>}
    </Card>
  );
}

/** `icon`: component lucide; `action`: nút hoặc Link (tuỳ hành động hay điều hướng). */
export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <Card className="flex flex-col items-center text-center gap-2" padding="2rem 1.5rem">
      {Icon && <Icon size={28} style={{ color: "var(--ink-ghost)" }} aria-hidden />}
      <p className="font-bold" style={{ color: "var(--ink)" }}>{title}</p>
      {message && <p className="text-sm max-w-sm" style={{ color: "var(--ink-soft)" }}>{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}
