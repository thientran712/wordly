// /pro — giá lấy từ cấu hình server (env), không viết cứng ở client. UI_V2 → bản Cozy.
import ProPlans from "@/components/pro/ProPlans";
import ProScreen from "@/components/v2/pro/ProScreen";
import { webProConfig } from "@/lib/billing/web-pro";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export const metadata = { title: "Wordly Pro" };
export const dynamic = "force-dynamic";

export default async function ProPage() {
  const { prices, ready } = webProConfig();
  const Screen = (await currentUiVersion()) === "v2" ? ProScreen : ProPlans;
  return <Screen prices={prices} ready={ready} />;
}
