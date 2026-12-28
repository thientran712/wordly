// Đồng ý cookie phân tích (Google Analytics) trên web — Luật 91/2025/QH15.
// Mặc định KHÔNG nạp GA và không đặt cookie _ga; chỉ nạp sau khi người dùng
// bấm "Đồng ý". Lựa chọn lưu ở localStorage kèm phiên bản: đổi nội dung xin
// đồng ý thì tăng CONSENT_VERSION để hỏi lại mọi người.
//
// Logic thuần ở đây để test được; UI ở components/privacy/AnalyticsConsent.js.

export const CONSENT_STORAGE_KEY = "wordly-analytics-consent";
export const CONSENT_VERSION = 1;
// Sự kiện window để mở lại banner (link "Cài đặt cookie").
export const OPEN_CONSENT_EVENT = "wordly:open-cookie-settings";

const CHOICES = new Set(["granted", "denied"]);
// Mã đo GA4 dạng G-XXXX — chặn mã lạ vì nó được ghép vào script init.
const GA_ID_RE = /^G-[A-Z0-9]{4,20}$/;

export function isValidGaId(gaId) {
  return typeof gaId === "string" && GA_ID_RE.test(gaId);
}

export function serializeConsent(choice, now = new Date()) {
  if (!CHOICES.has(choice)) throw new Error(`invalid consent choice: ${choice}`);
  return JSON.stringify({ v: CONSENT_VERSION, choice, at: now.toISOString() });
}

// "granted" | "denied" | null (chưa chọn, hỏng, hoặc phiên bản cũ → hỏi lại)
export function parseConsent(raw) {
  if (typeof raw !== "string" || raw === "") return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if (data.v !== CONSENT_VERSION) return null;
  return CHOICES.has(data.choice) ? data.choice : null;
}

export function shouldLoadAnalytics({ gaId, consent }) {
  return isValidGaId(gaId) && consent === "granted";
}

export function shouldShowBanner({ gaId, consent }) {
  return isValidGaId(gaId) && consent === null;
}

// Script init chỉ chạy khi đã đồng ý: analytics được cấp, mọi thứ quảng cáo
// vẫn denied (Consent Mode v2) — Wordly không dùng GA cho quảng cáo.
export function gaInitScript(gaId) {
  if (!isValidGaId(gaId)) throw new Error("invalid GA measurement id");
  return (
    "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;" +
    "gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});" +
    `window['ga-disable-${gaId}']=false;` +
    "gtag('js',new Date());" +
    `gtag('config','${gaId}');`
  );
}

// Tên cookie GA cần xoá khi người dùng rút lại đồng ý.
export function gaCookiesToClear(cookieString) {
  if (typeof cookieString !== "string" || cookieString === "") return [];
  return cookieString
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name === "_ga" || name.startsWith("_ga_") || name === "_gid" || name.startsWith("_gat"));
}
