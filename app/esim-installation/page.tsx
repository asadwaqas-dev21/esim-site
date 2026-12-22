import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "eSIM installation", description: "Check your phone, then install your eSIM in four steps before you fly." };

export default function EsimInstallationPage() {
  return <RaastaPage view="installation" />;
}
