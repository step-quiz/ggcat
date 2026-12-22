# Ggcat — What is closed and what is pending

> For an AI assistant that continues the project from a cold start. Talk to the owner in Catalan (`CLAUDE.md`). How the site works is in `HANDOUT.md`; what each challenge is, in `REPTES_SPECIFICATION.md`; how it got here, in `HISTORY.md` (not needed to work).

## 1. Invariants

- **Zero install.** Static HTML, CSS and JavaScript, no build step and no server. The generator (`tools/generate-pages.js`) runs on the developer's side and its output is committed.
- **Catalan** for every text the student sees.
- **Local data only.** Nothing leaves the browser. Keys of `localStorage`: `geocat_progress` (shared file `curs/progress.js`), `geocat_ultim_capitol`, `geocat_ultim_repte`, `geocat_construccio_<goalId>`; review mode: `ggcat_revisio_respostes`, `ggcat_revisio_avis`. The `geocat` prefix stays although the site is called Ggcat since 2026-11-12: renaming it would wipe every student's progress.
- **Automatic feedback** ✓ / ✗ through «Comprova» (chapter 0 marks its steps by itself). Validators live only in `curs/validators.js`.
- **Shared files are read-only here**: `LICENSE`, `LLICENCIA.md`, `curs/progress.js` are overwritten daily from `step-quiz-commons`.
- **No personal data in the repository** (it is public): never commit a sheet of answers from review mode. The owner never puts links to his own Google Forms in a project: do not add one.

## 2. Closed decisions

Taken by the owner. Do not propose them again unless he brings them up.

| Topic | Decision |
|---|---|
| Challenges | A grid of 10 themes × 3 levels. The levels are difficulty, not age. Navigation by theme: 1A → 1B → 1C → 2A → … |
| Links | No «Repassa el capítol N» link on the challenges. The opposite way exists: «Ara pots fer» at the end of a chapter, at most four |
| Page | No fixed band repeating the objective. Six font sizes and no other (11, 12, 14, 18, 24, 36 px; text 14). The right 10 % of the window stays empty from 900 px up |
| Landing page | Trimmed: logo, one sentence, two counters, one button. Light theme only |
| Tasks | «Measure it» steps are not enforced (1B, 8B). 7A accepts any second line plus the foot point |
| Scope | No free-play applet. No certificate and no selector of the course family |
| 2026-12-22 | **No** to: releasing the vertices after the ✓ and inviting the student to drag them (P7); a page for teachers with a table of courses and contents (P9); a sentence-by-sentence rewrite for 12-year-olds (P10) |

He also said that a student with a thousand options gets lost and misses the big picture: when adding anything, prefer few choices.

## 3. Pending

Approved, and postponed by agreement:

- [ ] **A2 — Split `curs/capitols.js`** into data, sidebar, applets and glossary, with no change of behaviour. After the GeoGebra congress.
- [ ] **A6 — One generator for the family.** PyCat and JSCat have older copies of `tools/generate-pages.js`: move it to `step-quiz-commons`, with each course's `PROJECTE` block apart. When one of those courses needs a change.

To be decided by the owner:

- [ ] **Hints in three steps** (P6): done for theme 5 as a sample. If he likes it, the other 27 challenges.
- [ ] **«Prova-ho»** (P3): done in chapters 3 and 5 as a sample. If he likes it, the other chapters.
- [ ] **Title of chapter 1**: «Benvingut a GeoGebra» reads oddly after chapter 0. Proposed: «El pla i els punts».

Never checked, because it needs a device nobody has tried yet:

- [ ] A real school tablet: the virtual keyboard (`_tancaTeclatGeoGebra`) and turning the device (`_ajustaMida`). Both were only tried in a desktop browser.
