/* Raasta API layer.
   The UI only ever talks to window.API. Everything below is mock data.
   To go live, keep each function's name and return shape, and replace its body
   with a fetch() to YOUR backend. Provider keys and payment secrets stay on the
   backend; never put them in this file.

   getDestinations()                 -> [{code,name,region,fromUSD}]
   getPlans({codes,days})            -> [{id,scope,coverage,gb|null,days,priceUSD,hotspot}]
   createOrder({planId,qty,email})   -> {orderId,amountUSD,clientSecret}
   confirmPayment({orderId,method})  -> {status,esims:[Esim]}
   topUp({id,gb})                    -> {addedGb}
   Esim: {id,name,coverage,gb|null,usedGb,days,daysLeft,status,activationCode,sample}
*/
{
const wait = ms => new Promise(r => setTimeout(r, ms));
const cents = n => Math.max(3, Math.round(n)) - 0.1;

// code, name, region, (unused), sample rate
const C = `AE|United Arab Emirates|Middle East|city|2.4
SA|Saudi Arabia|Middle East|dunes|2.3
QA|Qatar|Middle East|city|2.4
OM|Oman|Middle East|dunes|2.6
JO|Jordan|Middle East|dunes|2.5
TR|Türkiye|Europe|domes|1.5
GB|United Kingdom|Europe|town|1.6
FR|France|Europe|town|1.6
DE|Germany|Europe|town|1.5
IT|Italy|Europe|town|1.5
ES|Spain|Europe|islands|1.5
PT|Portugal|Europe|islands|1.6
NL|Netherlands|Europe|town|1.6
CH|Switzerland|Europe|peaks|2
GR|Greece|Europe|islands|1.6
AZ|Azerbaijan|Asia|city|2.2
UZ|Uzbekistan|Asia|domes|2.1
PK|Pakistan|Asia|peaks|1.6
IN|India|Asia|domes|1.7
LK|Sri Lanka|Asia|islands|1.9
MV|Maldives|Asia|islands|3.4
TH|Thailand|Asia|temple|1.5
MY|Malaysia|Asia|islands|1.5
SG|Singapore|Asia|city|1.5
ID|Indonesia|Asia|temple|1.7
VN|Vietnam|Asia|temple|1.6
JP|Japan|Asia|peaks|1.8
KR|South Korea|Asia|temple|1.7
CN|China|Asia|temple|1.8
US|United States|Americas|city|1.7
CA|Canada|Americas|peaks|2
MX|Mexico|Americas|dunes|2
BR|Brazil|Americas|islands|2.1
EG|Egypt|Africa|dunes|2.7
MA|Morocco|Africa|domes|2.3
ZA|South Africa|Africa|peaks|2.3
KE|Kenya|Africa|dunes|2.6
AU|Australia|Oceania|islands|1.8
NZ|New Zealand|Oceania|peaks|1.9`.split('\n').map(l => {
  const [code, name, region, , rate] = l.split('|');
  return { code, name, region, rate: +rate };
});

const terms = [[7, 1], [15, 1.08], [30, 1.2], [60, 1.45], [90, 1.7]];
const capped = (rate, gb, mult, f) => cents(rate * gb ** 0.82 * 1.15 * mult * f);
const issued = {};   // plans quoted, by id
const orders = {};

window.API = {
  async getDestinations() {
    return C.map(({ rate, ...c }) => ({ ...c, fromUSD: capped(rate, 3, 1, 1) }));
  },

  async getPlans({ codes, days }) {
    const cs = codes.map(k => C.find(c => c.code === k)).filter(Boolean);
    if (!cs.length) return [];
    const regions = new Set(cs.map(c => c.region));
    const scope = cs.length === 1 ? 'country' : regions.size === 1 ? 'region' : 'global';
    const coverage = scope === 'country' ? cs[0].name : scope === 'region' ? cs[0].region : 'Global';
    const mult = { country: 1, region: 1.25, global: 1.7 }[scope];
    const rate = cs.reduce((s, c) => s + c.rate, 0) / cs.length;
    const [term, f] = terms.find(t => t[0] >= days) || terms[4];
    const list = [3, 5, 10, 20, 50].map(gb => ({
      id: [coverage, gb, term].join('-').toLowerCase().replace(/\s+/g, '-'),
      scope, coverage, gb, days: term, hotspot: 'Hotspot included',
      priceUSD: capped(rate, gb, mult, f)
    }));
    list.push({
      id: [coverage, 'unlimited', days].join('-').toLowerCase().replace(/\s+/g, '-'),
      scope, coverage, gb: null, days, hotspot: 'Hotspot up to 1 GB a day',
      priceUSD: cents(days ** 0.85 * 3.2 * mult * Math.sqrt(rate / 1.6))
    });
    list.forEach(p => issued[p.id] = p);
    return list;
  },

  // Backend: re-price the plan server-side, create the order, then open a
  // payment session with the gateway and return its client token.
  async createOrder({ planId, qty, email }) {
    await wait(500);
    const plan = issued[planId];
    if (!plan) throw new Error('That plan is no longer available. Choose a plan again.');
    const orderId = 'RS-' + Math.floor(100000 + Math.random() * 900000);
    orders[orderId] = { plan, qty, email };
    return { orderId, amountUSD: plan.priceUSD * qty, clientSecret: 'demo' };
  },

  // Backend: wait for the gateway's webhook, then order the eSIM profile from
  // the eSIM provider. Never issue an eSIM on the browser's word alone.
  async confirmPayment({ orderId }) {
    await wait(1100);
    const { plan, qty } = orders[orderId];
    return {
      status: 'paid',
      esims: Array.from({ length: qty }, (_, i) => ({
        id: orderId + '-' + (i + 1), name: plan.coverage + ' eSIM', coverage: plan.coverage,
        gb: plan.gb, usedGb: 0, days: plan.days, daysLeft: plan.days, status: 'ready',
        activationCode: 'DEMO-NOT-A-REAL-ESIM-' + orderId + '-' + (i + 1)
      }))
    };
  },

  async topUp({ gb }) { await wait(400); return { addedGb: gb }; },

  sampleEsim: {
    id: 'RS-SAMPLE-1', name: 'Europe eSIM', coverage: 'Europe', gb: 10, usedGb: 6.2,
    days: 30, daysLeft: 12, status: 'active', activationCode: 'DEMO-NOT-A-REAL-ESIM', sample: true
  },

  // Units of each currency per 1 USD. getLocale() replaces these with live rates.
  // These approximate ones only cover the first moments of a first visit.
  rates: {
    USD: 1, EUR: 0.86, GBP: 0.75, AED: 3.67, SAR: 3.75, QAR: 3.64, OMR: 0.385, KWD: 0.307,
    BHD: 0.376, JOD: 0.709, PKR: 281, INR: 88, BDT: 122, LKR: 300, NPR: 141, TRY: 41,
    EGP: 48, MAD: 9.2, ZAR: 17.6, KES: 129, NGN: 1500, CAD: 1.39, AUD: 1.53, NZD: 1.72,
    JPY: 150, KRW: 1390, CNY: 7.12, SGD: 1.29, MYR: 4.2, THB: 32.5, IDR: 16500, VND: 26300,
    PHP: 58, CHF: 0.8, SEK: 9.5, NOK: 10.1, DKK: 6.4, PLN: 3.65, BRL: 5.4, MXN: 18.5
  },

  // The visitor's country and its currency (see locale.js and app/api/locale/route.ts).
  // quickLocale() answers at once from the last visit or a guess; getLocale() asks the server.
  quickLocale() {
    const l = Locale.quick();
    if (l.rates) this.rates = l.rates;
    return l;
  },
  async getLocale() {
    const l = await Locale.detect();
    if (l.rates) this.rates = l.rates;
    return l;
  },

  // Backend: return real, verified customer reviews here (your own database or a
  // review provider). Keep sample: true off real ones; the page labels samples as such.
  async getReviews() {
    return [
      ['Ayesha', 'PK', ['TR', 'AE'], 9, 10, 'Installed it at home the night before. I had maps open in Istanbul before I reached baggage claim.'],
      ['Daniel', 'GB', ['TH', 'MY', 'SG'], 16, 20, 'Three countries on one eSIM. I never had to think about switching anything at the border.'],
      ['Fatima', 'AE', ['GB'], 7, 5, 'Kept my own number for WhatsApp and used this for data. Topping up halfway took about a minute.'],
      ['Omar', 'SA', ['JP', 'KR'], 12, null, 'Unlimited was the right call. Navigation, translation and photo backups all day, no slowdowns I noticed.'],
      ['Sofia', 'ES', ['MA'], 6, 3, 'Clear setup steps with pictures. Connected as soon as the plane landed in Marrakech.'],
      ['Ravi', 'IN', ['AE', 'OM'], 8, 10, 'The data estimate was close to what I really used. I did not pay for a big pack I would waste.'],
      ['Hannah', 'DE', ['ID', 'VN'], 21, 20, 'Ran a couple of work calls over hotspot from Bali. Stable enough that nobody noticed.'],
      ['Bilal', 'PK', ['SA'], 14, 10, 'Used it for Umrah. Coverage in Makkah and Madinah was steady the whole two weeks.']
    ].map(([name, from, route, days, gb, text], i) => ({ id: 'sample-' + i, name, from, route, days, gb, rating: [3, 5].includes(i) ? 4 : 5, text, sample: true }));
  },

  // Contact buttons in the support panel. Each shows only when it is filled in,
  // e.g. whatsapp: '+92 300 1234567', email: 'help@yourdomain.com'.
  support: { whatsapp: '', email: '' },

  // Turn methods on or off to match the gateway you connect.
  paymentMethods: [
    { id: 'card', name: 'Debit or credit card' },
    { id: 'wallet', name: 'Apple Pay or Google Pay' },
    { id: 'paypal', name: 'PayPal' }
  ]
};
}
