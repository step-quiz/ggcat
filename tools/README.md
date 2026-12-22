# Ggcat — Development tools (`tools/`)

| File | Role |
|---|---|
| `generate-pages.js` | generates the challenges and everything that can be derived from them |
| `pages/*.json`, `temes.json` | the only source of each challenge and of the theme names |
| `prova-e2e.js` | runs every end-to-end test on the real GeoGebra, unattended |
| `analitzador-respostes.html` | reads the answers of review mode and draws conclusions |

## `generate-pages.js`

```bash
node tools/generate-pages.js                    # generate everything
node tools/generate-pages.js --comprova         # write nothing; fail if anything is out of date
node tools/generate-pages.js --only repte-3b    # of the pages, only this one
node tools/generate-pages.js --dry-run          # write nothing; show the start of each file
```

**Run it after touching a JSON, a CSS or a JS.** Output:

| File | What it writes |
|---|---|
| `curs/repte-<id>.html` | the whole page. Difficulty comes from the letter; previous and next, from the order of the grid |
| `curs/reptes-data.js` | `TEMES_DATA`, `REPTES_DATA`: sidebar, index, tester, tests |
| `curs/capitol-*.html` | everything but the contents: `<head>`, header, scripts. What is between `<main>` and `</main>` is hand-written and kept. Number and title are read from `<title>` |
| `index.html`, `404.html`, `curs/index.html`, `curs/edit.html` | counters (`data-recompte="capitols"` or `"reptes"`) and version |
| every page | `?v=…` on the address of each local CSS and JS |

**Version.** Browsers keep CSS and JS for hours; after an upload a returning visitor would get new pages with old files. `?v=…` is a hash of the contents of all of them: when one changes, so does the address. `progress.js` is left out because it is synchronised from step-quiz-commons without running the generator.

### A challenge (`pages/repte-<id>.json`)

```jsonc
{
  "type": "repte",
  "id": "5b",                              // theme + level; the file must be repte-5b.json
  "titol": "El circumcentre",
  "sections": [
    { "zona": "objectiu", "body": "<p>…</p>" },
    { "zona": "exercici", "body": "<p>…</p>", "simulador": { /* below */ } }
  ],
  "hint": "<p>…</p>",                      // or an array: steps the student asks for one by one
  "perque": "<p>…</p>"                     // «El perquè», shown after the ✓
}
```

```jsonc
"simulador": {                     // the applet
  "goalId":   "repte-5b",          // progress and validator
  "commands": "A=(0,0)\nB=(6,0)",  // initial commands, one per line, English names
  "fixed":    "A,B",               // objects the student cannot move
  "app":      "graphing",          // functions only (default: classic)
  "tools":    "0 | 1 19 5 | 8",    // palette: GeoGebra tool numbers; «|» separates groups
  "view":     "-1 7 -1 6",         // region that must be visible: xmin xmax ymin ymax
  "height":   440
}
```

`view` is needed when the figure leaves GeoGebra's default view, which only shows y ∈ [−3.9, 3.9]; both axes always keep the same scale. Numbers and Catalan names of the tools: `REPTES_SPECIFICATION.md`, section 5. The validator is not in the JSON but in `curs/validators.js`. Steps for a new challenge: the same document, section 8.

### The other courses

PyCat and JSCat carry an older copy of this generator. In theory only the `PROJECTE` block differs, but this copy is ahead: ids with a letter, zones, data file, version. A challenge may also carry `"num"` instead of `"id"`, as in those courses. Moving it to step-quiz-commons is item A6 of `TODO.md`.

## `prova-e2e.js`

```bash
npm install --no-save playwright && npx playwright install chromium    # first time only
node tools/prova-e2e.js                           # the published site
node tools/prova-e2e.js http://localhost:8000/    # a copy served with python3 -m http.server
```

Opens `curs/index.html?debug=1`, presses «Tots», then runs the glossary examples. About 20 minutes. Whatever fails is tried once more; if it fails again, the exit code is 1 and the output says which test and what was expected. It prints the GeoGebra version: if a new one breaks something, the version of the last good run is the one to pin (`HANDOUT.md`, section 2). GitHub runs it weekly and on demand (Actions → «Proves amb GeoGebra» → Run workflow).

## `analitzador-respostes.html`

One self-contained page: opens from the site or with a double click. Reads the sheet of the Google Form (.xlsx, .csv or pasted cells) with the texts copied by the teachers in review mode (`curs/revisio.js`, which documents the format at the top) and writes the report. How it is used: root `README.md`.

`ACTIVITATS` and `CAPITOLS`, in the `nucli` script, must match the site: `node test-revisio.js` fails and prints the right list when they do not.
