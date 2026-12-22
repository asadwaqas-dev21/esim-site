import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "For Business", description: "Travel eSIMs for your whole team, in one order." };

export default function BusinessPage() {
  return <RaastaPage view="business" />;
}
