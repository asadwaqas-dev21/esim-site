import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "FAQs", description: "Answers about travel eSIMs, data, WhatsApp and your phone." };

export default function FaqsPage() {
  return <RaastaPage view="faqs" />;
}
