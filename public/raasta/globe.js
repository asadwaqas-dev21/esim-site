/* Dotted globe on a 2D canvas. Globe(canvas).set([{name,lon,lat}]) draws a route. */
{
const R = Math.PI / 180;
const vec = (lon, lat) => [Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R), Math.cos(lat * R) * Math.cos(lon * R)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

window.Globe = cv => {
  const x = cv.getContext('2d'), n = GEO.dots.length / 2, V = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) V.set(vec(GEO.dots[i * 2], GEO.dots[i * 2 + 1]), i * 3);
  let W = 0, H = 0, stops = [], arcs = [], born = 0, tl = 60, tp = 18, lam = -20, phi = 14, drag = 0, held = null, seen = true, raf = 0, sl, cl, sp, cp;

  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1), b = cv.getBoundingClientRect();
    if (!b.width) return;
    W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); kick();
  };
  // rotate a unit vector so (lam,phi) faces the viewer
  const rot = (a, b, c) => { const u = a * cl - c * sl, w = a * sl + c * cl; return [u, b * cp - w * sp, b * sp + w * cp]; };

  const draw = t => {
    raf = 0; if (!W) return;
    lam += (tl - lam) * .045; phi += (tp - phi) * .045; if (!held) drag *= .96;
    const L = (lam + drag + (still ? 0 : Math.sin(t / 5200) * 9)) * R;
    sl = Math.sin(L); cl = Math.cos(L); sp = Math.sin(phi * R); cp = Math.cos(phi * R);
    const q = Math.min(W, H) * .41, X = W / 2, Y = H / 2;
    x.clearRect(0, 0, W, H);
    let g = x.createRadialGradient(X, Y, q * .96, X, Y, q * 1.2); g.addColorStop(0, '#3f98a340'); g.addColorStop(1, '#3f98a300');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createRadialGradient(X - q * .4, Y - q * .5, q * .1, X, Y, q * 1.02); g.addColorStop(0, '#12707d'); g.addColorStop(.55, '#07424c'); g.addColorStop(1, '#042a32');
    x.fillStyle = g; x.beginPath(); x.arc(X, Y, q, 0, 7); x.fill();

    const lay = [[], [], []];
    for (let i = 0; i < n * 3; i += 3) { const v = rot(V[i], V[i + 1], V[i + 2]); if (v[2] > .04) lay[v[2] < .3 ? 0 : v[2] < .62 ? 1 : 2].push(v[0], v[1]); }
    lay.forEach((a, k) => {
      const s = q * [.0036, .0052, .0062][k]; x.fillStyle = ['#8fc9c955', '#a5d8d6a8', '#c9efeb'][k]; x.beginPath();
      for (let i = 0; i < a.length; i += 2) { const px = X + a[i] * q, py = Y - a[i + 1] * q; x.moveTo(px + s, py); x.arc(px, py, s, 0, 6.3); }
      x.fill();
    });

    const age = still ? 9 : (t - born) / 1000, at = p => { const v = rot(...p); return [X + v[0] * q, Y - v[1] * q, v[2], Math.hypot(v[0], v[1])]; };
    x.lineCap = 'round'; x.lineWidth = Math.max(2, q * .0085); x.strokeStyle = '#ff6b47';
    arcs.forEach((a, k) => {
      const e = Math.max(0, Math.min(1, (age - .5 - k * .7) / .9)), m = Math.round(e * (a.length - 1));
      x.beginPath(); let on = false;
      for (let i = 0; i <= m; i++) { const v = at(a[i]); if (e && (v[2] > 0 || v[3] > 1)) { on ? x.lineTo(v[0], v[1]) : x.moveTo(v[0], v[1]); on = true; } else on = false; }
      x.stroke();
    });
    // one light travels the whole route
    if (arcs.length && !still && age > 1.4 + arcs.length * .7) {
      const u = (age * .38) % arcs.length, a = arcs[Math.floor(u)], v = at(a[Math.min(a.length - 1, Math.floor((u % 1) * a.length))]);
      if (v[2] > 0) { x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 14; x.beginPath(); x.arc(v[0], v[1], q * .013, 0, 7); x.fill(); x.shadowBlur = 0; }
    }
    const box = []; x.font = '600 14px "Hanken Grotesk",sans-serif'; x.textBaseline = 'middle';
    stops.forEach((s, k) => {
      const v = at(s.v); if (v[2] < .08) return;
      const a = Math.min(1, Math.max(0, (age - k * .7) / .4)); if (!a) return;
      const pu = still ? .4 : ((t / 1900 + k * .3) % 1);
      x.globalAlpha = a * (1 - pu); x.fillStyle = '#ff6b47'; x.beginPath(); x.arc(v[0], v[1], 6 + pu * 20, 0, 7); x.fill();
      x.globalAlpha = a; x.fillStyle = '#fff'; x.beginPath(); x.arc(v[0], v[1], 7, 0, 7); x.fill(); x.fillStyle = '#ff6b47'; x.beginPath(); x.arc(v[0], v[1], 4, 0, 7); x.fill();
      const w = x.measureText(s.name).width + 24, h = 30;
      const pos = [[14, -h / 2], [-w - 14, -h / 2], [-w / 2, -h - 14], [-w / 2, 16], [14, 14], [-w - 14, 14], [14, -h - 12], [-w - 14, -h - 12]];
      const bad = c => { const l = v[0] + c[0], tt = v[1] + c[1]; return l < 4 || l + w > W - 4 || box.some(b => l < b[0] + b[2] + 4 && l + w + 4 > b[0] && tt < b[1] + h + 4 && tt + h + 4 > b[1]); };
      const c = s.pos && !bad(s.pos) ? pos[s.pk] : (s.pk = Math.max(0, pos.findIndex(c => !bad(c))), pos[s.pk]); s.pos = c;
      const l = v[0] + c[0], tt = v[1] + c[1]; box.push([l, tt, w]);
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(l, tt, w, h, 15); x.fill(); x.fillStyle = '#0a2a30'; x.fillText(s.name, l + 12, tt + h / 2 + 1); x.globalAlpha = 1;
    });
    if (still ? Math.abs(tl - lam) + Math.abs(tp - phi) > .1 || held : seen && W) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  cv.addEventListener('pointerdown', e => { held = [e.clientX, drag]; cv.setPointerCapture(e.pointerId); kick(); });
  cv.addEventListener('pointermove', e => { if (held) { drag = held[1] - (e.clientX - held[0]) * .3; kick(); } });
  ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => held = null));
  const ro = new ResizeObserver(size); ro.observe(cv);
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) kick(); }); io.observe(cv);

  return {
    set(list) {
      const key = list.map(s => s.name).join(); if (key === stops.key) return;
      stops = list.map(s => ({ ...s, v: vec(s.lon, s.lat) })); stops.key = key;
      arcs = stops.slice(1).map((b, i) => {
        const a = stops[i].v, o = Math.acos(Math.min(1, a[0] * b.v[0] + a[1] * b.v[1] + a[2] * b.v[2])) || 1e-4;
        return Array.from({ length: 61 }, (_, j) => { const t = j / 60, p = Math.sin((1 - t) * o) / Math.sin(o), r = Math.sin(t * o) / Math.sin(o), h = 1 + Math.sin(Math.PI * t) * Math.min(.32, o * .3); return [0, 1, 2].map(k => (a[k] * p + b.v[k] * r) * h); });
      });
      const c = stops.reduce((s, a) => s.map((v, i) => v + a.v[i]), [0, 0, 0]), m = Math.hypot(...c) || 1;
      let to = Math.atan2(c[0], c[2]) / R; while (to - lam > 180) to -= 360; while (to - lam < -180) to += 360;
      tl = to; tp = Math.max(-35, Math.min(45, Math.asin(c[1] / m) / R * .8)); born = performance.now(); if (still) { lam = tl; phi = tp; } kick();
    }
  };
};
}
