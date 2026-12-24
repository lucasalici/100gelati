/* Musica: un brano originale per pianoforte e violino, registrato da strumenti veri.
   iPhone in silenzioso: la pagina si dichiara lettore musicale e tiene in ciclo una traccia muta. */
const Suono = (() => {
  let ac, master, si = false, muta, brani = {}, ora = {}, mmm = false, brano = 'ninna', nt = 0, att = [];
  const FILE = { ninna: 'ninna', panna: 'panna', mmm: 'mmm', t1: 'tocco1', t2: 'tocco2', t3: 'tocco3', t4: 'tocco4', t5: 'tocco5' };
  function sveglia() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } if (!muta) { muta = document.createElement('audio'); muta.src = 'suono/silenzio.wav'; muta.loop = true; muta.preload = 'auto'; muta.setAttribute('playsinline', ''); muta.disableRemotePlayback = true; } const p = muta.play(); if (p) p.catch(() => { }); }
  function carica(n) { return brani[n] || (brani[n] = fetch('suono/' + FILE[n] + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((s, e) => ac.decodeAudioData(b, s, e))).catch(() => null)); }
  async function suona(n, vol, ciclo, sfuma) { const b = await carica(n); if (!b || !si) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = !!ciclo; s.connect(g); g.connect(master); g.gain.setValueAtTime(sfuma ? 0 : vol, ac.currentTime); if (sfuma) g.gain.linearRampToValueAtTime(vol, ac.currentTime + sfuma); s.start(); return { s, g }; }
  function ferma(n, t = .8) { const x = ora[n]; ora[n] = null; if (x && x.g) { x.g.gain.cancelScheduledValues(ac.currentTime); x.g.gain.setTargetAtTime(0, ac.currentTime, t / 3); setTimeout(() => { try { x.s.stop(); } catch (e) { } }, t * 1500); } }
  async function ciclo(n, vol, on) { if (on && !ora[n]) { const segno = ora[n] = {}; const x = await suona(n, vol, 1, 1.4); if (ora[n] === segno) ora[n] = x; else if (x) try { x.s.stop(); } catch (e) { } } if (!on && ora[n]) ferma(n); }
  function aggiorna() { if (!si) return; ciclo('ninna', .62, brano === 'ninna'); ciclo('panna', .58, brano === 'panna'); ciclo('mmm', .5, mmm); }
  return {
    get si() { return si; },
    accendi(v) { if (v) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; sveglia(); if (!ac) { ac = new A(); master = ac.createGain(); master.connect(ac.destination); } si = true; ac.resume(); aggiorna(); ['t1', 't2', 't3', 't4', 't5'].forEach(carica); } else { ['ninna', 'panna', 'mmm'].forEach(n => ferma(n, .3)); si = false; if (muta) muta.pause(); } },
    pagina(p) { att.forEach(clearTimeout); att = []; mmm = !!p.mmm; brano = p.m === undefined ? 'ninna' : p.m; aggiorna(); if (p.ev === 'stacca') att.push(setTimeout(() => { mmm = false; if (si) { ferma('mmm', .12); suona('t1', .9); } }, 2600)); if (p.ev === 'clic') att.push(setTimeout(() => { mmm = true; if (si) { suona('t5', 1); aggiorna(); } }, 1900)); }, prepara(p) { if (ac && si && p.m) carica(p.m); }, tocco() { if (si) suona('t' + (nt++ % 5 + 1), .8); },
    nascosta(h) { if (!ac || !si) return; if (h) { muta.pause(); ac.suspend(); } else { sveglia(); ac.resume(); } }, riprendi() { if (ac && si && ac.state !== 'running') { sveglia(); ac.resume(); } }
  };
})();
