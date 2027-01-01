import { baloo, nunito } from "@/lib/design/fonts";
import WebClientHeader from "@/components/layout/WebClientHeader";
import PaywallSheet from "@/components/v2/pro/PaywallSheet";
import OnboardingGate from "./OnboardingGate";
import AnalyticsConsent from "@/components/privacy/AnalyticsConsent";
import AppShell from "./AppShell";

// Gốc trang khi UI_V2 bật cho người này (plan Phase 2 Q1). Chỉ giao diện sáng (spec §9-D3):
// data-theme="light" để các trang cũ chưa vẽ lại vẫn sáng; color-scheme: light để
// ô nhập/thanh cuộn của trình duyệt không chuyển tối khi máy đặt chế độ tối.
// OnboardingGate: Điều khoản (bản Cozy) → Chọn mục tiêu (lát F). proConfig = webProConfig() (giá + đã cấu hình SePay chưa).
export default function V2Root({ signedIn, proConfig, gaId, children }) {
  return (
    <html lang="vi" data-theme="light" data-ui="v2" className={`${baloo.variable} ${nunito.variable}`} style={{ colorScheme: "light" }}>
      <body
        style={{ background: "var(--cz-bg)", color: "var(--cz-ink)", fontFamily: 'var(--cz-font-nunito), "Nunito", system-ui, sans-serif', minHeight: "100vh" }}
      >
        <WebClientHeader />
        <AppShell signedIn={signedIn}>{children}</AppShell>
        <PaywallSheet prices={proConfig.prices} ready={proConfig.ready} />
        <OnboardingGate />
        {gaId && <AnalyticsConsent gaId={gaId} />}
      </body>
    </html>
  );
}
