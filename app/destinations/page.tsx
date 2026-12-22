import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Destinations", description: "Travel eSIMs for every country, priced in your own currency." };

export default function DestinationsPage() {
  return <RaastaPage view="destinations" />;
}
