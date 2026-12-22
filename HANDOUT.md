# Ggcat — Handout for a cold-start Claude session

> Updated 2026-12-22. Audience: a Claude instance with no memory of the project. Rules of work: `CLAUDE.md`. Closed decisions and pending work: `TODO.md`. The 30 challenges: `REPTES_SPECIFICATION.md`. The generator and the analyser: `tools/README.md`. The past, only if a reason is missing: `HISTORY.md`.

Ggcat (`step-quiz/ggcat`, <https://ggcat.step-quiz.net>) is a static course (HTML + CSS + ES5-style JavaScript, comments and identifiers in Catalan) that teaches GeoGebra to secondary students: chapters 0–10 and 30 challenges, each checked by a «Comprova» button against the live GeoGebra applet, which is always loaded from `www.geogebra.org`.

## 1. How a page works

Every page of `curs/` loads, in this order: `glossari-data.js`, `glossari-exemples.js`, `geovalidator.js` (`GV`), `validators.js` (`VALIDATORS`), `progress.js`, `reptes-data.js` (`TEMES_DATA`, `REPTES_DATA`), `ordres.js`, `construccio.js` (`Construccio`), `capitols.js`, `../footer.js`, and calls `renderSidebar(num)` or `renderReptesSidebar(id)`, `renderSimuladors()`, `initSidebarToggle()`. All are classic scripts with globals. `curs/index.html` is the exception: it loads neither the validators nor `construccio.js` (no applet of its own).

`renderSimuladors()` groups the `<section data-zona="teoria|exercici|resum|objectiu|pista">` into collapsible zones, prepares step-by-step hints (`.pista-pas`) and «Ara pots fer» (`.ara-pots[data-reptes]`), and turns each `<div class="geogebra" data-…>` into a `.geogebra-wrap` that keeps its state on the element: `_ggbCfg` (parsed `data-*`), `_ggbApi`, `_inicials` (labels given by the exercise), `_ordresRebutjades`.

| Step | Function (`curs/capitols.js`) | Notes |
|---|---|---|
| Inject | `_injecta` | parameters of `GGBApplet`; `data-tools` → `customToolBar` |
| Ready | `_alCarregar` → `_construccioInicial` | perspective, axes, initial commands, fixed objects, view, labels, undo point; event `ggb-llest` |
| Any change | `_escoltaCanvis` → `_haCanviat(wrapper, tipus, nom)` | `nou`, `canvi`, `esborrat`, `desfes`, `refes`; clears a stale ✓/✗, schedules the save, event `ggb-canvi` |
| Check | `_comprova` → `superaExercici` | message, link to the next page, «El perquè» (`<template class="perque">`), progress, sidebar |
| Reset | `_demanaReinicia` → `_reinicia` | second click needed when there is work |
| Save, resume, share | `_desa`, `_recuperaConstruccio`, `_copiaEnllac` + `construccio.js` | exercises with a validator only; `#c=<code>` opens a construction; disabled with `?debug=1` |
| Size | `_midaApplet`, `_ajustaMida` | follows the container; keeps the visible region |

Chapter 0 has no validator: `curs/passos.js` listens to `ggb-canvi` and marks six steps. «Prova-ho» (`<pre data-prova="…">` in the same section as a read-only applet) becomes an editable box (`creaQuadreOrdres`, `curs/ordres.js`), the same one the glossary examples use; the initial commands of that applet are the ones in the `<pre>`, translated.

`?revisio=1` loads `curs/revisio.js` (three buttons under each activity, a text to paste into a form; the format is documented at the top of the file). `?debug=1` on `curs/index.html` loads `curs/debug-tester.js`.

Generated files, never edited by hand: `curs/repte-*.html`, `curs/reptes-data.js`, the skeleton of `curs/capitol-*.html` (everything outside `<main>`), the counters `data-recompte` and every `?v=…`. **After touching any CSS or JS, run `node tools/generate-pages.js`**, or the pages keep asking for the previous version and `--comprova` fails.

## 2. Facts about the GeoGebra applet

Checked on the live applet (last on 2026-12-22, version 5.4.936.0). The names of tools and commands in Catalan are in `REPTES_SPECIFICATION.md`, section 5.

- **Types are specific**: a circle is `circle` (not `conic`); `Polygon(A,B,C)` is `triangle`, then `quadrilateral`, `pentagon`, `hexagon`; only the rest and the regular `Polygon(A,B,n)` are `polygon`. Use `GV.names('polygon' | 'conic')`, never `getAllObjectNames('polygon' | 'conic')`.
- **`getValue()` of anything it cannot parse is 0**, not NaN. `IsOnPath` does not exist: use `GV.pointOnLine`. The value of a polygon is its area.
- **Angles are oriented**: clicked clockwise they measure 360° − α (`GV.angleIs` accepts both), and `Angle(r,s)` + `Angle(s,r)` = 360° for two lines.
- **`evalCommand` takes English command names; the input bar, Catalan ones.** `tradueixOrdreGlossari` (`curs/glossari-exemples.js`) translates. To learn a Catalan name: create the object and call `api.getCommandString(label, true)`.
- A polygon names its sides `a`, `b`, `c`… or `f`, `g`, `h`…: a later line that assigns one of these names destroys the polygon.
- `graphing` rejects `Tangent` and `Angle` with lines, and its input is a formula editor (after an exponent the cursor stays there until →). Prefer `classic`. An exercise in `graphing` keeps the left panel, where the input row and the tools are.
- With only the graphics view GeoGebra hides labels; `_posaNom` turns them on. The default view shows y ∈ [−3.9, 3.9]: give a `view` to any figure that leaves it.
- **Undo**: the history starts with the empty applet, before our commands. `setUndoPoint()` after them, plus `redo()` when an undo leaves nothing, keeps the given figure. Undo and redo notify only through `registerClientListener` (`e.type` = `'undo'`, `'redo'`).
- **Listeners** are global functions called by name; they survive `reset()` and `setXML()`. `setXML` accepts `<geogebra format version app>` with only `<construction>` inside, keeps fixed objects fixed and calls the add listener for each object.
- `setSize(w,h)` keeps the scale and the centre; the view changes a moment later.
- At load the `classic` applet takes the focus (`_evitaFocusInicial`), and on tablets it opens its virtual keyboard, which only closes with synthetic pointer events (`_tancaTeclatGeoGebra`). No parameter avoids either.
- The mouse wheel does nothing until the student clicks inside.

**If a GeoGebra update breaks the site**, `new GGBApplet(params, true)` in `_injecta` can be pinned before `inject()` with `applet.setHTML5CodebaseVersion('5.4.936.0')` (read in `deployggb.js`; never tried).

## 3. Tests

From the root of the repository; all of them run in Node without dependencies:

```
for f in $(git ls-files '*.js'); do node --check "$f" || break; done
node tools/generate-pages.js --comprova
for t in test-*.js; do node "$t" || break; done
```

They prove logic, not GeoGebra: `test-validators.js` uses a mock that knows the real object types and prints every reason a student can read. **The real proof is the browser**: `node tools/prova-e2e.js [url]` (needs `npm install --no-save playwright`) opens `curs/index.html?debug=1` and runs, on the live applet, the correct and the wrong solution of each exercise, the demos of every chapter and the glossary examples. About 20 minutes. GitHub runs it every week (`.github/workflows/e2e.yml`).

When `www.geogebra.org` is blocked in your sandbox: test the interface with Playwright and a fake `GGBApplet` served through `page.route`, and the real thing after publishing, on `https://ggcat.pages.dev` (same site, without the owner's browser cache). Say clearly which of the two you did.

To act like a student in `classic`: click the `input` inside the wrapper, type, press Enter. In `graphing` the input is `.avInputItem`, and Playwright drops accented letters there: send them as CDP key events (`Input.dispatchKeyEvent` with `text`). Type the commands of every new hint: several hints that looked right were wrong.

## 4. Recipes

- **Replace or add a challenge**: `REPTES_SPECIFICATION.md`, section 8.
- **Change a chapter**: edit `<main>` in `curs/capitol-N.html`. Each `<section>` needs a `data-zona`; each theory section ends its code with `<p class="eina">` (icon + tool name as the interface shows it + where to click). If an applet is added or removed, `node test-revisio.js` prints the new `ACTIVITATS` list for `tools/analitzador-respostes.html`.
- **Change text of a challenge**: edit `tools/pages/repte-<id>.json` and run the generator.
- **Icons of tools** (`curs/eines/*.svg`): drawn for this course, 30 × 30. Do not copy GeoGebra's.

## 5. Publishing

Cloudflare Pages publishes every commit of `main` (project `ggcat`, no build). It serves pages without `.html` (308 redirect that keeps the query), applies `_redirects` before looking for files and shows `404.html` for unknown paths. Browsers keep CSS and JS for hours: that is what `?v=…` is for.

If a change does not show up: every commit on `main` should carry a check called «Cloudflare Pages». In November 2026 the project got disconnected from GitHub for two days without any notice (`HISTORY.md`).

The owner uploads a ZIP to `_uploads/` (`CLAUDE.md`), or merges your pull request if you have Git access: never push to `main`. A ZIP cannot delete files and its `.github/` is ignored: tell him which files to delete and which workflow text to paste, with numbered steps.
