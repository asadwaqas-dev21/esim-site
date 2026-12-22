import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Terms and conditions" };

export default function TermsPage() {
  return <RaastaPage view="legal" />;
}
