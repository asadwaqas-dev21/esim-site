import type { Metadata } from "next";
import RaastaPage from "./raasta-page";

export const metadata: Metadata = { title: "Page not found" };

// Unknown addresses get the store's own 404 page, with the header, search and footer.
export default function NotFound() {
  return <RaastaPage view="notfound" />;
}
