import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Cookie policy" };

export default function CookiesPage() {
  return <RaastaPage view="legal" />;
}
