// Logic thuần trang Cá nhân trên web (bản web của ProfileView.swift).
import { formatDateVn } from "../billing/pro-ui.js";
import { renewalNotice, renewalNoticeText } from "../billing/renewal-reminder.js";

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const LEVEL_LABELS = {
  A1: "Mới bắt đầu", A2: "Sơ cấp", B1: "Trung cấp",
  B2: "Trung cấp cao", C1: "Nâng cao", C2: "Thành thạo",
};

export const GOALS = [
  { key: "daily", label: "Giao tiếp hàng ngày" },
  { key: "toeic", label: "TOEIC" },
  { key: "ielts", label: "IELTS" },
  { key: "business", label: "Kinh doanh" },
  { key: "travel", label: "Du lịch" },
];

const PROVIDERS = { google: "Google", apple: "Apple", email: "Email" };

/** "Trình độ B1 · IELTS · Google" — dòng dưới tên ở đầu trang. */
export function profileSubtitle(profile, provider) {
  const level = profile?.skill_level || "B1";
  const goalKey = profile?.learning_goal || "daily";
  const goal = GOALS.find((g) => g.key === goalKey)?.label || goalKey;
  return `Trình độ ${level} · ${goal} · ${PROVIDERS[provider] || "Email"}`;
}

/** Thẻ Pro: { kind: "free" } | { kind: "pro", until: "dd/MM/yyyy" | "", renew } — renew khi Pro mua trên web (gia hạn bằng VietQR). */
export function proCardState(status, now = new Date()) {
  if (!status?.pro) return { kind: "free" };
  const soon = renewalNoticeText(renewalNotice(status, now));
  return { kind: "pro", until: formatDateVn(status.expires_at), renew: status.source === "web", ...(soon && { soon }) };
}

/**
 * Xoá tài khoản Apple cần Apple xác nhận lại để thu hồi token (Guideline
 * 5.1.1(v)) — chỉ app iPhone làm được. Web chỉ xoá tài khoản email/Google.
 */
export const deletionMode = (provider) => (provider === "apple" ? "app" : "web");

export const canChangePassword = (provider) => provider === "email";
