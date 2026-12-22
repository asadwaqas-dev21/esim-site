import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "My eSIMs", description: "Your eSIMs, their install codes and data left." };

export default function MyEsimsPage() {
  return <RaastaPage view="my-esims" />;
}
