/* Il segno. Ogni disegno è una lista di campiture (f) e linee (l).
   Nasce come groviglio, le linee trovano la forma, il colore viene scarabocchiato e poi stampato. */
const INK = '#2A0F2B', CARTA = '#FFF4E2';
const rng = h => () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const esa = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
const misto = (a, b, t) => { const A = esa(a), B = esa(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function curva(p, chiusa, n = 10) {
  const m = p.length, o = [], at = i => chiusa ? p[((i % m) + m) % m] : p[Math.max(0, Math.min(m - 1, i))];
  for (let i = 0; i < (chiusa ? m : m - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1)]); } }
  o.push(chiusa ? o[0].slice() : p[m - 1].slice()); return o;
}
const cerchio = (x, y, r, q = r, n = 12, a = 0) => [...Array(n)].map((_, i) => [x + Math.cos(a + i / n * 6.283) * r, y + Math.sin(a + i / n * 6.283) * q]);
const ricciolo = (x, y, r, giri = 2, da = 0, v = 1) => [...Array(34)].map((_, i) => { const a = da + v * i / 33 * giri * 6.283, q = r * (1 - i / 36); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });

/* un gruppo = una cosa che si muove insieme e si può toccare */
class Gruppo {
  constructor(S, o = {}) { this.S = S; this.o = o; this.ops = []; this.r = rng((o.seme || 1) * 977 + S.gruppi.length * 31); const a = (o.rot || 0) * Math.PI / 180, s = o.s || 1, sx = o.gira ? -s : s; this.k = s; this.m = p => { const x = p[0] * sx, y = p[1] * s; return [(o.x || 0) + x * Math.cos(a) - y * Math.sin(a), (o.y || 0) + x * Math.sin(a) + y * Math.cos(a)]; }; this.ink = o.ink || INK; }
  f(p, c, dritto) { this.ops.push({ t: 'f', p: (dritto ? p.concat([p[0]]) : curva(p, 1)).map(this.m), c }); return this; }
  l(p, w = 5, o = {}) { this.ops.push({ t: 'l', p: (o.dritto ? this.fitta(o.chiusa ? p.concat([p[0]]) : p) : curva(p, o.chiusa)).map(this.m), w: w * Math.max(.62, Math.min(1.25, Math.pow(this.k, .55))), c: o.c || this.ink, h: o.h, piena: o.piena }); return this; }
  fitta(p) { const o = []; for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < 6; k++) o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / 6, p[i][1] + (p[i + 1][1] - p[i][1]) * k / 6]); o.push(p[p.length - 1]); return o; }
  fl(p, c, w = 5, dritto) { this.f(p, c, dritto); return this.l(p, w, { chiusa: 1, dritto }); }
  d(x, y, r, c, q) { return this.f(cerchio(x, y, r, q || r, 10), c); }
  /* tratteggio che segue la forma, tra due curve */
  tr(a, b, n, w = 3, o = {}) { const A = curva(a), B = curva(b), z = [0, .5, 1].map(u => { const p = A[Math.round(u * (A.length - 1))], q = B[Math.round(u * (B.length - 1))]; return Math.hypot(p[0] - q[0], p[1] - q[1]); }); n = Math.max(2, Math.min(n, Math.round(Math.max(...z) / (o.fitto || 9)))); for (let i = 0; i < n; i++) { const t = (i + .5) / n, s = (o.da || 0) + this.r() * .13, e = (o.fino || 1) - this.r() * .13, P = []; for (let j = 0; j <= 20; j++) { const u = s + (e - s) * j / 20, p = A[Math.round(u * (A.length - 1))], q = B[Math.round(u * (B.length - 1))]; P.push(this.m([p[0] * (1 - t) + q[0] * t, p[1] * (1 - t) + q[1] * t])); } this.ops.push({ t: 'l', p: P, w: w * Math.max(.62, Math.pow(this.k, .4)), c: o.c || this.ink, h: 1 }); } return this; }
  /* braccio, filo, manico: tubo di colore con due linee ai bordi */
  tubo(p, w, c, o = {}) { const P = curva(p), L = [], R = []; P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * w / 2, ny = (b[0] - a[0]) / d * w / 2; L.push([q[0] + nx, q[1] + ny]); R.push([q[0] - nx, q[1] - ny]); }); this.ops.push({ t: 'f', p: L.concat(R.slice().reverse()).map(this.m), c }); if (o.linee !== 0) { this.ops.push({ t: 'l', p: L.map(this.m), w: 4.4, c: this.ink }); this.ops.push({ t: 'l', p: R.map(this.m), w: 4.4, c: this.ink }); } return this; }
}
class Scena {
  constructor(pal, disco) { this.pal = pal; this.disco = disco; this.gruppi = []; }
  g(o, fn) { const g = new Gruppo(this, o); fn(g, g); this.gruppi.push(g); return g; }
}

/* ---- il palco ---- */
const Palco = (() => {
  let cv, c, W = 0, H = 0, k = 1, ox = 0, oy = 0, S = null, strati = [], t0 = 0, raf = 0, calmo = false, onda = null, grana, pronto = false, sopra = null;
  const U = 1000, lim = t => Math.max(0, Math.min(1, t)), dolce = t => 1 - Math.pow(1 - lim(t), 3), mm = t => { t = lim(t); return t * t * (3 - 2 * t); };
  function init(canvas, fermo) { cv = canvas; c = cv.getContext('2d'); calmo = fermo; const g = document.createElement('canvas'); g.width = g.height = 220; const x = g.getContext('2d'), im = x.createImageData(220, 220), r = rng(3); for (let i = 0; i < im.data.length; i += 4) { const v = r() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 15; } x.putImageData(im, 0, 0); grana = g; }
  function misura() { const b = cv.getBoundingClientRect(), dpr = Math.min(2.5, window.devicePixelRatio || 1); W = Math.max(2, Math.round(b.width * dpr)); H = Math.max(2, Math.round(b.height * dpr)); cv.width = W; cv.height = H; k = Math.min(W, H) / U; const lar = W > H * 1.25 && innerWidth > innerHeight; largo = lar; if (lar) k = Math.min(H / U, W * .56 / U); else k = Math.min(W / U, H / U); const sr = parseFloat(getComputedStyle(document.getElementById('libro') || document.body).paddingRight) * dpr || 0; ox = lar ? W - U * k - W * .02 - sr : (W - U * k) / 2; oy = H - U * k; }
  /* scarabocchio di colore dentro una sagoma */
  function dentro(P, y) { const x = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > y) !== (b[1] > y)) x.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); } return x.sort((m, n) => m - n); }
  function scarab(P, r) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const passo = Math.max(6, Math.min(17, Math.max(x1 - x0, y1 - y0) / 17)), a = (r() < .5 ? -.7 : .6) + r() * .25, ca = Math.cos(a), sa = Math.sin(a), R = P.map(p => [p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca]); let u0 = 1e9, u1 = -1e9; R.forEach(p => { u0 = Math.min(u0, p[1]); u1 = Math.max(u1, p[1]); });
    const out = []; let n = 0; for (let y = u0 + passo * .4; y < u1; y += passo * (.8 + r() * .4)) { const X = dentro(R, y); for (let q = 0; q + 1 < X.length; q += 2) { let s = X[q] - r() * passo * .7, e = X[q + 1] + r() * passo * .7; if (n++ % 2) [s, e] = [e, s]; const back = (x, z) => [x * ca - z * sa, x * sa + z * ca]; out.push([back(s, y), back((s + e) / 2, y + (r() - .5) * passo), back(e, y + (r() - .3) * passo)]); } }
    return { righe: out, passo };
  }
  let largo = false;
  function prepara() {
    /* sugli schermi larghi il terreno arriva fino al bordo */
    if (largo) S.gruppi.forEach(g => g.ops.forEach(o => o.p.forEach(p => { if (p[0] < -690) p[0] = -690 + (p[0] + 690) * 8; else if (p[0] > 1600) p[0] = 1600 + (p[0] - 1600) * 4; }))); /* groviglio di partenza e scarabocchio per ogni cosa */
    S.gruppi.forEach((g, gi) => {
      const r = rng(gi * 131 + 17); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; g.ops.forEach(o => o.p.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); })); g.box = [x0, y0, x1, y1]; g.del = Math.min(1.1, gi * (S.gruppi.length > 9 ? .07 : .13));
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) * .42, ry = (y1 - y0) * .42;
      g.ops.forEach(o => { if (o.t === 't') return; if (o.t === 'f') { o.sc = scarab(o.p, r); let a = 1e9, b = -1e9, d = 1e9, e = -1e9; o.p.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); d = Math.min(d, p[1]); e = Math.max(e, p[1]); }); o.fuori = Math.max(1, Math.min(7.5, Math.min(b - a, e - d) * .055)); } else { const n = o.p.length, a = r() * 6.3, giri = 1.2 + r() * 2, q = .35 + r() * .65, v = r() < .5 ? 1 : -1; o.da = o.p.map((_, i) => { const t = i / n, z = a + v * t * giri * 6.283, m = q * (.6 + .4 * Math.sin(t * 9 + a)); return [cx + Math.cos(z) * rx * m, cy + Math.sin(z) * ry * m]; }); } });
    });
  }
  function traccia(x, P, fino) { x.beginPath(); const n = fino === undefined ? P.length : Math.max(2, Math.ceil(P.length * fino)); for (let i = 0; i < n; i++) i ? x.lineTo(P[i][0], P[i][1]) : x.moveTo(P[i][0], P[i][1]); }
  function linea(x, o, v) { /* tratto di pennino: sottile agli estremi */
    x.strokeStyle = o.c; const P = o.p, n = P.length, f = v * 2.1 + P[0][0] * .01, q = i => [P[i][0] + Math.sin(P[i][1] * .031 + P[i][0] * .012 + f) * 1.5, P[i][1] + Math.cos(P[i][0] * .029 + f * 1.7) * 1.5];
    if (o.piena) { x.lineWidth = o.w; traccia(x, P); x.stroke(); return; }
    for (let i = 1; i < n; i++) { const t = i / n; x.lineWidth = o.w * (.3 + .82 * Math.pow(Math.sin(Math.PI * Math.min(.97, Math.max(.03, t))), .5)); x.beginPath(); x.moveTo(...q(i - 1)); x.lineTo(...q(i)); x.stroke(); }
  }
  function righe(x, sc, c, fino, larg) { x.strokeStyle = c; x.lineWidth = sc.passo * larg; const n = sc.righe.length * lim(fino); x.beginPath(); for (let i = 0; i < n; i++) { const [a, b, e] = sc.righe[i]; i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]); x.quadraticCurveTo(b[0], b[1], e[0], e[1]); } x.stroke(); }
  function campitura(x, o) { x.save(); x.translate(o.fuori, o.fuori * .85); x.fillStyle = o.c; traccia(x, o.p); x.fill(); x.save(); x.clip(); x.globalAlpha = .075; righe(x, o.sc, misto(o.c, INK, .55), 1, .34); x.restore(); x.restore(); }
  function scritta(x, o) { x.fillStyle = o.c; x.font = `${o.s}px "Young Serif", Georgia, serif`; x.fillText(o.v, o.x, o.y); }
  function strato(g, v) { const m = 26, vx0 = -ox / k - 60, vx1 = (W - ox) / k + 60, vy0 = -oy / k - 60, vy1 = (H - oy) / k + 60, libero = /vola|deriva|cade/.test(g.o.moto || ''), l = libero ? 1e9 : 0, a = Math.max(g.box[0], vx0 - l), b = Math.max(g.box[1], vy0 - l), d = Math.max(a + 1, Math.min(g.box[2], vx1 + l)), e = Math.max(b + 1, Math.min(g.box[3], vy1 + l)), w = Math.ceil((d - a + m * 2) * k), h = Math.ceil((e - b + m * 2) * k), q = document.createElement('canvas'); q.width = Math.max(1, w); q.height = Math.max(1, h); const x = q.getContext('2d'); x.scale(k, k); x.translate(m - a, m - b); x.lineCap = x.lineJoin = 'round'; g.ops.forEach(o => o.t === 'f' ? campitura(x, o) : o.t === 't' ? scritta(x, o) : linea(x, o, v)); return { q, x: a - m, y: b - m }; }
  const MOTI = { fermo: () => [0, 0, 0], respira: (t, f) => [0, Math.sin(t * 1.3 + f) * 3.4, Math.sin(t * .8 + f) * .006], dondola: (t, f) => [0, 0, Math.sin(t * 1.1 + f) * .03], trema: (t, f) => [Math.sin(t * 37 + f) * 1.6, Math.cos(t * 31) * 1.2, 0], vola: (t, f) => [Math.sin(t * .5 + f) * 9, Math.sin(t * .9 + f) * 12, Math.sin(t * .6) * .02], salta: (t, f) => [0, -Math.abs(Math.sin(t * 2.4 + f)) * 12, 0], deriva: (t, f) => [Math.sin(t * .22 + f) * 26, 0, 0], ruota: (t, f) => [0, 0, Math.sin(t * .4 + f) * .09], cade: (t, f) => { const u = (t * .42 + f) % 1; return [0, u * u * 150, 0, 1 - Math.max(0, u - .7) / .3]; }, brilla: (t, f) => [0, 0, 0, .45 + .55 * Math.abs(Math.sin(t * 1.1 + f * 2))] };
  function quadro(now) {
    raf = requestAnimationFrame(quadro); if (!S) return; const t = (now - t0) / 1000; disegna(t, now / 1000);
  }
  function disegna(t, T) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(k, 0, 0, k, ox, oy); c.lineCap = c.lineJoin = 'round';
    if (S.disco) { const [x, y, r] = S.disco, u = dolce(t / .7); c.fillStyle = S.pal.disc; c.beginPath(); c.arc(x, y, r * u, 0, 7); c.fill(); }
    S.gruppi.forEach((g, i) => {
      const s = t - g.del, fine = calmo ? 1 : lim((s - 1.75) / .3); if (s < 0 && !calmo) return;
      if (fine < 1) {
        const cresce = mm(s / .55), forma = dolce((s - .4) / .75), col = lim((s - .85) / .75), piatto = lim((s - 1.4) / .35); c.globalAlpha = 1 - fine;
        if (col > 0) g.ops.forEach(o => { if (o.t !== 'f') return; c.save(); c.translate(o.fuori, o.fuori * .85); if (piatto > 0) { c.globalAlpha = piatto * (1 - fine); c.fillStyle = o.c; traccia(c, o.p); c.fill(); } c.globalAlpha = 1 - fine; righe(c, o.sc, o.c, col, .8); c.restore(); });
        c.lineWidth = 3.2; g.ops.forEach(o => { if (o.t !== 'l' || (o.h && s < .5)) return; if (o.piena && s < .9) return; c.strokeStyle = o.c; c.lineWidth = o.piena ? o.w : Math.min(3.6, o.w * .8); const P = o.p, D = o.da, n = Math.max(2, Math.ceil(P.length * (o.h ? forma : cresce))); c.beginPath(); for (let j = 0; j < n; j++) { const f = o.h ? 1 : forma, x = D[j][0] + (P[j][0] - D[j][0]) * f, y = D[j][1] + (P[j][1] - D[j][1]) * f; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
        c.globalAlpha = 1;
      }
      if (fine > 0) {
        if (!strati[i]) strati[i] = [strato(g, 0), calmo ? null : strato(g, 1)]; const L = strati[i][calmo ? 0 : Math.floor(T * 3.2 + i * .37) % 2] || strati[i][0], [mx, my, a, al] = calmo ? [0, 0, 0] : MOTI[g.o.moto || 'fermo'](T, i * 1.7), px = g.o.x || (g.box[0] + g.box[2]) / 2, py = g.o.perno === 'su' ? g.box[1] : (g.o.perno === 'centro' ? (g.box[1] + g.box[3]) / 2 : g.box[3]);
        let w = 0; if (g.tocco && T - g.tocco < .7) w = Math.sin((T - g.tocco) * 26) * .07 * (1 - (T - g.tocco) / .7);
        c.save(); c.globalAlpha = fine * (al === undefined ? 1 : al); c.translate(px + mx, py + my); c.rotate(a + w); c.translate(-px, -py); c.drawImage(L.q, L.x, L.y, L.q.width / k, L.q.height / k); c.restore();
      }
    });
    if (onda) { const u = (T - onda.t) / .8; if (u > 1) onda = null; else { c.strokeStyle = S.pal.tx; c.globalAlpha = (1 - u) * .7; c.lineWidth = 5 * (1 - u) + 1; c.beginPath(); c.arc(onda.x, onda.y, 20 + u * 90, 0, 7); c.stroke(); c.globalAlpha = 1; } }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = c.createPattern(grana, 'repeat'); c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    pronto = t > 3.2;
  }
  return {
    init, mostra(s, subito) { S = s; strati = []; onda = null; misura(); prepara(); t0 = performance.now() - (subito ? 9e3 : 0); if (!raf) raf = requestAnimationFrame(quadro); }, ridimensiona() { if (!S) return; const w = W, h = H; misura(); if (w !== W || h !== H) strati = []; },
    tocca(px, py) { const b = cv.getBoundingClientRect(), x = ((px - b.left) * W / b.width - ox) / k, y = ((py - b.top) * H / b.height - oy) / k; onda = { x, y, t: performance.now() / 1000 }; for (let i = S.gruppi.length - 1; i >= 0; i--) { const g = S.gruppi[i], q = g.box; if (!g.o.dice && !g.o.suona) continue; if (x > q[0] - 12 && x < q[2] + 12 && y > q[1] - 12 && y < q[3] + 12) { g.tocco = performance.now() / 1000; const s = [].concat(g.o.dice || []); g.n = (g.n || 0) + 1; return { g, dice: s.length ? s[(g.n - 1) % s.length] : '', x: ((g.box[0] + g.box[2]) / 2 * k + ox) * b.width / W + b.left, y: (Math.max(q[1], 0) * k + oy) * b.height / H + b.top }; } } return null; },
    get pronto() { return pronto; }
  };
})();
