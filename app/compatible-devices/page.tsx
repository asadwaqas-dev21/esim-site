import type { Metadata } from "next";
import RaastaPage from "../raasta-page";

export const metadata: Metadata = { title: "Phones that work with eSIM", description: "Check if your iPhone, Samsung Galaxy, Google Pixel or other phone supports eSIM before you buy." };

export default function CompatibleDevicesPage() {
  return <RaastaPage view="devices" />;
}
