import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Contact us", description: "Get help with your travel eSIM: FAQs, install guides, and a message form for anything about an order." };

export default function ContactPage() {
  return <RaastaPage view="contact" />;
}
