import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Checkout", description: "Pay for your travel eSIM." };

export default function CheckoutPage() {
  return <RaastaPage view="checkout" />;
}
