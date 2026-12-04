// /pro — giá lấy từ cấu hình server (env), không viết cứng ở client.
import ProPlans from "@/components/pro/ProPlans";
import { webProConfig } from "@/lib/billing/web-pro";

export const metadata = { title: "Wordly Pro" };
export const dynamic = "force-dynamic";

export default function ProPage() {
  const { prices, ready } = webProConfig();
  return <ProPlans prices={prices} ready={ready} />;
}
