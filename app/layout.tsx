import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Raasta travel eSIM store", template: "%s | Raasta" },
  description:
    "Build a trip, estimate your data use, compare plans and get one eSIM for every stop on your route.",
};

// viewport-fit=cover lets the mobile bottom bar sit above the iPhone home indicator.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07424c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- the globe canvas draws labels in this family by name */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
