// Trạng thái thẻ Pro ở Tôi (spec §5.4) từ GET /api/billing/status: free | pro | expiring | grace | expired.
// Logic thuần, bảng ca chung với iOS: design/phase2-cases.json › proCard.
// "Sắp hết" dùng đúng renewalNotice có sẵn (chỉ gói web, ≤ 3 ngày, không bị Apple/quà che phủ).
import { renewalNotice } from "./renewal-reminder.js";
import { formatDateVn } from "./pro-ui.js";

const validDate = (iso) => typeof iso === "string" && !Number.isNaN(new Date(iso).getTime());

export function proCardState(status, now = new Date()) {
  if (!status?.pro) {
    // Hết hạn: API còn trả mốc cũ (Apple/quà). Gói web hết hạn hiện trả như chưa từng mua → free.
    if (validDate(status?.expires_at) && new Date(status.expires_at).getTime() <= now.getTime()) {
      return { kind: "expired", on: formatDateVn(status.expires_at), source: status.source ?? null };
    }
    return { kind: "free" };
  }
  const until = validDate(status.expires_at) ? formatDateVn(status.expires_at) : null;
  const source = status.source ?? null;
  if (status.in_grace) return { kind: "grace", until, source };
  const notice = renewalNotice(status, now);
  if (notice) return { kind: "expiring", until, daysLeft: notice.daysLeft, source };
  return { kind: "pro", until, source };
}
