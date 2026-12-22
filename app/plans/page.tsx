import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Plans", description: "Data plans for your route: one eSIM for every stop." };

export default function PlansPage() {
  return <RaastaPage view="plans" />;
}
