# Ggcat

GeoGebra course in Catalan for secondary students (12–16), in the browser: <https://ggcat.step-quiz.net>. Chapters 0–10, with examples and a self-checked exercise each, and 30 self-checked challenges in a grid of 10 themes × 3 levels.

Static HTML + CSS + JavaScript, no build and no server. GeoGebra is always loaded from `geogebra.org`; when it cannot be reached, each applet says so and offers to reload.

> This file is for an AI assistant that starts cold, like every `.md` here. Order: `CLAUDE.md` (rules) → this file (map) → `HANDOUT.md` (how it works inside, facts about the applet, testing) → `TODO.md` (closed decisions, pending work). `REPTES_SPECIFICATION.md` only to touch a challenge, `tools/README.md` only for the generator, `HISTORY.md` only for the reason behind an old decision. Everything the student sees is in Catalan.

## Map

```
index.html              Landing page
404.html                Unknown addresses (absolute links: it is served from any depth)
_redirects              Cloudflare Pages: legacy challenges, internal documents
style.css               Landing page and 404.html
favicon.svg             The logo: tab icon and headers
compartir.png           Open Graph picture (1200 × 630)
footer.js               Authorship and licence footer, hand-kept copy of the step-quiz-commons one
fonts/                  Space Mono (SIL OFL), served from here so that no request goes to Google
curs/
  index.html            Course index: chapters and grid of challenges
  capitol-N.html        Chapters 0–10. <main> is written by hand; the rest comes from the generator
  repte-<id>.html       GENERATED from tools/pages/*.json
  reptes-data.js        GENERATED: TEMES_DATA, REPTES_DATA
  curs.css              Styles of the course
  capitols.js           Interface: sidebar, zones, applets, «Comprova», glossary
  validators.js         VALIDATORS[goalId]: true, or a Catalan sentence that says what is missing
  geovalidator.js       GV: helpers for the validators
  construccio.js        The student's construction: saved in the browser, and inside a link
  ordres.js             Editable box of commands (glossary and «Prova-ho»)
  passos.js             The six steps of chapter 0
  glossari-data.js      Glossary contents
  glossari-exemples.js  One example per glossary word; Catalan → English command names
  progress.js           Student progress (shared file, read-only here)
  revisio.js            Review mode (?revisio=1)
  debug-tester.js       End-to-end tester (curs/index.html?debug=1)
  edit.html             Internal editor for the text of the chapters; «Descarrega» gives the corrected HTML
  eines/*.svg           Icons of the GeoGebra tools, drawn for this course
tools/                  Generator, end-to-end runner, answer analyser (tools/README.md)
test-*.js               Node tests, no dependencies
```

## Behaviour

- **Zones.** Chapters: Teoria / Exercici / Resum. Challenges: Objectiu / Exercici / Pista (closed). Collapsible, with a coloured band.
- **Label on each applet**: what can be done with it (look, drag points, move sliders, edit the commands, build).
- **«Comprova»**: reason when wrong; when right, link to the next page and, in challenges, «El perquè».
- **Resume and share.** The construction of each exercise is saved while the student works and offered on return («Continua on eres»). «Copia l'enllaç» gives an address with the construction after `#c=`; nothing is sent to a server.
- **«Reinicia»** asks for a second click when there is work.
- **Hints** may have several steps, always three, asked for one by one: a question, the tool, the commands.
- **Menu**: Índex · Capítols · Reptes; the last two go to the last page visited.
- **Glossary** in every header: each word opens an editable, runnable example.
- **Links to [Regle i compàs](https://compas.step-quiz.net)** in the seven challenges with the same topic (1A→E1, 3C→E9, 4B→E8, 5A→E2, 5C→E11, 6A→E5, 7A→E4), in a new tab.
- **Layout.** Six font sizes (`--fs-*`: 11, 12, 14, 18, 24, 36 px). Text up to 680 px wide. From 900 px, the right 10 % of the window stays empty. On a 768 px high laptop the applet and «Comprova» fit in one screen.

## Browser data

Only `localStorage` (the keys keep the old `geocat` prefix on purpose):

| Key | Contents |
|---|---|
| `geocat_progress` | exercises and challenges passed |
| `geocat_ultim_capitol`, `geocat_ultim_repte` | last page visited |
| `geocat_construccio_<goalId>` | construction in progress |
| `ggcat_revisio_respostes`, `ggcat_revisio_avis` | review mode only; it never touches the progress |

## Tests

```
node tools/generate-pages.js --comprova
for t in test-*.js; do node "$t" || break; done
```

| Test | Checks |
|---|---|
| `generate-pages.js --comprova` | pages match their JSON and ask for the current version of CSS and JS |
| `test-validators.js` | validators against a mock of the GeoGebra API: right solutions, typical mistakes, look-alike figures; prints every sentence a student can read |
| `test-pagines.js` | internal links, zones, «Prova-ho», `_redirects`; every tool named in a text exists and is in the palette of that page |
| `test-passos.js`, `test-construccio.js` | chapter 0; saved constructions and links |
| `test-glossari.js` | an example per word, every command translatable |
| `test-revisio.js` | review mode and analyser |
| `test-debug-tester-logic.js` | the tester has data for every exercise |

None of them runs GeoGebra. With the real applet: `curs/index.html?debug=1` → «Tots», or `node tools/prova-e2e.js`, which GitHub runs weekly because a new GeoGebra version can break a challenge without any change here.

## Review mode (`?revisio=1`)

For teachers who try the site (first use: a GeoGebra congress). Same site, plus three buttons under each of the 85 activities (every applet of the chapters and every challenge): ✓ M'agrada, ✗ No funciona bé, ? Vull comentar; ✗ and ? take a comment. «Copia totes les respostes» copies a text that the teacher pastes into a Google Form. It lasts until the tab is closed or «Surt de la revisió»; the answers stay in the browser. Everything is in `curs/revisio.js`, which is not even requested without the parameter.

The form belongs to whoever organises the review and is not linked from the site. It needs one **Paràgraf** question for the text and, optionally, a short one called «Nom». Download its sheet as .xlsx (or .csv, or copy the cells) and open it in [`tools/analitzador-respostes.html`](https://ggcat.step-quiz.net/tools/analitzador-respostes): what to fix first (✗ from two teachers or more), what to confirm, what they like, topics that repeat, and what cannot be concluded yet. Everything happens in that browser. **Never commit the sheet**: the repository is public and the sheet may hold names.

## Shared files

`LICENSE`, `LLICENCIA.md` and `curs/progress.js` come from [step-quiz-commons](https://github.com/step-quiz/step-quiz-commons) (`.github/workflows/comuns.yml`, daily): do not edit them here. `footer.js` is a copy with this course's configuration, and is not synchronised: if the text changes there, copy it by hand.

<!-- atribucio-centre:inici -->

---

Material desenvolupat per **David Arso Civil** per al Departament de Matemàtiques de l'INS Miquel Tarradell.
Contingut sota CC BY-NC-SA 4.0, codi sota llicència MIT. Vegeu [`LLICENCIA.md`](LLICENCIA.md).

<!-- atribucio-centre:final -->
