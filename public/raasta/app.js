{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (k, w, many) => k + ' ' + (k === 1 ? w : many || w + 's');

/* ---------- country helpers ---------- */
const POS = { AE: [54.4, 24.4], SA: [45, 24], QA: [51.3, 25.3], OM: [57, 21.5], JO: [36.2, 31], TR: [32.8, 39.5], GB: [-1.5, 52.5], FR: [2.4, 47], DE: [10.3, 51], IT: [12.5, 42.5], ES: [-3.7, 40.4], PT: [-8.4, 39.6], NL: [5.3, 52.2], CH: [8.2, 46.8], GR: [22.5, 39], AZ: [48.5, 40.3], UZ: [64, 41.5], PK: [70, 30.5], IN: [78.5, 22], LK: [80.7, 7.6], MV: [73.4, 3.5], TH: [101, 15], MY: [102, 4], SG: [103.8, 1.35], ID: [110.4, -7.2], VN: [107.5, 15.5], JP: [138.3, 36.3], KR: [127.8, 36.4], CN: [105, 34], US: [-98, 39], CA: [-105, 55], MX: [-102, 23.5], BR: [-51, -11], EG: [30, 26.8], MA: [-6.5, 32], ZA: [24.5, -29.5], KE: [37.8, .5], AU: [134, -25], NZ: [173, -41.5] };
const flag = c => `<img class="flag" src="/flags/${esc(c.code.toLowerCase())}.svg" alt="" width="28" height="28">`;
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
const S = { stops: [['TR', 5], ['AE', 3], ['TH', 5]], use: { social: 1, video: .5, calls: .5, laptop: 0 }, cur: 'USD', curPicked: false, esims: [], plan: null, qty: 1, email: '', method: 'card', region: 'All' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ stops: S.stops, use: S.use, cur: S.cur, curPicked: S.curPicked, esims: S.esims })); } catch {} };
let D = [], plans = [], busy = false;
const by = k => D.find(c => c.code === k);
const days = () => S.stops.reduce((s, x) => s + x[1], 0);
/* Prices are in USD; shown in the visitor's currency. Large-unit currencies (PKR, INR, JPY...) drop decimals. */
const fmts = {};
const money = (u, c = S.cur) => {
  const k = API.rates[c] || 1, d = k >= 20 ? 0 : 2;
  const f = fmts[c] ||= new Intl.NumberFormat('en-US', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d });
  return f.format(u * k);
};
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
  fresh = ''; drawManage();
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
  drawPhPlans(); drawWhy();
};
const poster = (c, i) => `<a class="place rv" style="--i:${i % 3}" href="${countryHref(c)}"><svg viewBox="0 0 200 150" aria-hidden="true"><path d="${GEO.shapes[c.code] || ''}"/></svg><div class="cap">${flag(c)}<b>${esc(c.name)}</b><span>from ${money(c.fromUSD)}</span></div></a>`;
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

/* ---------- home: after you buy (phone showing My eSIMs, driven by four cards) ---------- */
let ms = 0, mTimer, mSeen = false, mHeld = false;
const drawManage = () => {
  const c = by(S.stops[0][0]), more = S.stops.length - 1;
  if (!c) return;
  $('#mHead').innerHTML = `${flag(c)}<div><b>${esc(c.name)}${more ? ' +' + more : ''}</b><small>${more ? n(S.stops.length, 'country', 'countries') : 'Data eSIM'}</small></div><em class="live">Active</em>`;
  $('#mDays').textContent = n(Math.max(1, days() - 4), 'day') + ' left';
};
const mstep = (i, byUser) => {
  ms = i; $('#mphone').dataset.s = i;
  $$('#msteps button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const tot = i === 2 ? 15 : 10;
  $('#mTot').textContent = tot; $('#mLeft').textContent = (tot - 4.2).toFixed(1) + ' GB left'; $('#mFill').style.setProperty('--f', 4.2 / tot * 100 + '%');
  clearTimeout(mTimer); if (byUser) mHeld = true;
  if (mSeen && !mHeld && !calm) mTimer = setTimeout(() => mstep((ms + 1) % 4), 3600);
};
new IntersectionObserver(e => { mSeen = e[0].isIntersecting; mSeen ? mstep(ms) : clearTimeout(mTimer); }, { threshold: .3 }).observe($('#manage'));

/* ---------- plans ---------- */
const legs = () => `<ul class="legs">${S.stops.map(([k, d]) => `<li>${flag(by(k))}${esc(by(k).name)}<span>${n(d, 'day')}</span></li>`).join('')}</ul>`;
const drawPlans = () => {
  const b = best(), g = need(), d = days();
  const row = (x, i) => {
    const f = x.gb === null ? 1 : Math.min(1, x.gb / g), is = x === b;
    const txt = f < 1 ? `Lasts about ${n(Math.max(1, Math.floor(d * f)), 'day')} of your ${d}` : `Covers all ${n(d, 'day')} of your trip`;
    const why = x.gb === null ? 'Our pick: at your usage, unlimited costs less than a big data pack' : `Our pick: the cheapest plan that covers your ${g} GB`;
    return `<div class="plan${is ? ' best' : ''}" style="--i:${i}">${is ? `<div class="pnote">${why}</div>` : ''}<div class="size">${size(x)}</div><div class="mid"><div class="last"><i style="width:${f * 100}%"></i></div>${txt}. Valid ${n(x.days, 'day')}. ${esc(x.hotspot)}.</div><div class="price">${money(x.priceUSD)}<small>${money(x.priceUSD / d)} a day</small></div><button class="btn${is ? '' : ' alt'}" data-act="choose" data-k="${esc(x.id)}">Choose plan</button></div>`;
  };
  const cov = b.scope === 'country' ? 'Works in ' + b.coverage + ' only' : b.scope === 'region' ? `One regional plan covers ${list(S.stops.map(s => by(s[0]).name))}` : 'Your stops are in different regions, so these are global plans';
  $('#plansV').innerHTML = `<h1 tabindex="-1">${esc(b.coverage)} plans for ${n(d, 'day')}</h1><p class="sub">${esc(cov)}.</p><div class="two"><aside class="side">${legs()}<dl><div><dt>Trip length</dt><dd>${n(d, 'day')}</dd></div><div><dt>Data you need</dt><dd>about ${g} GB</dd></div></dl><a class="link" style="margin-right:22px" href="/">Edit route</a><a class="link" href="/#data">Edit data use</a></aside><div>${[b, ...plans.filter(x => x !== b)].map(row).join('')}<p class="note" style="margin-top:14px">Sample prices. "Lasts" is an estimate from your daily use.</p></div></div>`;
};

/* ---------- country page: /esim/<country> ---------- */
const slugOf = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const countryHref = c => '/esim/' + slugOf(c.name);
const countryNow = () => D.find(c => slugOf(c.name) === (location.pathname.split('/')[2] || ''));
const CDAYS = [7, 15, 30, 60, 90], CGB = [3, 5, 10, 20, 50, null];
const cp = { days: 7, gb: 10 };
let cplans = [], cdrawn = '';
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const drawCountry = () => {
  const c = countryNow();
  if (!c) {
    $('#countryV').innerHTML = '<h1 tabindex="-1">We do not have an eSIM for that place yet</h1><p class="sub" style="margin-bottom:24px">Check the spelling, or pick a country from the full list.</p><a class="btn" href="/destinations">See all destinations</a>';
    return;
  }
  const near = D.filter(x => x.region === c.region && x !== c);
  $('#countryV').innerHTML = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/" aria-label="Home">${svg('<path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z"/>')}</a><i aria-hidden="true">›</i><a href="/destinations">Destinations</a><i aria-hidden="true">›</i><span aria-current="page">${esc(c.name)}</span><button class="btn alt chg" data-act="find">Change destination</button></nav>
<div class="cpage">
<div class="cvis" aria-hidden="true"><svg viewBox="0 0 200 150"><path d="${GEO.shapes[c.code] || ''}"/></svg><div class="pin">${flag(c)}${esc(c.name)}</div><span class="reg">${esc(c.region)}</span><svg class="wave" viewBox="0 0 440 80" preserveAspectRatio="none"><path d="M0 80V34C90 74 200 76 290 40S400 6 440 22V80Z"/></svg></div>
<div class="cbox">
  <div class="chead"><div><h1 tabindex="-1">eSIM for ${esc(c.name)}</h1><p class="sub">Mobile data for your trip, priced in ${esc(S.cur)}. Pick the days and the data you need.</p></div><div class="cfrom"><small>from</small><b>${money(c.fromUSD)}</b></div></div>
  <div class="ctabs" role="tablist" aria-label="About this eSIM"><button role="tab" id="ctD" aria-controls="cpD" aria-selected="true" data-act="ctab" data-k="D">eSIM details</button><button role="tab" id="ctC" aria-controls="cpC" aria-selected="false" tabindex="-1" data-act="ctab" data-k="C">Coverage</button></div>
  <div role="tabpanel" id="cpD" aria-labelledby="ctD"><ul class="feats">
    <li>${svg('<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10 6.5h4"/>')}<div><b>Data only, your number stays</b><span>Your own SIM keeps calls, texts and WhatsApp. This eSIM adds the data.</span></div></li>
    <li>${svg('<path d="M5 12.5a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0"/><circle cx="12" cy="18.6" r="1.2"/>')}<div><b id="cHot">Hotspot included</b><span>Share the connection with a laptop or a travel partner.</span></div></li>
    <li>${svg('<path d="M3 17h18M6 17l9-9 3 1-7 8"/><path d="M7 13 5 11"/>')}<div><b>Days start when you land</b><span>Install it at home. The plan's clock starts on the first connection in ${esc(c.name)}.</span></div></li>
    <li>${svg('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20.5 17.5v3h-3"/>')}<div><b>Install with a QR code</b><span>The code arrives by email and in My eSIMs. <a class="link" href="/esim-installation">How to install</a></span></div></li>
    <li>${svg('<path d="M12 4v16M4 12h16"/>')}<div><b>Top up the same eSIM</b><span>Running low? Add data from My eSIMs. No new code, no new install.</span></div></li>
  </ul></div>
  <div role="tabpanel" id="cpC" aria-labelledby="ctC" hidden><div class="ccov">
    <p>This eSIM works in <b>${esc(c.name)}</b>.</p>
    ${near.length ? `<p>Visiting more of ${esc(c.region)} on the same trip? Add those stops to one route and a single ${esc(c.region)} plan covers them all.</p><div class="near">${near.slice(0, 8).map(x => `<a href="${countryHref(x)}">${flag(x)}${esc(x.name)}</a>`).join('')}</div>` : ''}
    <p style="margin-top:18px"><a class="link" href="/">Build a multi-country route</a></p>
  </div></div>
  <div class="cpick">
    <p class="lbl" id="cdl">How many days?</p><div class="chips" id="cDays" role="group" aria-labelledby="cdl">${CDAYS.map(d => `<button data-act="cday" data-k="${d}" aria-pressed="${d === cp.days}">${d} days</button>`).join('')}</div>
    <p class="lbl" id="cgl">How much data?</p><div class="chips" id="cGb" role="group" aria-labelledby="cgl">${CGB.map(g => `<button data-act="cgb" data-k="${g ?? 'u'}" aria-pressed="${g === cp.gb}">${g === null ? 'Unlimited' : g + ' GB'}</button>`).join('')}</div>
  </div>
  <div class="cbuy"><div><b id="cPrice" aria-live="polite">…</b><small id="cMeta"></small></div><button class="btn" data-act="cbuy" data-k="${esc(c.code)}">Get eSIM</button></div>
  <p class="note">Sample prices. Not sure how much data you need? <a class="link" href="/#data">Estimate it</a></p>
</div></div>
<section class="cplans" aria-labelledby="cph"><div class="cph"><h2 id="cph">All plans for ${esc(c.name)}</h2><div class="ptabs" id="ptabs" role="group" aria-label="Show plans"></div></div><p class="note" id="pnote"></p><div class="pgrid" id="pgrid"></div></section>`;
  cdrawn = c.code; cPrices(c); cAll(c);
};
const cPrices = async c => {
  cplans = await API.getPlans({ codes: [c.code], days: cp.days });
  if (cdrawn !== c.code) return;
  $$('#cDays button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === cp.days));
  $$('#cGb button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.k === 'u' ? null : +b.dataset.k) === cp.gb));
  const x = cplans.find(p => p.gb === cp.gb);
  if (!x) return;
  $('#cPrice').textContent = money(x.priceUSD);
  $('#cMeta').textContent = `${size(x)} for ${n(x.days, 'day')} · ${money(x.priceUSD / x.days)} a day`;
  $('#cHot').textContent = x.hotspot;
};

/* All plans for the country, eSIMsale-style: picks for the visitor's usage, the country's own plans, and regional plans. */
let ptab = 'pick', pall = {}, pbyId = {};
const daily = () => .15 + uses.reduce((s, u) => s + S.use[u[0]] * u[2], 0);
const cAll = async c => {
  const region = D.filter(x => x.region === c.region), local = [], reg = [];
  for (const d of CDAYS) {
    local.push(...await API.getPlans({ codes: [c.code], days: d }));
    if (region.length > 1) reg.push(...(await API.getPlans({ codes: region.map(x => x.code), days: d })).filter(p => p.gb !== null));
  }
  if (cdrawn !== c.code) return;
  const pick = [7, 15, 30].map(d => local.filter(p => p.days === d && (p.gb === null || p.gb >= Math.ceil(d * daily()))).sort((a, b) => a.priceUSD - b.priceUSD)[0]).filter(Boolean);
  pall = { pick, local, reg }; pbyId = {}; [...local, ...reg].forEach(p => pbyId[p.id] = p);
  pall.regionName = c.region; pall.regionN = region.length; pall.name = c.name;
  if (!pall[ptab]?.length) ptab = 'pick';
  drawAllPlans();
};
const drawAllPlans = () => {
  const t = [['pick', 'Our picks', pall.pick], ['local', pall.name, pall.local], ['reg', pall.regionName + ' region', pall.reg]].filter(x => x[2].length);
  $('#ptabs').innerHTML = t.map(([k, label, a]) => `<button data-act="ptab" data-k="${k}" aria-pressed="${k === ptab}">${esc(label)}<span> · ${a.length}</span></button>`).join('');
  $('#pnote').innerHTML = ptab === 'pick' ? `Picked for about ${daily().toFixed(1)} GB a day, from your data estimate. <a class="link" href="/#data">Change it</a>` : ptab === 'reg' ? `One plan for all ${pall.regionN} countries in ${esc(pall.regionName)}. Handy if ${esc(pall.name)} is one stop of several.` : '';
  const where = p => p.scope === 'region' ? `${esc(p.coverage)}, ${pall.regionN} countries` : esc(p.coverage);
  $('#pgrid').innerHTML = pall[ptab].map((p, i) => `<article class="pcard${ptab === 'pick' ? ' hi' : ''}" style="--i:${i % 3}"><h3><b>${size(p)}</b> for ${n(p.days, 'day')}</h3><p class="where">${svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>')}${where(p)}</p><p class="d">${esc(p.hotspot)}. ${money(p.priceUSD / p.days)} a day.</p><div class="pfoot"><b>${money(p.priceUSD)}</b><button class="btn" data-act="pbuy" data-id="${esc(p.id)}" aria-label="Buy ${size(p)} for ${n(p.days, 'day')}, ${money(p.priceUSD)}">Buy</button></div></article>`).join('');
};

/* ---------- checkout ---------- */
const drawCheckout = () => {
  const x = S.plan;
  if (!x) { $('#checkoutV').innerHTML = '<h1 tabindex="-1">Choose a plan first</h1><p style="margin-bottom:20px">Your checkout is empty. Plans for your current route are ready to compare.</p><a class="btn" href="/plans">See plans for this trip</a>'; return; }
  $('#checkoutV').innerHTML = `<h1 tabindex="-1">Checkout</h1><p class="sub">This is a demo. Nothing is charged and no email is sent.</p><div class="two"><form class="form" id="pay" novalidate>
<fieldset><legend>Travellers</legend><div class="qty"><button type="button" data-act="qty" data-d="-1" aria-label="One traveller less">−</button><b id="qn">${S.qty}</b><button type="button" data-act="qty" data-d="1" aria-label="One traveller more">+</button></div><p class="note">Each phone needs its own eSIM.</p></fieldset>
<fieldset><legend>Where to send it</legend><label class="t">Email<input class="field" id="email" type="email" autocomplete="email" value="${esc(S.email)}" aria-describedby="e1"></label><p class="err" id="e1" role="alert" hidden></p></fieldset>
<fieldset><legend>How to pay</legend>${API.paymentMethods.map(m => `<label class="opt"><input type="radio" name="m" value="${esc(m.id)}"${m.id === S.method ? ' checked' : ''}>${esc(m.name)}</label>`).join('')}<div id="slot"></div></fieldset>
<div><label class="tick"><input type="checkbox" id="ok"><span>My phone supports eSIM and is not locked to a carrier. <a href="/esim-installation#phone">Check my phone</a></span></label><p class="err" id="e2" role="alert" hidden></p></div>
<div><button class="btn pay" id="payb"></button><p class="err" id="e3" role="alert" hidden></p></div></form>
<aside class="side"><h3 style="margin-bottom:16px">${esc(x.coverage)} eSIM, ${size(x)}</h3>${legs()}<dl><div><dt>Valid for</dt><dd>${n(x.days, 'day')}</dd></div><div><dt>Starts</dt><dd>When you land</dd></div><div><dt>Price each</dt><dd>${money(x.priceUSD)}</dd></div><div class="tot"><dt>Total</dt><dd id="tot"></dd></div></dl></aside></div>`;
  drawPay();
};
const drawPay = () => {
  const t = money(S.plan.priceUSD * S.qty);
  drawCart(); $('#qn').textContent = S.qty; $('#tot').textContent = t; $('#payb').textContent = `Pay ${t} (demo)`;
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
    nav('/my-esims');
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
  }).join('') + '<p style="margin-top:32px"><a class="btn alt" href="/">Plan another trip</a></p>';
};

/* ---------- how it works ---------- */
let si = 0, sTimer, sSeen = false;
const step = (i, auto) => {
  si = i; clearTimeout(sTimer);
  $('#steps').classList.toggle('auto', auto && sSeen);
  $$('#steps button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  $$('#ph .scr').forEach((e, k) => e.classList.toggle('on', k === i));
  const bub = $('#bub'); bub.textContent = [`EID found: this phone takes eSIM`, `Paid in ${S.cur}, your currency`, 'eSIM added on home Wi-Fi', 'Landed. Day 1 starts now'][i];
  bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
  if (auto && sSeen && !calm) sTimer = setTimeout(() => step((i + 1) % $$('#steps button').length, true), 4500);
};
new IntersectionObserver(e => { sSeen = e[0].isIntersecting; sSeen ? step(si, true) : clearTimeout(sTimer); }, { threshold: .25 }).observe($('#how'));

const drawPhPlans = () => {
  const b = best(); if (!b) return;
  const r = [...plans].sort((x, y) => x.priceUSD - y.priceUSD), i = r.indexOf(b), from = Math.max(0, Math.min(i - 1, r.length - 3));
  $('#phPlans').innerHTML = r.slice(from, from + 3).map(x => `<div class="pr${x === b ? ' on' : ''}"><span>${size(x)}<small>${n(x.days, 'day')}</small></span><b>${money(x.priceUSD)}</b></div>`).join('');
  $('#phPay').textContent = 'Pay ' + money(b.priceUSD);
};

/* ---------- why Raasta: filled from the visitor's own trip ---------- */
const drawWhy = () => {
  $('#wRoute').innerHTML = S.stops.slice(0, 4).map(([k]) => flag(by(k))).join('<i class="link2"></i>');
  const b = best(), g = need();
  if (b) {
    const others = ['USD', 'EUR', 'GBP', 'AED', 'PKR', 'INR', 'JPY'].filter(c => c !== S.cur && API.rates[c]).slice(0, 5);
    $('#wCurs').innerHTML = [S.cur, ...others].map((c, i) => `<span class="${i ? '' : 'me'}" style="--i:${i}"><small>${c}${i ? '' : ', yours'}</small>${money(b.priceUSD, c)}</span>`).join('');
  }
  $('#wNeed').innerHTML = `${g}<span>GB</span>`;
  $('#wNeedT').textContent = `About what you need for ${n(days(), 'day')}, at your usage`;
  $('#wBar').style.setProperty('--w', Math.min(92, 20 + g * 2.2) + '%');
};

/* ---------- reviews ---------- */
const reviewCard = (r, dup) => {
  const route = r.route.map(by).filter(Boolean), home = by(r.from);
  return `<figure class="rev"${dup ? ' aria-hidden="true"' : ''}><div class="stub">${route.map(flag).join('<i class="dash"></i>')}<span>${n(r.days, 'day')} · ${r.gb === null ? 'Unlimited' : r.gb + ' GB'}</span></div>
<blockquote><span class="stars" role="img" aria-label="${r.rating} out of 5">${'★'.repeat(r.rating)}<i>${'★'.repeat(5 - r.rating)}</i></span><p>${esc(r.text)}</p></blockquote>
<figcaption><b class="av" style="--av:var(--${['sky', 'peach', 'mint', 'pale'][r.name.charCodeAt(0) % 4]})">${esc(r.name[0])}</b><span><b>${esc(r.name)}</b>${home ? flag(home) + 'from ' + esc(home.name) : ''}</span></figcaption></figure>`;
};
const drawReviews = async () => {
  const rs = await API.getReviews();
  if (!rs.length) return $('#reviews').hidden = true;
  const half = Math.ceil(rs.length / 2);
  $('#lanes').innerHTML = [rs.slice(0, half), rs.slice(half)].filter(l => l.length).map((l, i) =>
    `<div class="lane${i ? ' r2' : ''}"><div class="track">${l.map(r => reviewCard(r)).join('')}${l.map(r => reviewCard(r, true)).join('')}</div></div>`).join('');
  $('#revNote').textContent = rs.some(r => r.sample) ? 'Sample reviews, shown for layout. Replace them with real customer reviews before launch.' : '';
};

/* ---------- business ---------- */
const biz = () => {
  const f = $('#biz'), email = f.elements.email.value.trim();
  const ok = say('#b1', /^\S+@\S+\.\S{2,}$/.test(email) ? '' : 'Enter a work email, like name@company.com.');
  if (!ok) return f.elements.email.focus();
  f.reset(); toast('Thanks. This is a demo, so nothing was sent.');
};

const contact = () => {
  const f = $('#contactF'), email = f.elements.email.value.trim(), msg = f.elements.msg.value.trim();
  const okE = say('#c1', /^\S+@\S+\.\S{2,}$/.test(email) ? '' : 'Enter your email, like name@example.com.');
  const okM = say('#c2', msg.length >= 5 ? '' : 'Tell us a little about what happened.');
  if (!okE) return f.elements.email.focus();
  if (!okM) return f.elements.msg.focus();
  f.reset(); toast('Thanks. This is a demo, so nothing was sent.');
};
/* FAQ and phone-list search: hide what does not match, and say so when nothing does. */
const sift = (q, groups, items, none) => {
  q = q.trim().toLowerCase(); let all = 0;
  $$(groups).forEach(g => {
    let k = 0;
    g.querySelectorAll(items).forEach(x => { const hit = !q || x.textContent.toLowerCase().includes(q); x.hidden = !hit; if (hit) k++; if (q && hit && x.tagName === 'DETAILS') x.open = true; });
    g.hidden = !k; all += k;
  });
  $(none).hidden = !!all;
};
const filterFaq = () => { sift($('#fqq').value, '#help .fqg', 'details', '#fqnone'); $('.fqcats').hidden = !!$('#fqq').value.trim(); };
const filterDevices = () => sift($('#dvq').value, '#dvgrid .dvc', 'li', '#dvnone');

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
const views = { home: () => { drawRoute(); drawNeed(); }, destinations: drawAll, plans: drawPlans, checkout: drawCheckout, 'my-esims': drawSims, country: drawCountry, installation: () => {}, faqs: () => {}, devices: () => {}, about: () => {}, contact: () => {}, notfound: () => {}, business: () => {}, legal: () => {} };
/* Pages: each view has its own URL. The server renders every one of them (app/<path>/page.tsx),
   and links between them switch views here without a reload. */
const PAGES = { '': 'home', destinations: 'destinations', plans: 'plans', checkout: 'checkout', 'my-esims': 'my-esims', 'esim-installation': 'installation', faqs: 'faqs', business: 'business', 'compatible-devices': 'devices', about: 'about', contact: 'contact' };
const TITLES = { destinations: 'Destinations', plans: 'Plans', checkout: 'Checkout', 'my-esims': 'My eSIMs', installation: 'eSIM installation', faqs: 'FAQs', business: 'For Business', devices: 'Phones that work with eSIM', about: 'About us', contact: 'Contact us', notfound: 'Page not found', legal: 'Policies', terms: 'Terms and conditions', privacy: 'Privacy policy', refunds: 'Refund policy', cookies: 'Cookie policy' };
const viewOf = path => { const p = path.replace(/^\/+|\/+$/g, ''); return p in PAGES ? PAGES[p] : LEGAL.includes(p) ? 'legal' : /^esim\/[a-z0-9-]+$/.test(p) ? 'country' : null; };
const OLD = { destinations: '/destinations', plans: '/plans', checkout: '/checkout', 'my-esims': '/my-esims', business: '/business', how: '/esim-installation', phone: '/esim-installation#phone', help: '/faqs', terms: '/terms', privacy: '/privacy', refunds: '/refunds', cookies: '/cookies' };
const nav = url => { if (url !== location.pathname + location.hash) history.pushState(null, '', url); route(); };
const LEGAL = ['terms', 'privacy', 'refunds', 'cookies']; // sections of the legal view, linked from the footer
/* Header popovers (destinations menu, language and currency): one open at a time. */
const closeDd = keep => $$('.dd, .lc').forEach(p => { if (p !== keep && p.classList.contains('open')) { p.classList.remove('open'); p.querySelector('[aria-expanded]').setAttribute('aria-expanded', false); } });
const closeSup = () => { $('#sup').classList.remove('open'); $('.supb').setAttribute('aria-expanded', false); };
const togglePop =(sel, b) => { const p = $(sel); closeDd(p); b.setAttribute('aria-expanded', p.classList.toggle('open')); };

/* ---------- header: currency, search, cart ---------- */
let curs = [];
const curName = c => { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(c); } catch { return c; } };
const curSym = c => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find(p => p.type === 'currency').value; } catch { return c; } };
const drawCur = () => {
  const s = curSym(S.cur);
  $('#curL').textContent = S.cur + (s !== S.cur ? ` (${s})` : '');
  $('#curList').innerHTML = curs.map(c => `<label class="cr"><input type="radio" name="cur" value="${c}"${c === S.cur ? ' checked' : ''}><b>${c}</b><span>${esc(curName(c))}</span><small>${esc(curSym(c))}</small></label>`).join('');
};
const drawFind = () => {
  const q = $('#fq').value.trim().toLowerCase();
  $('#flist').innerHTML = D.filter(c => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q) || c.code.toLowerCase() === q)
    .map(c => `<button data-act="go" data-k="${esc(c.code)}">${flag(c)}${esc(c.name)}<span>${esc(c.region)} · from ${money(c.fromUSD)}</span></button>`).join('')
    || '<p>No country matches. Check the spelling, or try a region like Europe.</p>';
};
const drawCart = () => {
  const k = S.plan ? S.qty : 0, b = $('#cartN');
  b.hidden = !k; b.textContent = k;
  const b2 = $('#cartN2'); b2.hidden = !k; b2.textContent = k;
  $('#cart').setAttribute('aria-label', k ? `Cart, ${n(k, 'eSIM')}` : 'Cart, empty');
};
let shown = '';
const route = first => {
  // Old links like /#plans still work: they move to the page's own URL.
  const old = OLD[location.hash.slice(1)];
  if (location.pathname === '/' && old) history.replaceState(null, '', old);
  const path = location.pathname.replace(/^\/+|\/+$/g, ''), v = viewOf(location.pathname) || 'notfound', swap = v !== shown; shown = v;
  const h = LEGAL.includes(path) ? path : location.hash.slice(1);
  const ti0 = v === 'country' ? (countryNow() ? 'eSIM for ' + countryNow().name : 'Destination not found') : TITLES[v === 'legal' ? path : v]; document.title = ti0 ? `${ti0} | Raasta` : 'Raasta travel eSIM store';
  $('#nav').classList.remove('open'); $('.burger').setAttribute('aria-expanded', false); closeDd(); drawCart();
  $$('.top nav a, .mine').forEach(a => a.pathname === location.pathname && !a.hash && a.getAttribute('href') !== '/' ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  // mobile bottom bar: checkout belongs to Plans, FAQs to Help; installation and For Business have no tab
  const tk = ['faqs', 'contact', 'devices'].includes(v) ? 'help' : v === 'checkout' ? 'plans' : v === 'country' ? 'destinations' : v, tabs = $$('#tab a'), ti = tabs.findIndex(a => a.dataset.t === tk);
  tabs.forEach((a, k) => k === ti ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#tab').style.setProperty('--x', Math.max(0, ti)); $('#tab').classList.toggle('none', ti < 0); $('#tab').classList.remove('hide');
  const go = () => {
    $$('[data-view]').forEach(e => e.hidden = e.dataset.view !== v);
    views[v](); reveal();
    const t = h && $(`[data-view="${v}"]`).querySelector('#' + CSS.escape(h));
    if (t) t.scrollIntoView({ behavior: swap ? 'instant' : 'smooth' });
    else if (first !== true) { scrollTo({ top: 0, behavior: swap ? 'instant' : 'smooth' }); $(`[data-view="${v}"] h1`).focus({ preventScroll: true }); }
  };
  if (swap && first !== true && document.startViewTransition && !calm) document.startViewTransition(go); else go();
};
const changed = async () => { await load(); save(); drawRoute(); drawNeed(); };
const acts = {
  add() { $('#pq').value = ''; drawPick(); $('#picker').showModal(); $('#pq').focus(); },
  dd(d, b) { togglePop('.dd', b); },
  lc(d, b) { togglePop('.lc', b); },
  find() { closeDd(); $('#nav').classList.remove('open'); $('#fq').value = ''; drawFind(); $('#finder').showModal(); $('#fq').focus(); },
  closeF() { $('#finder').close(); },
  sup(d, b) { b.setAttribute('aria-expanded', $('#sup').classList.toggle('open')); },
  supGo(d, b) { closeSup(); nav(b.getAttribute('href')); },
  faq(d) { closeSup(); $('#fqq').value = ''; filterFaq(); $$('#help details').forEach(x => x.open = x.id === d.k); nav('/faqs#' + d.k); },
  gtab(d) { ['ios', 'samsung', 'pixel'].forEach(k => { const on = k === d.k, t = $('#gt-' + k); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#gp-' + k).hidden = !on; }); },
  toTop() { scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }); $('.logo').focus({ preventScroll: true }); },
  region(d) { S.region = d.k; $('#q').value = ''; closeDd(); if (shown === 'destinations') { drawAll(); scrollTo({ top: 0 }); } else nav('/destinations'); },
  menu(d, b) { b.setAttribute('aria-expanded', $('#nav').classList.toggle('open')); },
  step(d) { step(+d.i, false); },
  mstep(d) { mstep(+d.i, true); },
  preset(d) { S.use = { ...presets[d.k] }; drawNeed(); save(); $(`#seg [data-k="${d.k}"]`).focus(); },
  close() { $('#picker').close(); },
  async pick(d) { if (days() >= 90) return toast('Routes can be up to 90 days.'); S.stops.push([d.k, Math.min(3, 90 - days())]); fresh = d.k; $('#picker').close(); await changed(); },
  async del(d) { S.stops.splice(d.i, 1); await changed(); },
  async day(d) {
    const s = S.stops[d.i], v = s[1] + +d.d; if (v < 1) return; if (days() + +d.d > 90) return toast('Routes can be up to 90 days.');
    s[1] = v; await changed(); $(`[data-act=day][data-i="${d.i}"][data-d="${d.d}"]`)?.focus();
  },
  go(d) { closeDd(); if ($('#finder').open) $('#finder').close(); nav(countryHref(by(d.k))); },
  ctab(d) { ['D', 'C'].forEach(k => { const on = k === d.k, t = $('#ct' + k); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#cp' + k).hidden = !on; }); },
  ptab(d) { ptab = d.k; drawAllPlans(); },
  async pbuy(d) { const x = pbyId[d.id], c = countryNow(); if (!x || !c) return; S.stops = [[c.code, x.days]]; await load(); S.plan = x; S.qty = 1; save(); nav('/checkout'); },
  cday(d) { cp.days = +d.k; cPrices(countryNow()); },
  cgb(d) { cp.gb = d.k === 'u' ? null : +d.k; cPrices(countryNow()); },
  async cbuy(d) { const x = cplans.find(p => p.gb === cp.gb); if (!x) return; S.stops = [[d.k, cp.days]]; await load(); S.plan = plans.find(p => p.id === x.id) || x; S.qty = 1; save(); nav('/checkout'); },
  reg(d) { S.region = d.k; drawAll(); },
  choose(d) { S.plan = plans.find(x => x.id === d.k); nav('/checkout'); },
  qty(d) { S.qty = Math.min(9, Math.max(1, S.qty + +d.d)); drawPay(); },
  async top(d, b) {
    b.disabled = true; const { addedGb } = await API.topUp({ id: d.k, gb: 5 });
    (S.esims.find(e => e.id === d.k) || API.sampleEsim).gb += addedGb; save(); drawSims(); toast('5 GB added. Demo only, nothing was charged.');
  }
};
addEventListener('click', e => { const b = e.target.closest?.('[data-act]'); if (b) { if (b.tagName === 'A') e.preventDefault(); acts[b.dataset.act](b.dataset, b); } });
addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'pay') pay(); if (e.target.id === 'biz') biz(); if (e.target.id === 'contactF') contact(); });
addEventListener('click', e => { closeDd(e.target.closest?.('.dd, .lc')); if (!e.target.closest?.('.sup')) closeSup(); });
addEventListener('keydown', e => {
  const open = $('.dd.open, .lc.open');
  if (e.key === 'Escape' && open) { closeDd(); open.querySelector('[aria-expanded]').focus(); }
  if (e.key === 'Escape' && $('.sup.open')) { closeSup(); $('.supb').focus(); }
  if (e.key === 'Enter' && e.target.id === 'fq') { e.preventDefault(); $('#flist button')?.click(); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.matches('.gtabs [role=tab]')) { const ks = ['ios', 'samsung', 'pixel'], i = ks.indexOf(e.target.dataset.k), o = ks[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; acts.gtab({ k: o }); $('#gt-' + o).focus(); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.matches('.ctabs [role=tab]')) { const o = e.target.dataset.k === 'D' ? 'C' : 'D'; acts.ctab({ k: o }); $('#ct' + o).focus(); }
  if (e.key === '/' && !e.target.closest('input, textarea, select, dialog')) { e.preventDefault(); acts.find(); }
});
addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.use) { S.use[t.dataset.use] = +t.value; drawNeed(); save(); }
  if (t.id === 'q') drawAll(); if (t.id === 'pq') drawPick(); if (t.id === 'model') drawPhone();
  if (t.id === 'email') { S.email = t.value.trim(); say('#e1', ''); }
  if (t.id === 'ok') say('#e2', '');
  if (t.name === 'm') { S.method = t.value; drawPay(); }
  if (t.id === 'fq') drawFind();
  if (t.id === 'fqq') filterFaq();
  if (t.id === 'dvq') filterDevices();
  if (t.name === 'cur') { S.cur = t.value; S.curPicked = true; save(); drawCur(); drawPop(); route(true); closeDd(); $('.lcb').focus(); }
});
// Links to the store's own pages switch views in place; the browser's back and forward buttons follow.
addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin || !viewOf(a.pathname)) return;
  e.preventDefault(); nav(a.pathname + a.hash);
});
addEventListener('popstate', route);
addEventListener('hashchange', route);

/* Header turns into a floating glass bar once the page scrolls; --p drives its reading-progress line. */
/* The mobile bottom bar hides while the visitor scrolls down and comes back on the way up.
   Only scrolling the visitor does counts: jumps to a section after a tap never hide it. */
let sRaf = 0, lastY = scrollY, byHand = false, handT;
const handScroll = () => { byHand = true; clearTimeout(handT); handT = setTimeout(() => byHand = false, 900); };
addEventListener('wheel', handScroll, { passive: true });
addEventListener('touchmove', handScroll, { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key) && !e.target.closest('input, textarea, select')) handScroll(); });
const onScroll = () => {
  sRaf = 0;
  const max = document.documentElement.scrollHeight - innerHeight, t = $('.top'), y = scrollY;
  t.classList.toggle('stuck', y > 8);
  if (!byHand) lastY = y;
  else if (Math.abs(y - lastY) > 6) { $('#tab').classList.toggle('hide', y > lastY && y > 160 && y < max - 40); lastY = y; handScroll(); }
  t.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
};
addEventListener('scroll', () => { sRaf ||= requestAnimationFrame(onScroll); }, { passive: true });
addEventListener('resize', () => { sRaf ||= requestAnimationFrame(onScroll); });
onScroll();
const drawPop = () => { $('#pop').innerHTML = ['TR', 'AE', 'SA', 'TH', 'GB', 'JP'].map((k, i) => poster(by(k), i)).join(''); reveal(); };

const start = async (d) => {
  if (d?.stops) Object.assign(S, d);
  D = await API.getDestinations();
  S.stops = S.stops.filter(s => by(s[0])); if (!S.stops.length) S.stops = [['TR', 7]];
  setLocale(API.quickLocale());
  const { whatsapp: wa, email: em } = API.support || {}, digits = (wa || '').replace(/\D/g, '');
  $('#supC').innerHTML = (digits ? `<a class="btn" href="https://wa.me/${digits}" target="_blank" rel="noopener">WhatsApp us</a>` : '') + (em ? `<a class="btn alt" href="mailto:${esc(em)}">Email us</a>` : '');
  $('#supC').hidden = !digits && !em;
  $('#ctC').innerHTML = $('#supC').innerHTML; $('#ctC').hidden = $('#supC').hidden;
  $('#fDest').innerHTML =['PK', 'TR', 'AE', 'SA', 'GB', 'TH'].map(k => `<a href="${countryHref(by(k))}">${flag(by(k))}eSIM ${esc(by(k).name)}</a>`).join('');
  $('#ddm .pop').innerHTML = ['TR', 'AE', 'SA', 'TH', 'GB', 'JP'].map(k => `<button data-act="go" data-k="${k}">${flag(by(k))}${esc(by(k).name)}</button>`).join('');
  $('#ddm .regs').innerHTML = ['All', ...new Set(D.map(c => c.region))].map(r => `<button data-act="region" data-k="${esc(r)}">${r === 'All' ? 'All destinations' : esc(r)}<span>${r === 'All' ? D.length : D.filter(c => c.region === r).length}</span></button>`).join('');
  drawReviews();
  $('#sliders').innerHTML = uses.map(u => `<label>${u[1]}<output id="o-${u[0]}"></output><input type="range" id="u-${u[0]}" data-use="${u[0]}" min="0" max="6" step=".5" value="${S.use[u[0]]}"></label>`).join('');
  $('#mq').innerHTML = $('#mQr').innerHTML = qr('DEMO-NOT-A-REAL-ESIM'); step(0, false);
  await load(); drawPop(); drawPhone(); route(true);
  // The page is drawn; now confirm the country and live rates, and redraw prices only if they changed.
  const was = S.cur + JSON.stringify(API.rates);
  setLocale(await API.getLocale());
  if (S.cur + JSON.stringify(API.rates) !== was) { save(); drawPop(); route(true); }
};
const setLocale = loc => {
  if (!S.curPicked) S.cur = loc.currency;
  if (!API.rates[S.cur]) S.cur = 'USD';
  curs = [...new Set([S.cur, loc.currency, 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'QAR', 'PKR', 'INR', 'BDT', 'TRY', 'THB', 'MYR', 'JPY', 'AUD', 'CAD'])].filter(c => API.rates[c]);
  drawCur();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
