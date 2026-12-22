import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Refund policy" };

export default function RefundsPage() {
  return <RaastaPage view="legal" />;
}
