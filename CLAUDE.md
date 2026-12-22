# CLAUDE.md — ggcat

<!-- regles-comunes:inici -->
## Regles comunes de Step Quiz

*Aquest bloc és igual a tots els repositoris de `step-quiz`. Les regles específiques d'aquest
repositori, si n'hi ha més avall, manen sobre aquestes quan diuen una altra cosa.*

- **Llengua.** Parla amb l'usuari en català. Tot el que veu l'alumnat, també en català.
- **L'usuari.** David, llicenciat en Matemàtiques i professor d'ESO i Batxillerat a Catalunya.
  Programa en C i dissenya algorismes; d'HTML, CSS, JS, Git, GitHub, Codespaces i LaTeX en sap
  el que cal per fer-los servir, no més. Quan hagi de fer alguna cosa (pull, push, commit, pujar
  un ZIP, compilar…), dona-li els passos numerats, amb les ordres o els textos per copiar i
  enganxar, i explica què fa cada pas.
- **ZIP.** Els ZIP que lliuris, l'usuari els puja a `_uploads/` (GitHub → `_uploads/` →
  *Add file* → *Upload files*), i el workflow `unzip-upload.yml` els descomprimeix a l'arrel i en
  fa commit. Per tant, les rutes de dins del ZIP comencen a l'arrel del repositori (`js/app.js`,
  no `projecte/js/app.js`): cap carpeta que ho contingui tot. El que hi hagi a `.github/` s'ignora;
  els workflows es canvien des del web de GitHub.
- **Publicació.** Els webs es publiquen amb Cloudflare Pages a cada commit de `main`. Cap missatge
  de commit pot portar `[skip ci]`, `[ci skip]` ni `[cf-pages-skip]`, tampoc els dels workflows
  que desen fitxers generats: Cloudflare no publicaria aquell commit.
- **Webs estàtiques.** HTML, CSS i JavaScript sense compilació ni servidor, si aquest repositori
  no diu el contrari. Cap dada personal de l'alumnat en un repositori públic.
- **Documentació.** Si canvies el comportament, posa al dia el README i els documents que el
  descriuen en el mateix commit. Si el codi i un document no coincideixen, el que s'ha
  d'arreglar és el document.
- **Proves.** Abans de lliurar res, passa les proves del repositori i digues-ne el resultat.
<!-- regles-comunes:fi -->

## Aquest repositori

**Ggcat**, a GeoGebra course in Catalan. Read, in this order:

- [`README.md`](README.md): map of the repository, behaviour, tests.
- [`HANDOUT.md`](HANDOUT.md): how the site works inside, facts about the GeoGebra applet, how to test it.
- [`TODO.md`](TODO.md): invariants, decisions the owner has closed, pending work.
- [`REPTES_SPECIFICATION.md`](REPTES_SPECIFICATION.md): only to touch a challenge.
- [`tools/README.md`](tools/README.md): the generator and the format of a challenge.

[`HISTORY.md`](HISTORY.md) is the record of finished work: not needed.

Rules of this repository:

- After touching a JSON of `tools/pages/`, a CSS or a JS: `node tools/generate-pages.js`. Never edit `curs/repte-*.html` or
  `curs/reptes-data.js` by hand.
- When the look or the behaviour changes, update `README.md`, `HANDOUT.md` and, if it applies, `TODO.md`, and add a block to
  `HISTORY.md`, in the same delivery. Every `.md` is written in English for an AI reader.
- The student is 12 to 16 years old: short sentences, and few options at a time.
- The owner never puts links to his own forms in a project.

Tests (from the root):

```
node tools/generate-pages.js --comprova
for t in test-*.js; do node "$t" || break; done
```

With the real GeoGebra: `node tools/prova-e2e.js` (`HANDOUT.md`, section 3).
