import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "About us", description: "Raasta sells travel eSIMs built around your route, so one eSIM covers every stop." };

export default function AboutPage() {
  return <RaastaPage view="about" />;
}
