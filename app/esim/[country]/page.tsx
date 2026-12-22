import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RaastaPage from "../../raasta-page";
import { COUNTRIES, countryBySlug } from "../../raasta-countries";

type Props = { params: Promise<{ country: string }> };

export function generateStaticParams() {
  return COUNTRIES.map((c) => ({ country: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = countryBySlug((await params).country);
  if (!c) return { title: "Destination not found" };
  return {
    title: `eSIM for ${c.name}`,
    description: `Travel eSIM for ${c.name}: data plans from 7 to 90 days, priced in your own currency. Keep your own number for calls and WhatsApp.`,
  };
}

export default async function CountryPage({ params }: Props) {
  const c = countryBySlug((await params).country);
  if (!c) notFound();
  return <RaastaPage view="country" country={c.name} />;
}
