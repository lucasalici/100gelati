/* Musica: una colonna sonora originale per ogni capitolo, più tre brani per i momenti forti.
   I brani cambiano con una dissolvenza incrociata; i cicli durano circa due minuti e non si sente il punto di ripresa.
   iPhone in silenzioso: la pagina si dichiara lettore musicale e tiene in ciclo una traccia muta. */
const Suono = (() => {
  let ac, master, si = false, muta, brani = {}, ora = {}, mmm = false, corrente = null, prossimo = null, nt = 0, att = [], tRit = 0, tLib = 0;
  const FILE = { castello: 'castello', caffe: 'caffe', panna: 'panna', notte: 'notte', furtivi: 'furtivi', vuoto: 'vuoto', squadra: 'squadra', corsa: 'corsa', finale: 'finale', calma: 'calma', clic: 'clic', mmm: 'mmm', t1: 'tocco1', t2: 'tocco2', t3: 'tocco3', t4: 'tocco4', t5: 'tocco5' };
  /* Durata esatta di ogni ciclo, in secondi: serve a ripartire senza vuoti, qualunque browser decodifichi l'mp3. */
  const LEN = { castello: 120.0, panna: 120.0, caffe: 121.904761905, notte: 116.363628118, furtivi: 92.307687075, vuoto: 106.666666667, squadra: 124.8, corsa: 51.2, finale: 80.0 };
  const VOL = { castello: .62, caffe: .6, panna: .6, notte: .6, furtivi: .6, vuoto: .62, squadra: .6, corsa: .6, finale: .62, calma: .7, clic: .72 };
  const UNA = { calma: 1, clic: 1 };      /* suonano una volta sola */
  const RITARDO = { clic: 1900 };          /* il brano parte dopo il «clic» della presa */
  /* Da quale tavola in poi suona quale brano (null = silenzio). */
  const MAPPA = [[0, 'castello'], [17, 'caffe'], [29, 'panna'], [40, 'notte'], [44, 'furtivi'], [47, null], [49, 'furtivi'], [50, 'notte'], [52, 'vuoto'], [57, 'panna'], [62, null], [63, 'castello'], [64, 'squadra'], [77, 'panna'], [80, 'calma'], [81, 'corsa'], [85, 'clic'], [89, 'finale']];
  const pista = i => { let r = null; for (const [a, n] of MAPPA) if (i >= a) r = n; return r; };
  const indice = p => (typeof PAGINE !== 'undefined' ? PAGINE.indexOf(p) : -1);

  function sveglia() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } if (!muta) { muta = document.createElement('audio'); muta.src = 'suono/silenzio.wav'; muta.loop = true; muta.preload = 'auto'; muta.setAttribute('playsinline', ''); muta.disableRemotePlayback = true; } const p = muta.play(); if (p) p.catch(() => { }); }
  function carica(n) { return brani[n] || (brani[n] = fetch('suono/' + FILE[n] + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((s, e) => ac.decodeAudioData(b, s, e))).catch(() => { delete brani[n]; return null; })); }
  async function suona(n, vol, ciclo, sfuma) {
    const b = await carica(n); if (!b || !si) return null;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; let da = 0;
    if (ciclo && LEN[n]) { /* se il browser ha lasciato il silenzio iniziale dell'mp3 (circa 25 ms) lo saltiamo, e il ciclo ripassa da lì */ da = b.duration - LEN[n] > .0245 ? 1105 / 44100 : 0; s.loop = true; s.loopStart = da; s.loopEnd = da + LEN[n]; }
    else s.loop = !!ciclo;
    s.connect(g); g.connect(master); g.gain.setValueAtTime(sfuma ? 0 : vol, ac.currentTime); if (sfuma) g.gain.linearRampToValueAtTime(vol, ac.currentTime + sfuma); s.start(0, da); return { s, g };
  }
  function ferma(n, t = .8) { const x = ora[n]; ora[n] = null; if (x && x.g) { x.g.gain.cancelScheduledValues(ac.currentTime); x.g.gain.setTargetAtTime(0, ac.currentTime, t / 3); setTimeout(() => { try { x.s.stop(); } catch (e) { } }, t * 1500); } }
  async function ciclo(n, vol, on) { if (on && !ora[n]) { const segno = ora[n] = {}; const x = await suona(n, vol, 1, 1.4); if (ora[n] === segno) ora[n] = x; else if (x) try { x.s.stop(); } catch (e) { } } if (!on && ora[n]) ferma(n); }
  async function avvia(n) { if (!si || !n || ora[n]) return; const segno = ora[n] = {}; const x = await suona(n, VOL[n], !UNA[n], UNA[n] ? .5 : 1.8); if (ora[n] === segno) ora[n] = x; else if (x) try { x.s.stop(); } catch (e) { } }
  /* Libera dalla memoria i brani decodificati che non servono più (due minuti di stereo pesano una quarantina di megabyte). */
  function libera() { Object.keys(brani).forEach(k => { if (/^(t\d|mmm)$/.test(k)) return; if (k !== corrente && k !== prossimo && !ora[k]) delete brani[k]; }); }
  function cambia(nuovo) {
    if (nuovo === corrente) return; const vecchio = corrente; corrente = nuovo; clearTimeout(tRit); clearTimeout(tLib);
    if (si && vecchio) ferma(vecchio, nuovo === 'clic' ? .12 : 1.4);
    if (si && nuovo) tRit = setTimeout(() => { if (corrente === nuovo) avvia(nuovo); }, RITARDO[nuovo] || 0);
    tLib = setTimeout(libera, 5000);
  }
  function aggiorna() { if (!si) return; avvia(corrente); ciclo('mmm', .5, mmm); }
  return {
    get si() { return si; },
    accendi(v) { if (v) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; sveglia(); if (!ac) { ac = new A(); master = ac.createGain(); master.connect(ac.destination); } si = true; ac.resume(); carica(corrente || 'castello'); aggiorna(); ['t1', 't2', 't3', 't4', 't5'].forEach(carica); } else { Object.keys(ora).forEach(n => { if (ora[n]) ferma(n, .3); }); clearTimeout(tRit); si = false; if (muta) muta.pause(); } },
    pagina(p) { att.forEach(clearTimeout); att = []; mmm = !!p.mmm; cambia(pista(indice(p))); if (si) ciclo('mmm', .5, mmm); if (p.ev === 'stacca') att.push(setTimeout(() => { mmm = false; if (si) { ferma('mmm', .12); suona('t1', .9); } }, 2600)); if (p.ev === 'clic') att.push(setTimeout(() => { mmm = true; if (si) { suona('t5', 1); ciclo('mmm', .5, true); } }, 1900)); },
    prepara(p) { prossimo = pista(indice(p)); if (ac && si && prossimo) carica(prossimo); }, tocco() { if (si) suona('t' + (nt++ % 5 + 1), .8); },
    nascosta(h) { if (!ac || !si) return; if (h) { muta.pause(); ac.suspend(); } else { sveglia(); ac.resume(); } }, riprendi() { if (ac && si && ac.state !== 'running') { sveglia(); ac.resume(); } }
  };
})();
