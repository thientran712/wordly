import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AppSidebar from "@/components/layout/AppSidebar";
import MainContent from "@/components/layout/MainContent";
import WebClientHeader from "@/components/layout/WebClientHeader";
import PaywallModal from "@/components/pro/PaywallModal";
import TermsGate from "@/components/auth/TermsGate";
import AnalyticsConsent from "@/components/privacy/AnalyticsConsent";
import { webProConfig } from "@/lib/billing/web-pro";
import V2Root from "@/components/v2/shell/V2Root";
import { currentUiContext } from "@/lib/ui/ui-version-server";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata = {
  title: "Wordly · Học tiếng Anh mỗi ngày",
  description: "Mỗi ngày một từ mới — Học tiếng Anh thú vị và hiệu quả",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Cờ UI_V2 đọc theo từng request (lib/ui/ui-version-server.js) → layout gốc động.
// v1 (mặc định) giữ nguyên như cũ; v2 = vỏ UI Cozy (plan Phase 2 Q1).
export default async function RootLayout({ children }) {
  const ui = await currentUiContext();
  if (ui.version === "v2") {
    return (
      <V2Root signedIn={ui.signedIn} monthPrice={webProConfig().prices.month} gaId={GA_MEASUREMENT_ID}>
        {children}
      </V2Root>
    );
  }
  return (
    <html lang="vi" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('wordly-theme');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body style={{ fontFamily: "var(--font-jakarta)" }} suppressHydrationWarning>
        <WebClientHeader />
        <div className="flex min-h-screen">
          <AppSidebar />
          <MainContent>{children}</MainContent>
        </div>
        <PaywallModal monthPrice={webProConfig().prices.month} />
        <TermsGate />
        {/* GA chỉ nạp sau khi người dùng đồng ý (Luật 91/2025) — xem AnalyticsConsent */}
        {GA_MEASUREMENT_ID && <AnalyticsConsent gaId={GA_MEASUREMENT_ID} />}
      </body>
    </html>
  );
}
