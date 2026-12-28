"use client";

// Mở lại banner đồng ý cookie phân tích để đổi lựa chọn (đặt ở /privacy).
import { OPEN_CONSENT_EVENT } from "@/lib/privacy/analytics-consent";

export default function CookieSettingsButton() {
  return (
    <button
      type="button"
      className="underline self-start font-semibold"
      style={{ color: "var(--electric)" }}
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
    >
      Cài đặt cookie
    </button>
  );
}
