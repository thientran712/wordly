"use client";

// Banner đồng ý cookie phân tích + nạp Google Analytics SAU khi đồng ý
// (Luật 91/2025/QH15). Không phải modal: thanh nhỏ cuối trang, không chặn
// tương tác. Lúc render phía server và trước khi đọc localStorage: không
// render gì → HTML ban đầu không có script GA.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import Button from "@/components/ui/Button";
import {
  CONSENT_STORAGE_KEY,
  OPEN_CONSENT_EVENT,
  gaCookiesToClear,
  gaInitScript,
  parseConsent,
  serializeConsent,
  shouldLoadAnalytics,
  shouldShowBanner,
} from "@/lib/privacy/analytics-consent";

const CHANGE_EVENT = "wordly:analytics-consent-changed";

function subscribe(onChange) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw() {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null; // localStorage bị chặn → coi như chưa chọn
  }
}

// Server: undefined = "chưa biết" → không render gì.
const getServerSnapshot = () => undefined;

function clearGaCookies() {
  const names = gaCookiesToClear(document.cookie);
  if (names.length === 0) return;
  // GA đặt cookie ở domain cao nhất có thể → thử mọi mức domain.
  const parts = location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const d of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
    }
  }
}

export default function AnalyticsConsent({ gaId }) {
  const raw = useSyncExternalStore(subscribe, readRaw, getServerSnapshot);
  const known = raw !== undefined;
  const consent = known ? parseConsent(raw) : null;
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  const choose = useCallback(
    (choice) => {
      try {
        localStorage.setItem(CONSENT_STORAGE_KEY, serializeConsent(choice));
      } catch {
        // Không lưu được → lựa chọn chỉ có hiệu lực trong trang này
      }
      if (typeof window.gtag === "function") {
        // GA đã nạp trong trang này (đồng ý trước đó) → cập nhật ngay
        window[`ga-disable-${gaId}`] = choice === "denied";
        window.gtag("consent", "update", { analytics_storage: choice });
      }
      if (choice === "denied") clearGaCookies();
      setReopened(false);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [gaId],
  );

  if (!known) return null;

  const load = shouldLoadAnalytics({ gaId, consent });
  const showBanner = shouldShowBanner({ gaId, consent }) || (reopened && shouldShowBanner({ gaId, consent: null }));

  return (
    <>
      {load && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {gaInitScript(gaId)}
          </Script>
        </>
      )}
      {showBanner && (
        <section
          role="region"
          aria-label="Cài đặt cookie"
          className="fixed bottom-3 left-3 right-3 z-[80] mx-auto max-w-xl rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 animate-slide-up"
          style={{
            background: "var(--card-bg)",
            border: "1px solid var(--card-border)",
            color: "var(--ink)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
            marginBottom: "env(safe-area-inset-bottom)",
          }}
        >
          <p className="text-sm flex-1">
            Wordly dùng cookie phân tích (Google Analytics) để cải thiện sản phẩm.{" "}
            <Link href="/privacy" className="underline" style={{ color: "var(--ink-soft)" }}>
              Chính sách quyền riêng tư
            </Link>
          </p>
          <div className="flex gap-2 shrink-0">
            <Button variant="secondary" size="md" onClick={() => choose("denied")}>
              Từ chối
            </Button>
            <Button variant="secondary" size="md" onClick={() => choose("granted")}>
              Đồng ý
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
