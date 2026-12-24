# 100 gelati

Un libro illustrato da leggere, ascoltare e toccare: la storia della notte più calda nel Regno dei 100 Gelati.

Online: https://100gelati.netlify.app/

## Com'è fatto

HTML, CSS e JavaScript senza librerie e senza compilazione. I disegni non sono immagini: sono linee e campiture disegnate dal codice su canvas. Ogni tavola nasce come groviglio, diventa personaggio e si colora come una stampa fuori registro.

| Cartella o file | Cosa contiene |
| --- | --- |
| `sito/` | Il sito, così come viene pubblicato |
| `sito/storia.js` | Il testo del libro, diviso in tavole |
| `sito/segno.js` | Il motore di disegno e di animazione |
| `sito/gente.js`, `sito/gente2.js` | Personaggi e oggetti |
| `sito/scene.js`, `scene2.js`, `scene3.js` | Le tavole, con colori e fumetti |
| `sito/suono.js`, `sito/suono/` | Musica e suoni |
| `sito/libro.js`, `sito/stile.css` | Pagine, navigazione, impaginazione |
| `sito/sw.js` | Lettura senza rete |
| `sito/_headers` | Content Security Policy |
| `strumenti/` | Script per musica, icone e prove |

## Vederlo sul computer

```sh
cd sito
python3 -m http.server 8000
```

Poi apri http://localhost:8000

## Modificare

- **Un testo:** cambia la frase in `sito/storia.js`.
- **I colori di una tavola:** cerca il suo nome in `scene*.js`. I primi due colori sono il fondo e il disco.
- **Dopo ogni modifica:** aumenta il numero in `CACHE` dentro `sito/sw.js`.
- **Script:** la regola di sicurezza vieta gli script scritti dentro l'HTML, quindi vanno sempre in un file `.js`.

## Provare

```sh
pip install playwright
python3 -m playwright install webkit chromium
python3 strumenti/prova.py
```

Sfoglia tutto il libro con i motori di Safari e di Chrome in sette formati di schermo.

## Pubblicare

`netlify.toml` indica a Netlify la cartella `sito`. Collegando il repository, ogni modifica sul ramo principale va online da sola.

## Crediti

- Storia: Luca Salici
- Pianoforte: campioni [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) di Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Archi: campioni [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), CC0
- Caratteri: Literata e Young Serif, SIL Open Font License (testi in `sito/font/`)
