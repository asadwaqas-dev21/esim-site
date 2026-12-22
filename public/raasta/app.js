{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (k, w, many) => k + ' ' + (k === 1 ? w : many || w + 's');

/* ---------- country helpers ---------- */
const POS = { AE: [54.4, 24.4], SA: [45, 24], QA: [51.3, 25.3], OM: [57, 21.5], JO: [36.2, 31], TR: [32.8, 39.5], GB: [-1.5, 52.5], FR: [2.4, 47], DE: [10.3, 51], IT: [12.5, 42.5], ES: [-3.7, 40.4], PT: [-8.4, 39.6], NL: [5.3, 52.2], CH: [8.2, 46.8], GR: [22.5, 39], AZ: [48.5, 40.3], UZ: [64, 41.5], PK: [70, 30.5], IN: [78.5, 22], LK: [80.7, 7.6], MV: [73.4, 3.5], TH: [101, 15], MY: [102, 4], SG: [103.8, 1.35], ID: [110.4, -7.2], VN: [107.5, 15.5], JP: [138.3, 36.3], KR: [127.8, 36.4], CN: [105, 34], US: [-98, 39], CA: [-105, 55], MX: [-102, 23.5], BR: [-51, -11], EG: [30, 26.8], MA: [-6.5, 32], ZA: [24.5, -29.5], KE: [37.8, .5], AU: [134, -25], NZ: [173, -41.5] };
const flag = c => `<img class="flag" src="flags/${esc(c.code.toLowerCase())}.svg" alt="" width="28" height="28">`;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const tween = (el, to, f) => {
  const from = el._v ?? to; el._v = to; cancelAnimationFrame(el._r);
  if (calm || from === to) return el.textContent = f(to);
  const t0 = performance.now(), go = t => { const k = Math.min(1, (t - t0) / 600), e = 1 - (1 - k) ** 3; el.textContent = f(from + (to - from) * e); if (k < 1) el._r = requestAnimationFrame(go); };
  el._r = requestAnimationFrame(go);
};
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
const reveal = () => $$('.rv:not(.in)').forEach(e => io.observe(e));

/* ---------- state ---------- */
const KEY = 'raasta-v1';
const S = { stops: [['TR', 5], ['AE', 3], ['TH', 5]], use: { social: 1, video: .5, calls: .5, laptop: 0 }, cur: 'USD', esims: [], plan: null, qty: 1, email: '', method: 'card', region: 'All' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ stops: S.stops, use: S.use, cur: S.cur, esims: S.esims })); } catch {} };
let D = [], plans = [], busy = false;
const by = k => D.find(c => c.code === k);
const days = () => S.stops.reduce((s, x) => s + x[1], 0);
const money = u => { const [s, k, d] = API.currencies[S.cur]; return s + (u * k).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

/* Approximate GB per hour; maps and chat are a flat daily allowance. */
const uses = [['social', 'Social media', .7], ['video', 'Watching video', .9], ['calls', 'Video calls', .6], ['laptop', 'Laptop on hotspot', .4]];
const presets = { Light: { social: .5, video: 0, calls: 0, laptop: 0 }, Everyday: { social: 1, video: .5, calls: .5, laptop: 0 }, Heavy: { social: 2, video: 1.5, calls: 1, laptop: 2 } };
const need = () => Math.max(1, Math.ceil(days() * (.15 + uses.reduce((s, u) => s + S.use[u[0]] * u[2], 0))));
const best = () => plans.filter(x => x.gb === null || x.gb >= need()).sort((a, b) => a.priceUSD - b.priceUSD)[0];
const size = x => x.gb === null ? 'Unlimited' : x.gb + ' GB';

let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3200); };

/* ---------- home ---------- */
const globe = Globe($('#globe'));
let fresh = '';
const drawRoute = () => {
  $('#legs').innerHTML = S.stops.map(([k, d], i) => { const c = by(k), nm = esc(c.name); return `<div class="leg${k === fresh ? ' new' : ''}">${flag(c)}<b>${nm}</b><div class="step"><button data-act="day" data-i="${i}" data-d="-1" aria-label="One day less in ${nm}">−</button><span>${n(d, 'day')}</span><button data-act="day" data-i="${i}" data-d="1" aria-label="One day more in ${nm}">+</button></div>${S.stops.length > 1 ? `<button class="x" data-act="del" data-i="${i}" aria-label="Remove ${nm}">×</button>` : ''}</div>`; }).join('')
    + (S.stops.length < 5 ? '<button class="add" data-act="add"><i>+</i>Add a stop</button>' : '');
  fresh = '';
  globe.set(S.stops.map(([k]) => ({ name: by(k).name, lon: (POS[k] || [0, 0])[0], lat: (POS[k] || [0, 0])[1] })));
};
const drawNeed = () => {
  const g = need();
  tween($('#need'), g, v => Math.round(v)); $('#needT').textContent = `for ${n(days(), 'day')} away`;
  $('#fill').style.setProperty('--l', Math.min(84, 38 + Math.sqrt(g) * 5));
  uses.forEach(u => { $('#o-' + u[0]).textContent = S.use[u[0]] ? S.use[u[0]] + ' h a day' : 'None'; const r = $('#u-' + u[0]); r.value = S.use[u[0]]; r.style.setProperty('--v', S.use[u[0]] / 6 * 100 + '%'); });
  $('#seg').innerHTML = Object.keys(presets).map(k => `<button data-act="preset" data-k="${k}" aria-pressed="${uses.every(u => presets[k][u[0]] === S.use[u[0]])}">${k}</button>`).join('');
  const b = best();
  if (b) { tween($('#sumP'), b.priceUSD, money); $('#sumT').textContent = `${size(b)}, ${b.coverage} plan, ${n(days(), 'day')}`; }
};
const poster = (c, i) => `<button class="place rv" style="--i:${i % 3}" data-act="go" data-k="${esc(c.code)}"><svg viewBox="0 0 200 150" aria-hidden="true"><path d="${GEO.shapes[c.code] || ''}"/></svg><div class="cap">${flag(c)}<b>${esc(c.name)}</b><span>from ${money(c.fromUSD)}</span></div></button>`;
const drawAll = () => {
  const q = $('#q').value.trim().toLowerCase();
  $('#regs').innerHTML = ['All', ...new Set(D.map(c => c.region))].map(x => `<button data-act="reg" data-k="${esc(x)}" aria-pressed="${x === S.region}">${esc(x)}</button>`).join('');
  const m = D.filter(c => (S.region === 'All' || c.region === S.region) && c.name.toLowerCase().includes(q));
  $('#all').innerHTML = m.map(poster).join('') || '<p style="grid-column:1/-1">No country matches. Check the spelling, or choose All.</p>';
  reveal();
};
const drawPick = () => {
  const q = $('#pq').value.trim().toLowerCase();
  $('#plist').innerHTML = D.filter(c => !S.stops.some(s => s[0] === c.code) && c.name.toLowerCase().includes(q)).map(c => `<button data-act="pick" data-k="${esc(c.code)}">${flag(c)}${esc(c.name)}<span>${esc(c.region)}</span></button>`).join('') || '<p>No country matches. Check the spelling.</p>';
};

/* ---------- plans ---------- */
const legs = () => `<ul class="legs">${S.stops.map(([k, d]) => `<li>${flag(by(k))}${esc(by(k).name)}<span>${n(d, 'day')}</span></li>`).join('')}</ul>`;
const drawPlans = () => {
  const b = best(), g = need(), d = days();
  const row = (x, i) => {
    const f = x.gb === null ? 1 : Math.min(1, x.gb / g), is = x === b;
    const txt = f < 1 ? `Lasts about ${n(Math.max(1, Math.floor(d * f)), 'day')} of your ${d}` : `Covers all ${n(d, 'day')} of your trip`;
    const why = x.gb === null ? 'Our pick: at your usage, unlimited costs less than a big data pack' : `Our pick: the cheapest plan that covers your ${g} GB`;
    return `<div class="plan${is ? ' best' : ''}" style="--i:${i}">${is ? `<div class="why">${why}</div>` : ''}<div class="size">${size(x)}</div><div class="mid"><div class="last"><i style="width:${f * 100}%"></i></div>${txt}. Valid ${n(x.days, 'day')}. ${esc(x.hotspot)}.</div><div class="price">${money(x.priceUSD)}<small>${money(x.priceUSD / d)} a day</small></div><button class="btn${is ? '' : ' alt'}" data-act="choose" data-k="${esc(x.id)}">Choose plan</button></div>`;
  };
  const cov = b.scope === 'country' ? 'Works in ' + b.coverage + ' only' : b.scope === 'region' ? `One regional plan covers ${list(S.stops.map(s => by(s[0]).name))}` : 'Your stops are in different regions, so these are global plans';
  $('#plansV').innerHTML = `<h1 tabindex="-1">${esc(b.coverage)} plans for ${n(d, 'day')}</h1><p class="sub">${esc(cov)}.</p><div class="two"><aside class="side">${legs()}<dl><div><dt>Trip length</dt><dd>${n(d, 'day')}</dd></div><div><dt>Data you need</dt><dd>about ${g} GB</dd></div></dl><a class="link" style="margin-right:22px" href="#home">Edit route</a><a class="link" href="#data">Edit data use</a></aside><div>${[b, ...plans.filter(x => x !== b)].map(row).join('')}<p class="note" style="margin-top:14px">Sample prices. "Lasts" is an estimate from your daily use.</p></div></div>`;
};

/* ---------- checkout ---------- */
const drawCheckout = () => {
  const x = S.plan;
  if (!x) { $('#checkoutV').innerHTML = '<h1 tabindex="-1">Choose a plan first</h1><p style="margin-bottom:20px">Your checkout is empty. Plans for your current route are ready to compare.</p><a class="btn" href="#plans">See plans for this trip</a>'; return; }
  $('#checkoutV').innerHTML = `<h1 tabindex="-1">Checkout</h1><p class="sub">This is a demo. Nothing is charged and no email is sent.</p><div class="two"><form class="form" id="pay" novalidate>
<fieldset><legend>Travellers</legend><div class="qty"><button type="button" data-act="qty" data-d="-1" aria-label="One traveller less">−</button><b id="qn">${S.qty}</b><button type="button" data-act="qty" data-d="1" aria-label="One traveller more">+</button></div><p class="note">Each phone needs its own eSIM.</p></fieldset>
<fieldset><legend>Where to send it</legend><label class="t">Email<input class="field" id="email" type="email" autocomplete="email" value="${esc(S.email)}" aria-describedby="e1"></label><p class="err" id="e1" role="alert" hidden></p></fieldset>
<fieldset><legend>How to pay</legend>${API.paymentMethods.map(m => `<label class="opt"><input type="radio" name="m" value="${esc(m.id)}"${m.id === S.method ? ' checked' : ''}>${esc(m.name)}</label>`).join('')}<div id="slot"></div></fieldset>
<div><label class="tick"><input type="checkbox" id="ok"><span>My phone supports eSIM and is not locked to a carrier. <a href="#phone">Check my phone</a></span></label><p class="err" id="e2" role="alert" hidden></p></div>
<div><button class="btn pay" id="payb"></button><p class="err" id="e3" role="alert" hidden></p></div></form>
<aside class="side"><h3 style="margin-bottom:16px">${esc(x.coverage)} eSIM, ${size(x)}</h3>${legs()}<dl><div><dt>Valid for</dt><dd>${n(x.days, 'day')}</dd></div><div><dt>Starts</dt><dd>When you land</dd></div><div><dt>Price each</dt><dd>${money(x.priceUSD)}</dd></div><div class="tot"><dt>Total</dt><dd id="tot"></dd></div></dl></aside></div>`;
  drawPay();
};
const drawPay = () => {
  const t = money(S.plan.priceUSD * S.qty);
  $('#qn').textContent = S.qty; $('#tot').textContent = t; $('#payb').textContent = `Pay ${t} (demo)`;
  /* Mount the gateway's own hosted card fields inside #slot. */
  $('#slot').innerHTML = S.method === 'card' ? '<div class="card"><div>Card number</div><div>MM / YY</div><div>CVC</div></div><p class="note" style="margin-top:8px">Card entry is off until a payment provider is connected.</p>' : `<p class="note">You would confirm in ${S.method === 'paypal' ? 'PayPal' : 'your phone’s wallet'} after pressing Pay.</p>`;
};
const say = (id, m) => { const e = $(id); e.textContent = m; e.hidden = !m; return !m; };
let paid = false;
const pay = async () => {
  if (busy) return;
  const a = say('#e1', /^\S+@\S+\.\S{2,}$/.test(S.email) ? '' : 'Enter an email address, like name@example.com.');
  const b = say('#e2', $('#ok').checked ? '' : 'Confirm your phone supports eSIM before paying.');
  if (!a) return $('#email').focus(); if (!b) return $('#ok').focus();
  busy = true; const btn = $('#payb'); btn.disabled = true; btn.innerHTML = '<i class="spin"></i>Processing payment'; say('#e3', '');
  try {
    const order = await API.createOrder({ planId: S.plan.id, qty: S.qty, email: S.email });
    const res = await API.confirmPayment({ orderId: order.orderId, method: S.method });
    if (res.status !== 'paid') throw new Error('The payment did not go through. Try another way to pay.');
    S.esims.unshift(...res.esims); S.plan = null; S.qty = 1; paid = true; save();
    location.hash = 'my-esims';
  } catch (e) { btn.disabled = false; drawPay(); say('#e3', e.message); }
  busy = false;
};

/* ---------- my eSIMs ---------- */
const qr = t => { try { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch { return '<p>Code could not load. Reload the page.</p>'; } };
const drawSims = () => {
  const own = S.esims.length > 0, ok = paid; paid = false;
  $('#simsV').innerHTML = (ok ? '<div class="done" role="status"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="30"/><path d="M19 31l8 8 15-17"/></svg><div><h3>Demo payment complete</h3>Your eSIM is ready to install.</div></div>' : '')
    + `<h1 tabindex="-1">My eSIMs</h1><p class="sub">${own ? 'Install a new eSIM on Wi-Fi before you fly.' : 'You have not bought one yet. This sample shows what you will see on a trip.'}</p>` + (own ? S.esims : [API.sampleEsim]).map(e => {
    const left = e.gb === null ? null : Math.max(0, +(e.gb - e.usedGb).toFixed(1)), act = e.status === 'active';
    return `<article class="sim"><div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="v" cx="50" cy="50" r="45" stroke-dasharray="283" stroke-dashoffset="${left === null ? 0 : 283 * (1 - left / e.gb)}"/></svg><div>${left === null ? '<b class="u">Unlimited</b>data' : `<b>${left} GB</b>left of ${e.gb} GB`}</div></div>
<div><h2>${esc(e.name)}${e.sample ? ' (sample)' : ''}</h2><p>${act ? `Active, ${n(e.daysLeft, 'day')} left` : `Ready to install. ${n(e.days, 'day')} start when you land.`}</p>${left === null ? '' : `<button class="btn" data-act="top" data-k="${esc(e.id)}">Top up 5 GB</button>`}
<details><summary>Install on iPhone</summary><ol><li>Open Settings, then Mobile Service (or Cellular).</li><li>Tap Add eSIM, then Use QR Code.</li><li>Scan the code and label the line Travel.</li></ol></details><details><summary>Install on Android</summary><ol><li>Open Settings, then Network and internet (Connections on Samsung).</li><li>Open SIMs (or SIM manager), then tap Add eSIM.</li><li>Scan the code and turn the new SIM on.</li></ol></details></div>
<div class="qr">${qr(e.activationCode)}<span>Demo code. It will not install an eSIM.</span></div></article>`;
  }).join('') + '<p style="margin-top:32px"><a class="btn alt" href="#home">Plan another trip</a></p>';
};

/* ---------- how it works ---------- */
let si = 0, sTimer, sSeen = false;
const step = (i, auto) => {
  si = i; clearTimeout(sTimer);
  $('#steps').classList.toggle('auto', auto && sSeen);
  $$('#steps button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  $$('#ph .scr').forEach((e, k) => e.classList.toggle('on', k === i));
  if (auto && sSeen && !calm) sTimer = setTimeout(() => step((i + 1) % 3, true), 4500);
};
new IntersectionObserver(e => { sSeen = e[0].isIntersecting; sSeen ? step(si, true) : clearTimeout(sTimer); }, { threshold: .25 }).observe($('#how'));

/* ---------- phone check ---------- */
const phones = [
  ['Choose a model', '', ''],
  ['iPhone XS, XR or newer', 'Yes, it supports eSIM', 'The exception is many iPhones sold in mainland China. Dial *#06# to be sure.'],
  ['iPhone X or older', 'No eSIM on this phone', 'You will need a physical travel SIM, or a newer phone.'],
  ['Samsung Galaxy S20 or newer', 'Most likely', 'Some regional versions left eSIM out. Dial *#06# and look for an EID.'],
  ['Samsung Galaxy A series', 'It depends on the model', 'Some recent models have it, many do not. Dial *#06# and look for an EID.'],
  ['Google Pixel 4 or newer', 'Most likely', 'A few regional versions differ. Dial *#06# and look for an EID.'],
  ['Another Android phone', 'It depends on the model', 'Dial *#06# and look for an EID. No EID means no eSIM.']
];
$('#model').innerHTML = phones.map((x, i) => `<option value="${i}">${x[0]}</option>`).join('');
const drawPhone = () => { const x = phones[$('#model').value]; $('#res').innerHTML = x[1] ? `<div><b>${x[1]}</b>${x[2]}</div>` : '<div><b>Pick your phone</b>The answer shows here. It also needs to be unlocked by your carrier.</div>'; };

/* ---------- routing and events ---------- */
const load = async () => { plans = await API.getPlans({ codes: S.stops.map(s => s[0]), days: days() }); };
const views = { home: () => { drawRoute(); drawNeed(); }, destinations: drawAll, plans: drawPlans, checkout: drawCheckout, 'my-esims': drawSims };
let shown = '';
const route = first => {
  const h = location.hash.slice(1), v = views[h] ? h : 'home', swap = v !== shown; shown = v;
  $('#nav').classList.remove('open'); $('.burger').setAttribute('aria-expanded', false);
  $$('.top nav a').forEach(a => a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const go = () => {
    $$('[data-view]').forEach(e => e.hidden = e.dataset.view !== v);
    views[v](); reveal();
    const t = v === 'home' && h && h !== 'home' && document.getElementById(h);
    if (t) t.scrollIntoView({ behavior: swap ? 'instant' : 'smooth' });
    else if (first !== true) { scrollTo({ top: 0, behavior: swap ? 'instant' : 'smooth' }); $(`[data-view="${v}"] h1`).focus({ preventScroll: true }); }
  };
  if (swap && first !== true && document.startViewTransition && !calm) document.startViewTransition(go); else go();
};
const changed = async () => { await load(); save(); drawRoute(); drawNeed(); };
const acts = {
  add() { $('#pq').value = ''; drawPick(); $('#picker').showModal(); },
  menu(d, b) { b.setAttribute('aria-expanded', $('#nav').classList.toggle('open')); },
  step(d) { step(+d.i, false); },
  preset(d) { S.use = { ...presets[d.k] }; drawNeed(); save(); $(`#seg [data-k="${d.k}"]`).focus(); },
  close() { $('#picker').close(); },
  async pick(d) { if (days() >= 90) return toast('Routes can be up to 90 days.'); S.stops.push([d.k, Math.min(3, 90 - days())]); fresh = d.k; $('#picker').close(); await changed(); },
  async del(d) { S.stops.splice(d.i, 1); await changed(); },
  async day(d) {
    const s = S.stops[d.i], v = s[1] + +d.d; if (v < 1) return; if (days() + +d.d > 90) return toast('Routes can be up to 90 days.');
    s[1] = v; await changed(); $(`[data-act=day][data-i="${d.i}"][data-d="${d.d}"]`)?.focus();
  },
  async go(d) { S.stops = [[d.k, 7]]; await load(); save(); location.hash = 'plans'; },
  reg(d) { S.region = d.k; drawAll(); },
  choose(d) { S.plan = plans.find(x => x.id === d.k); location.hash = 'checkout'; },
  qty(d) { S.qty = Math.min(9, Math.max(1, S.qty + +d.d)); drawPay(); },
  async top(d, b) {
    b.disabled = true; const { addedGb } = await API.topUp({ id: d.k, gb: 5 });
    (S.esims.find(e => e.id === d.k) || API.sampleEsim).gb += addedGb; save(); drawSims(); toast('5 GB added. Demo only, nothing was charged.');
  }
};
addEventListener('click', e => { const b = e.target.closest?.('[data-act]'); if (b) acts[b.dataset.act](b.dataset, b); });
addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'pay') pay(); });
addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.use) { S.use[t.dataset.use] = +t.value; drawNeed(); save(); }
  if (t.id === 'q') drawAll(); if (t.id === 'pq') drawPick(); if (t.id === 'model') drawPhone();
  if (t.id === 'email') { S.email = t.value.trim(); say('#e1', ''); }
  if (t.id === 'ok') say('#e2', '');
  if (t.name === 'm') { S.method = t.value; drawPay(); }
  if (t.id === 'cur') { S.cur = t.value; save(); drawPop(); route(true); }
});
addEventListener('hashchange', route);
const drawPop = () => { $('#pop').innerHTML = ['TR', 'AE', 'SA', 'TH', 'GB', 'JP'].map((k, i) => poster(by(k), i)).join(''); reveal(); };

const start = async (d) => {
  if (d?.stops) Object.assign(S, d);
  D = await API.getDestinations();
  S.stops = S.stops.filter(s => by(s[0])); if (!S.stops.length) S.stops = [['TR', 7]];
  if (!API.currencies[S.cur]) S.cur = 'USD';
  $('#cur').innerHTML = Object.keys(API.currencies).map(c => `<option${c === S.cur ? ' selected' : ''}>${c}</option>`).join('');
  $('#sliders').innerHTML = uses.map(u => `<label>${u[1]}<output id="o-${u[0]}"></output><input type="range" id="u-${u[0]}" data-use="${u[0]}" min="0" max="6" step=".5" value="${S.use[u[0]]}"></label>`).join('');
  $('#mq').innerHTML = qr('DEMO-NOT-A-REAL-ESIM'); step(0, false);
  await load(); drawPop(); drawPhone(); route(true);
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
