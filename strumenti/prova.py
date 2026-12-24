"""Sfoglia tutto il libro con i motori di Safari e di Chrome, in verticale e in orizzontale.
Controlla che disegno e testo stiano sempre dentro lo schermo e che nessuna parola vada persa.
Servono: pip install playwright  e  python3 -m playwright install webkit chromium
"""
import functools, http.server, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SITO = Path(__file__).resolve().parent.parent / "sito"
FORMATI = [(395, 858), (390, 500), (320, 568), (858, 395), (568, 320), (820, 1180), (1180, 760)]
LEGGI = """() => { const t = document.querySelector('#testo').getBoundingClientRect(), c = document.querySelector('#tela').getBoundingClientRect(), L = innerWidth > innerHeight;
return { testo: [...document.querySelectorAll('#testo p:not(.cap)')].map(x => x.textContent).join(''), dove: location.hash, fine: document.querySelector('#avanti').disabled,
ok: Math.abs(c.bottom - innerHeight) < 1.5 && c.right <= innerWidth + 1 && (L ? t.bottom <= innerHeight : t.bottom <= c.top + 1) }; }"""


class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Content-Security-Policy", "script-src 'self'")
        super().end_headers()

    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SITO)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
errori = 0
with sync_playwright() as p:
    for nome in ("webkit", "chromium"):
        b = getattr(p, nome).launch()
        for w, h in FORMATI:
            c = b.new_context(viewport={"width": w, "height": h}, has_touch=True)
            g = c.new_page()
            js = []
            g.on("pageerror", lambda e: js.append(str(e)))
            g.goto(f"http://127.0.0.1:{srv.server_port}/")
            g.wait_for_timeout(900)
            atteso = g.evaluate("PAGINE.flatMap(p => p.testo || []).join('').replace(/ /g, '')")
            g.tap(".scelte button:last-child")
            letto, fuori = "", set()
            for _ in range(500):
                r = g.evaluate(LEGGI)
                letto += r["testo"]
                if not r["ok"]:
                    fuori.add(r["dove"])
                if r["fine"]:
                    break
                g.tap("#avanti")
                g.wait_for_timeout(15)
            bene = letto.replace(" ", "") == atteso and not fuori and not js
            errori += not bene
            print(nome, f"{w}x{h}", "ok" if bene else f"PROBLEMA fuori={sorted(fuori)} js={js[:2]}")
            c.close()
        b.close()
sys.exit(bool(errori))
