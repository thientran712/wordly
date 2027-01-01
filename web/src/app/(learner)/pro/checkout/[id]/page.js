import CheckoutView from "@/components/pro/CheckoutView";
import CheckoutCozy from "@/components/v2/pro/CheckoutCozy";
import { currentUiVersion } from "@/lib/ui/ui-version-server";

export const metadata = { title: "Thanh toán Wordly Pro" };

export default async function CheckoutPage({ params }) {
  const { id } = await params;
  const Screen = (await currentUiVersion()) === "v2" ? CheckoutCozy : CheckoutView;
  return <Screen id={id} />;
}
