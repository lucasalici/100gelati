(() => {
  'use strict';
  const $ = s => document.querySelector(s), corpo = document.body, testo = $('#testo'), dice = $('#dice'), velo = $('#velo'), ULT = PAGINE.length - 1, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, stile = document.documentElement.style;
  let pag = 0, parte = 0, parti = [[]], td = 0, prima = true, punto = [innerWidth / 2, innerHeight / 2];
  Palco.init($('#tela'), fermo);
  const el = (t, c, x, i = 0) => { const e = document.createElement(t); if (c) e.className = c; e.textContent = x; e.style.setProperty('--i', i); return e; };
  const testa = p => { const o = []; if (p.cap) o.push(el('p', 'cap', p.cap)); if (p.titolo) o.push(el('h2', '', p.titolo)); return o; };
  const largo = () => matchMedia('(orientation:landscape) and (min-width:760px),(orientation:landscape) and (max-height:500px)').matches;
  /* Prima il disegno: in verticale occupa tutta la larghezza (o il 60% dell'altezza se lo schermo è basso).
     Il testo prende quello che resta e, se non basta, si divide in più passaggi. */
  const spazioTesto = () => { const a = $('#alto').getBoundingClientRect().bottom; return largo() ? innerHeight - a - Math.max(24, innerHeight * .1) : innerHeight - a - Math.min(innerWidth, innerHeight * .6); };
  const frasi = t => t.match(/[^.!?…]+(?:[.!?…]+[»”)]*)?\s*|[.!?…]+[»”)]*\s*/g).map(x => x.trim()).filter(Boolean);
  function dividi(p) {
    testo.className = ''; testo.style.fontSize = ''; const max = spazioTesto(), out = [], T = testa(p); let ora = [];
    const prova = l => { testo.replaceChildren(...(out.length === 0 ? T : []), ...l.map(x => el('p', '', x))); return testo.scrollHeight <= max; };
    const chiudi = () => { out.push(ora); ora = []; };
    p.testo.forEach(t => {
      if (prova([...ora, t])) { ora.push(t); return; }
      if (ora.length || (out.length === 0 && T.length)) { chiudi(); if (prova([t])) { ora = [t]; return; } }
      let pezzo = ''; frasi(t).forEach(f => { const u = pezzo ? pezzo + ' ' + f : f; if (!pezzo || prova([u])) pezzo = u; else { ora = [pezzo]; chiudi(); pezzo = f; } }); ora = [pezzo];
    });
    if (ora.length) chiudi(); return out;
  }
  function scrivi() {
    const p = PAGINE[pag]; testo.replaceChildren(...(parte === 0 ? testa(p) : []), ...parti[parte].map((t, i) => el('p', '', t, i)));
    testo.style.fontSize = ''; const max = spazioTesto() + 4; for (let f = parseFloat(getComputedStyle(testo).fontSize); testo.scrollHeight > max && f > 14; f -= .5) testo.style.fontSize = f + 'px';
    Palco.ridimensiona(); $('#filo i').style.width = (pag + parte / parti.length) / ULT * 100 + '%'; $('#avanti').disabled = pag === ULT;
  }
  function vesti(P) { const c = { '--bg': P.bg, '--tx': P.tx, '--bt': P.bt, '--bi': P.bi || '#FFF4E2' }; const metti = () => { for (const k in c) stile.setProperty(k, c[k]); document.querySelector('meta[name=theme-color]').content = P.bg; };
    if (prima || fermo || !velo.animate) { metti(); prima = false; return; } const v = getComputedStyle(document.documentElement).getPropertyValue('--bg'); velo.style.background = P.bg; corpo.style.background = v; const a = velo.animate([{ clipPath: `circle(0 at ${punto[0]}px ${punto[1]}px)` }, { clipPath: `circle(150% at ${punto[0]}px ${punto[1]}px)` }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); metti(); a.onfinish = () => { corpo.style.background = ''; velo.style.background = ''; a.cancel(); }; }
  function apri(n, inFondo) {
    pag = Math.max(0, Math.min(ULT, n)); const p = PAGINE[pag], S = SCENE[p.scena](); vesti(S.pal); dice.classList.remove('si'); corpo.classList.toggle('cop', pag === 0); corpo.classList.toggle('finale', !!p.fine); testo.className = ''; testo.style.fontSize = '';
    if (pag === 0) { const s = el('div', 'scelte', ''), b = (t, c, f) => { const e = el('button', c, t); e.addEventListener('click', f); s.append(e); }; b('Leggi con la musica', '', () => { audio(true); apri(1); }); b('In silenzio', 'b', () => { audio(false); apri(1); }); const f = el('p', 'firma'), a = el('a', '', 'Luca Salici'); a.href = 'https://www.lucasalici.it/'; f.append('di ', a); testo.replaceChildren(el('h1', '', '100 gelati'), s, f); $('#filo i').style.width = 0; }
    else if (p.fine) { const s = el('div', 'scelte', ''), e = el('button', '', 'Ricomincia'); e.addEventListener('click', () => apri(0)); s.append(e); testo.replaceChildren(el('h1', '', 'Fine'), s); $('#filo i').style.width = '100%'; $('#avanti').disabled = true; }
    else { parti = dividi(p); parte = inFondo ? parti.length - 1 : 0; scrivi(); }
    if (pag === 0 || p.fine) { parti = [[]]; parte = 0; } Palco.mostra(S, inFondo); if (pag < ULT) Suono.prepara(PAGINE[pag + 1]); Suono.pagina(p); try { history.replaceState(null, '', '#p' + pag); } catch (e) { }
  }
  function vai(d) { dice.classList.remove('si'); const n = parte + d; if (n >= 0 && n < parti.length) { parte = n; scrivi(); return; } if (pag + d < 0 || pag + d > ULT) return; apri(pag + d, d < 0); }
  function audio(v) { Suono.accendi(v); $('#audio').setAttribute('aria-pressed', String(Suono.si)); }
  $('#avanti').addEventListener('click', () => vai(1)); $('#indietro').addEventListener('click', () => vai(-1)); $('#audio').addEventListener('click', () => audio(!Suono.si));
  addEventListener('pointerdown', e => { punto = [e.clientX, e.clientY]; }, true); document.addEventListener('click', () => Suono.riprendi(), true);
  let x0 = null, y0 = 0; const L = $('#libro'); L.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; }); L.addEventListener('pointercancel', () => { x0 = null; });
  L.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { vai(dx < 0 ? 1 : -1); return; } if (Math.hypot(dx, dy) < 12 && e.target.id === 'tela') { const r = Palco.tocca(e.clientX, e.clientY); if (!r) return; Suono.tocco(); if (r.dice) { dice.textContent = r.dice; const w = Math.min(150, innerWidth * .38) + 8; dice.style.left = Math.max(w, Math.min(innerWidth - w, r.x)) + 'px'; dice.style.top = Math.max(120, r.y + 20) + 'px'; dice.classList.add('si'); clearTimeout(td); td = setTimeout(() => dice.classList.remove('si'), 2600); } } });
  addEventListener('keydown', e => { if (e.key === 'Escape') indice(false); if (!$('#indice').hidden) return; if (e.key === 'ArrowRight') vai(1); if (e.key === 'ArrowLeft') vai(-1); });
  const lista = $('#indice ul'); PAGINE.forEach((p, i) => { if (!p.titolo && i) return; const li = document.createElement('li'), b = document.createElement('button'); if (p.cap) { const s = document.createElement('small'); s.textContent = p.cap; b.append(s); } b.append(i ? p.titolo : 'Copertina'); b.addEventListener('click', () => { indice(false); apri(i); }); li.append(b); lista.append(li); });
  function indice(v) { $('#indice').hidden = !v; $('#menu').setAttribute('aria-expanded', String(v)); if (v) lista.querySelector('button').focus(); } $('#menu').addEventListener('click', () => indice(true)); $('#chiudi').addEventListener('click', () => indice(false));
  let tr = 0, wOld = innerWidth, hOld = innerHeight; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { if ((innerWidth !== wOld || Math.abs(innerHeight - hOld) > 60) && pag && !PAGINE[pag].fine) { wOld = innerWidth; hOld = innerHeight; parti = dividi(PAGINE[pag]); parte = Math.min(parte, parti.length - 1); scrivi(); } Palco.ridimensiona(); }, 150); }); document.addEventListener('visibilitychange', () => Suono.nascosta(document.hidden));
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
  /* se iOS lascia la pagina spostata dopo una rotazione o la comparsa delle barre, la riporta a zero */
  const aPosto = () => { if (scrollX || scrollY) scrollTo(0, 0); }; ['scroll', 'orientationchange', 'pageshow'].forEach(e => addEventListener(e, () => { aPosto(); setTimeout(aPosto, 350); })); if (window.visualViewport) visualViewport.addEventListener('resize', aPosto);
  const daUrl = () => { const m = /^#p(\d+)$/.exec(location.hash); return m ? +m[1] : 0; }; addEventListener('hashchange', () => { if (daUrl() !== pag) apri(daUrl()); });
  (document.fonts ? Promise.race([document.fonts.load('500 20px Literata').then(() => document.fonts.load('40px "Young Serif"')), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(() => apri(daUrl()), () => apri(daUrl()));
})();
