import { cacheLife } from "next/cache";

// Used when the live rate feed cannot be reached.
const FALLBACK: Record<string, number> = {
  USD: 1, EUR: 0.86, GBP: 0.75, AED: 3.67, SAR: 3.75, QAR: 3.64, OMR: 0.385, KWD: 0.307,
  BHD: 0.376, JOD: 0.709, PKR: 281, INR: 88, BDT: 122, LKR: 300, NPR: 141, TRY: 41,
  EGP: 48, MAD: 9.2, ZAR: 17.6, KES: 129, NGN: 1500, CAD: 1.39, AUD: 1.53, NZD: 1.72,
  JPY: 150, KRW: 1390, CNY: 7.12, SGD: 1.29, MYR: 4.2, THB: 32.5, IDR: 16500, VND: 26300,
  PHP: 58, CHF: 0.8, SEK: 9.5, NOK: 10.1, DKK: 6.4, PLN: 3.65, BRL: 5.4, MXN: 18.5,
};

async function getRates(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("hours");
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = await res.json();
    if (data?.result === "success" && data.rates?.USD === 1) return data.rates;
  } catch {}
  return FALLBACK;
}

// Country of the visitor, as the host's edge network reports it.
const HEADERS = ["x-vercel-ip-country", "cf-ipcountry", "cloudfront-viewer-country", "x-country-code"];

export async function GET(request: Request) {
  const raw = HEADERS.map((h) => request.headers.get(h)).find(Boolean) ?? "";
  const country = /^[A-Z]{2}$/i.test(raw) && raw.toUpperCase() !== "XX" ? raw.toUpperCase() : null;
  return Response.json(
    { country, rates: await getRates() },
    // The answer depends on where the visitor is now; rates are cached on the server instead.
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
