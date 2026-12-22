import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <RaastaPage view="legal" />;
}
