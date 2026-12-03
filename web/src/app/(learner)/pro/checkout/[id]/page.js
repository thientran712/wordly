import CheckoutView from "@/components/pro/CheckoutView";

export const metadata = { title: "Thanh toán Wordly Pro" };

export default async function CheckoutPage({ params }) {
  const { id } = await params;
  return <CheckoutView id={id} />;
}
