"""Rigenera le icone in sito/icone partendo dal disegno di Panna Montata.
Servono: pip install playwright pillow  e  python3 -m playwright install chromium
"""
import functools, http.server, io, threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

R = Path(__file__).resolve().parent.parent
O = R / "sito" / "icone"


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(R)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch()

    def foto(h):
        g = b.new_page(viewport={"width": 1024, "height": 1024})
        g.goto(f"http://127.0.0.1:{srv.server_port}/strumenti/icona.html{h}")
        g.wait_for_timeout(1200)
        return Image.open(io.BytesIO(g.screenshot())).convert("RGB")

    a, m = foto(""), foto("#mask")
    b.close()
for n in (120, 152, 167, 180):
    a.resize((n, n), Image.LANCZOS).save(O / f"apple-touch-icon-{n}.png", optimize=True)
for n in (32, 192, 512):
    a.resize((n, n), Image.LANCZOS).save(O / f"icona-{n}.png", optimize=True)
for n in (192, 512):
    m.resize((n, n), Image.LANCZOS).save(O / f"icona-maskable-{n}.png", optimize=True)
a.save(R / "sito" / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("icone aggiornate")
