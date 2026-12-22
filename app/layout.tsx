import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Raasta travel eSIM store",
  description:
    "Build a trip, estimate your data use, compare plans and get one eSIM for every stop on your route.",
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
