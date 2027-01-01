// Trạng thái thẻ Pro ở Tôi (spec §5.4) từ GET /api/billing/status: free | pro | expiring | grace | expired.
// Logic thuần, bảng ca chung với iOS: design/phase2-cases.json › proCard.
// "Sắp hết" dùng đúng renewalNotice có sẵn (chỉ gói web, ≤ 3 ngày, không bị Apple/quà che phủ).
import { renewalNotice } from "./renewal-reminder.js";
import { formatDateVn } from "./pro-ui.js";

const validDate = (iso) => typeof iso === "string" && !Number.isNaN(new Date(iso).getTime());

export function proCardState(status, now = new Date()) {
  if (!status?.pro) {
    // Hết hạn: lapsed_at (mốc hết hạn gần nhất, có cả gói web). Server cũ chưa có → expires_at đã qua (Apple/quà).
    const lapsed = validDate(status?.lapsed_at) ? status.lapsed_at
      : validDate(status?.expires_at) && new Date(status.expires_at).getTime() <= now.getTime() ? status.expires_at : null;
    return lapsed ? { kind: "expired", on: formatDateVn(lapsed), source: status.source ?? null } : { kind: "free" };
  }
  const until = validDate(status.expires_at) ? formatDateVn(status.expires_at) : null;
  const source = status.source ?? null;
  if (status.in_grace) return { kind: "grace", until, source };
  const notice = renewalNotice(status, now);
  if (notice) return { kind: "expiring", until, daysLeft: notice.daysLeft, source };
  return { kind: "pro", until, source };
}
