// Hiển thị Pro Cozy trên web (spec §5.2–5.4): lợi ích trong paywall, bảng so sánh Free/Pro,
// chữ thẻ Pro ở Tôi. Logic thuần, client import được.
import { FREE_LIMITS, PRO_LIMITS } from "./plan.js";
import { renewalNoticeText } from "./renewal-reminder.js";

export const PRO_BENEFITS = [
  { key: "saved", icon: "k-bookmark", text: "Lưu từ không giới hạn" },
  { key: "translate", icon: "k-camera", text: "Dịch câu, ảnh, giọng nói không giới hạn" },
  { key: "dictionary", icon: "k-book", text: "Tra từ điển chi tiết không giới hạn" },
  { key: "push", icon: "k-bell", text: `Tối đa ${PRO_LIMITS.push_slots} khung giờ nhắc ôn mỗi ngày` },
  { key: "ads", icon: "k-sparkle", text: "Không quảng cáo trên app iPhone" },
];

const BENEFIT_OF_CODE = {
  limit_saved_words: "saved",
  limit_advanced_translate: "translate",
  limit_image: "translate",
  limit_voice: "translate",
  limit_dictionary: "dictionary",
  limit_push_slots: "push",
};

/** Lợi ích trong paywall: dòng liên quan tới mã vừa chạm lên đầu (spec §5.2). */
export function paywallBenefits(code) {
  const key = BENEFIT_OF_CODE[code];
  if (!key) return PRO_BENEFITS;
  return [...PRO_BENEFITS.filter((b) => b.key === key), ...PRO_BENEFITS.filter((b) => b.key !== key)];
}

const unlimited = (v, unit) => (v == null ? "Không giới hạn" : `${v}${unit}`);

/** Bảng so sánh Free / Pro (P2, spec §5.3) — số lấy từ hạn mức thật của server. */
export function compareRows() {
  return [
    { label: "Lưu từ", free: unlimited(FREE_LIMITS.saved_words, " từ"), pro: unlimited(PRO_LIMITS.saved_words, " từ") },
    { label: "Dịch câu mỗi ngày", free: unlimited(FREE_LIMITS.advanced_translate, " câu"), pro: unlimited(PRO_LIMITS.advanced_translate, " câu") },
    { label: "Tra từ mới mỗi ngày", free: unlimited(FREE_LIMITS.dictionary, " từ"), pro: unlimited(PRO_LIMITS.dictionary, " từ") },
    { label: "Dịch bằng ảnh", free: unlimited(FREE_LIMITS.image, " lần/ngày"), pro: unlimited(PRO_LIMITS.image, " lần/ngày") },
    { label: "Dịch bằng giọng nói", free: unlimited(FREE_LIMITS.voice, " lần/ngày"), pro: unlimited(PRO_LIMITS.voice, " lần/ngày") },
    { label: "Khung giờ nhắc ôn", free: String(FREE_LIMITS.push_slots), pro: String(PRO_LIMITS.push_slots) },
    { label: "Quảng cáo trên app iPhone", free: "Có", pro: "Không" },
  ];
}

const SOURCE_NOTE = {
  app_store: "Gói App Store · quản lý trong app iPhone",
  web: "Mua trên web, không tự gia hạn",
  gift: "Quà tặng từ Wordly",
};

const ddmm = (d) => (d ? d.slice(0, 5) : "");

/**
 * Chữ + nút của thẻ Pro (Tôi) từ proCardState. action: "upgrade" (Xem gói Pro) | "renew" (Gia hạn) | null.
 * Dòng "Sắp hết" giữ nguyên câu renewalNoticeText cũ.
 */
export function proCardText(state) {
  switch (state?.kind) {
    case "pro": {
      const out = { line: state.until ? `Đang dùng Pro đến ${state.until}` : "Đang dùng Pro" };
      if (SOURCE_NOTE[state.source]) out.note = SOURCE_NOTE[state.source];
      out.action = state.source === "web" ? "renew" : null;
      return out;
    }
    case "expiring":
      return { line: `Đang dùng Pro đến ${state.until}`, warn: renewalNoticeText({ date: state.until, daysLeft: state.daysLeft }), action: "renew" };
    case "grace":
      return { line: `Apple chưa trừ được tiền gia hạn. Bạn vẫn dùng Pro tới ${ddmm(state.until)}`, note: "Cập nhật thanh toán trong app iPhone", action: null };
    case "expired":
      return { line: `Pro đã hết hạn ${ddmm(state.on)}. Dữ liệu của bạn vẫn còn nguyên`, action: "renew" };
    default:
      return { line: "Dịch ảnh, giọng nói không giới hạn", action: "upgrade" };
  }
}
