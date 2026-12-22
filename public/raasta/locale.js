/* Visitor country -> currency.
   Locale.detect() asks /api/locale for the country (from the host's geo header) and live
   exchange rates. Without a header (local dev, other hosts) it guesses the country from the
   browser's time zone, then its language region. */
{
const EUR = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AD MC SM VA ME XK';
const CUR = {
  EUR, USD: 'US EC SV PA PR TL', GBP: 'GB IM JE GG', CHF: 'CH LI', AUD: 'AU', NZD: 'NZ', CAD: 'CA',
  AED: 'AE', SAR: 'SA', QAR: 'QA', OMR: 'OM', KWD: 'KW', BHD: 'BH', JOD: 'JO', ILS: 'IL', LBP: 'LB', IQD: 'IQ', IRR: 'IR',
  TRY: 'TR', EGP: 'EG', MAD: 'MA', DZD: 'DZ', TND: 'TN', ZAR: 'ZA', KES: 'KE', NGN: 'NG', GHS: 'GH', TZS: 'TZ', UGX: 'UG', ETB: 'ET',
  PKR: 'PK', INR: 'IN', BDT: 'BD', LKR: 'LK', NPR: 'NP', MVR: 'MV', AFN: 'AF',
  AZN: 'AZ', UZS: 'UZ', KZT: 'KZ', GEL: 'GE', AMD: 'AM', RUB: 'RU', UAH: 'UA',
  CNY: 'CN', HKD: 'HK', TWD: 'TW', JPY: 'JP', KRW: 'KR', SGD: 'SG', MYR: 'MY', THB: 'TH', IDR: 'ID', VND: 'VN', PHP: 'PH', KHR: 'KH',
  SEK: 'SE', NOK: 'NO', DKK: 'DK', ISK: 'IS', PLN: 'PL', CZK: 'CZ', HUF: 'HU', RON: 'RO', BGN: 'BG', RSD: 'RS',
  MXN: 'MX', BRL: 'BR', ARS: 'AR', CLP: 'CL', COP: 'CO', PEN: 'PE', UYU: 'UY'
};
const byCountry = {};
for (const [cur, cs] of Object.entries(CUR)) cs.split(' ').forEach(c => byCountry[c] = cur);

// Common time zones -> country, for when the server cannot tell.
const TZ = {
  'Asia/Karachi': 'PK', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Muscat': 'OM', 'Asia/Kuwait': 'KW',
  'Asia/Bahrain': 'BH', 'Asia/Amman': 'JO', 'Asia/Jerusalem': 'IL', 'Asia/Beirut': 'LB', 'Asia/Baghdad': 'IQ', 'Asia/Tehran': 'IR',
  'Europe/Istanbul': 'TR', 'Africa/Cairo': 'EG', 'Africa/Casablanca': 'MA', 'Africa/Johannesburg': 'ZA', 'Africa/Nairobi': 'KE',
  'Africa/Lagos': 'NG', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP',
  'Indian/Maldives': 'MV', 'Asia/Kabul': 'AF', 'Asia/Baku': 'AZ', 'Asia/Tashkent': 'UZ', 'Asia/Almaty': 'KZ', 'Asia/Tbilisi': 'GE',
  'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY', 'Asia/Bangkok': 'TH', 'Asia/Jakarta': 'ID', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Manila': 'PH',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Rome': 'IT', 'Europe/Madrid': 'ES',
  'Europe/Lisbon': 'PT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/Vienna': 'AT', 'Europe/Zurich': 'CH',
  'Europe/Athens': 'GR', 'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO', 'Europe/Copenhagen': 'DK', 'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ', 'Europe/Budapest': 'HU', 'Europe/Bucharest': 'RO', 'Europe/Moscow': 'RU', 'Europe/Kiev': 'UA', 'Europe/Kyiv': 'UA',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Mexico_City': 'MX', 'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR', 'America/Santiago': 'CL', 'America/Bogota': 'CO', 'America/Lima': 'PE',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Perth': 'AU', 'Australia/Brisbane': 'AU', 'Pacific/Auckland': 'NZ'
};

const guess = () => {
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  if (TZ[tz]) return TZ[tz];
  if (tz.startsWith('America/') && !tz.includes('Argentina')) return 'US';
  for (const l of navigator.languages || [navigator.language]) { const r = (l.split('-')[1] || '').toUpperCase(); if (byCountry[r]) return r; }
  return null;
};

const KEY = 'raasta-locale', of = (country, rates) => ({ country, currency: country ? (byCountry[country] || 'USD') : 'USD', rates });
window.Locale = {
  currencyOf: c => byCountry[c] || 'USD',
  // Right away, without the network: the last answer from /api/locale, or a guess.
  quick() {
    let last = null; try { last = JSON.parse(localStorage.getItem(KEY)); } catch {}
    return of(last?.country || guess(), last?.rates || null);
  },
  async detect() {
    let data = {};
    try { const r = await fetch('/api/locale', { cache: 'no-store', signal: AbortSignal.timeout(4000) }); if (r.ok) data = await r.json(); } catch {}
    if (data.rates) try { localStorage.setItem(KEY, JSON.stringify({ country: data.country || null, rates: data.rates })); } catch {}
    return of(data.country || guess(), data.rates || null);
  }
};
}
