# Ggcat — Challenge specification: the 10 × 3 grid

> For an AI assistant that has to touch a challenge (`curs/repte-*.html`). It says **what each challenge asks for and accepts**, and the rules they all follow. Everything else about a challenge has a single source, which this file does not copy:
>
> | What | Where |
> |---|---|
> | Statement, initial construction, palette, view, hints, «El perquè» | `tools/pages/repte-<id>.json` |
> | Theme names | `tools/temes.json` |
> | Validator and its messages | `curs/validators.js`, key `repte-<id>` |
> | A right and a wrong solution, in GeoGebra commands | `curs/debug-tester.js`, `TEST_SOLUTIONS` |
> | Scenes for the mock | `test-validators.js` |
>
> If code and document disagree, the document is the one to fix.

## 1. The grid

| # | Theme (`tools/temes.json`) | A — Fàcil | B — Mitjà | C — Difícil |
|---|---|---|---|---|
| 1 | El triangle | `1a` Triangle equilàter | `1b` Triangle 3-4-5 | `1c` Triangle medial |
| 2 | El quadrat | `2a` Quadrat a l'origen | `2b` Quadrat per vèrtexs oposats | `2c` Duplicació del quadrat |
| 3 | La circumferència | `3a` Circumferències concèntriques | `3b` Circumferència per dos punts | `3c` Circumferència circumscrita |
| 4 | Polígons regulars | `4a` Pentàgon regular | `4b` Hexàgon inscrit | `4c` Octàgon dins d'un quadrat |
| 5 | Mediatriu i circumcentre | `5a` Mediatriu d'un segment | `5b` El circumcentre | `5c` Tales i la hipotenusa |
| 6 | Bisectriu i incentre | `6a` Bisectriu d'un angle | `6b` L'incentre | `6c` Circumferència inscrita |
| 7 | Perpendiculars i paral·leles | `7a` Perpendicular i peu | `7b` Paral·leles a distància 2 | `7c` L'ortocentre |
| 8 | Transformacions | `8a` Translació d'un triangle | `8b` Rotació de 60° | `8c` Reflexió amb lliscament |
| 9 | Funcions i corbes | `9a` Arrels de la paràbola | `9b` Paràbola i recta | `9c` Sinus i cosinus |
| 10 | Lliscadors i lloc geomètric | `10a` Polígon dinàmic | `10b` Lloc del punt mig | `10c` L'el·lipse com a lloc geomètric |

## 2. Level semantics

The level describes **how much the student has to plan** inside one theme. It is difficulty, not age or school year.

- **A — Fàcil.** Direct entry to the object of the theme: one idea, one constructive step, one main tool.
- **B — Mitjà.** The object combined with a second idea (a measurement, an intersection, an auxiliary property). A short chain of steps planned in advance.
- **C — Difícil.** The theme inside a classical theorem or a non-obvious property; several chained steps and usually a verification.

The three challenges of a theme are independent: B does not require A, and no state is shared. The palette follows the level: A offers the minimum, B adds auxiliary tools (intersection, midpoint, bisectors), C adds tools to verify (distance, area, locus).

## 3. Identifiers and progress

| Item | Value | Example |
|---|---|---|
| Cell id | theme number + level letter | `3b` |
| Page | `curs/repte-<id>.html` | `curs/repte-3b.html` |
| `goalId` = key in `VALIDATORS` = key in `geocat_progress` | `repte-<id>` | `repte-3b` |
| Label shown to the student | `Repte <ID>`, uppercase letter | `Repte 3B` |

Navigation follows the grid by theme (1A → 1B → 1C → 2A → … → 10C); 1A has no previous link and 10C goes to the course index.

Ids always end in a letter, so they never collide with the ten legacy challenges (`repte-1` … `repte-10`, retired on 2026-11-11). Four of those continue as cells: `migraProgresReptes()` (`curs/capitols.js`) copies their progress and `_redirects` sends their old address to the new one: 3 → 3A, 5 → 2A, 8 → 7A, 9 → 5B. A success is never unset.

## 4. Texts

- Catalan, short sentences, for a student of 12 to 16. State every given coordinate; put in bold what must be built.
- **Hint**: tool first, command second, both with the exact names of section 5. The array form gives three steps: a question that orients, the tool, the commands. Every object a command refers to must have been named by a previous command of the same hint.
- **«El perquè»**: one or two sentences with the reason behind the construction, shown after the ✓. It also answers any question asked in the statement.
- The seven challenges that also exist in [Regle i compàs](https://compas.step-quiz.net) end their statement with `<p class="altre-web">` and a link to `https://compas.step-quiz.net/#E<n>`: 1A → E1, 3C → E9, 4B → E8, 5A → E2, 5C → E11, 6A → E5, 7A → E4.

## 5. Tool palettes and names

`simulador.tools` in the JSON becomes `data-tools` and then the applet parameter `customToolBar`: tool ids separated by spaces, `|` starts a new group. Every palette starts with `0` (Move).

Tool ids ([toolbar reference](https://geogebra.github.io/docs/reference/en/Toolbar/)):

| ID | Tool | ID | Tool | ID | Tool |
|---|---|---|---|---|---|
| 0 | Move | 11 | Circle through 3 points | 32 | Rotate around point |
| 1 | Point | 13 | Tangents | 33 | Dilate from point |
| 2 | Line | 15 | Segment | 34 | Circle: centre and radius |
| 3 | Parallel line | 16 | Polygon | 36 | Angle |
| 4 | Perpendicular line | 18 | Ray | 38 | Distance or length |
| 5 | Intersect | 19 | Midpoint or centre | 47 | Locus |
| 7 | Vector | 25 | Slider | 49 | Area |
| 8 | Perpendicular bisector | 29 | Reflect about point | 51 | Regular polygon |
| 9 | Angle bisector | 30 | Reflect about line | 501 | Point on object |
| 10 | Circle: centre and point | 31 | Translate by vector |  |  |

**Catalan names**, as the live applet shows them with `language: 'ca'`. Hints, chapters and validator messages must use exactly these; `test-pagines.js` holds the same table and checks them:

| ID | Eina | ID | Eina | ID | Eina |
|---|---|---|---|---|---|
| 0 | Mou | 11 | Circumferència que passa per tres punts | 32 | Rotació al voltant d'un punt |
| 1 | Punt | 13 | Tangents | 33 | Homotècia |
| 2 | Recta | 15 | Segment | 34 | Circumferència: Centre i Radi |
| 3 | Recta paral·lela | 16 | Polígon | 36 | Angle |
| 4 | Recta perpendicular | 18 | Semirecta | 38 | Longitud, perímetre o distància |
| 5 | Intersecció | 19 | Punt mitjà o centre | 47 | Lloc geomètric |
| 7 | Vector entre dos punts | 25 | Punt lliscant | 49 | Àrea |
| 8 | Mediatriu | 29 | Simetria central | 51 | Polígon regular |
| 9 | Bisectriu | 30 | Simetria axial | 501 | Punt en un objecte |
| 10 | Circumferència donats el centre i un punt per on passa | 31 | Translació segons un vector |  |  |

Commands (English → Catalan). In the input bar the student types the Catalan name; `evalCommand` (tester, `data-commands`) takes the English one.

| English | Catalan | English | Catalan |
|---|---|---|---|
| `Polygon(A,B,C)`, `Polygon(A,B,n)` | `Polígon` (there is no `PolígonRegular`) | `Translate` | `Translació` |
| `Midpoint` | `PuntMitjà` | `Rotate` | `Rotació` |
| `Slider(min,max,step)` | `PuntLliscant` | `Reflect` (line or point) | `Simetria` |
| `Intersect` | `Intersecció` | `Dilate` | `Homotècia` |
| `Circle` | `Circumferència` | `Angle` | `Angle` |
| `PerpendicularBisector` | `Mediatriu` | `Distance` | `Distància` |
| `AngleBisector` | `Bisectriu` | `Area` | `Àrea` |
| `PerpendicularLine(P,l)` | `Perpendicular` | `Length` | `Longitud` |
| `Line(A,B)`, `Line(P,l)` (parallel) | `Recta` | `Perimeter` | `Perímetre` |
| `Segment` | `Segment` | `Tangent` | `Tangent` |
| `Ray` | `Semirecta` | `Root` | `Arrel` |
| `Vector` | `Vector` | `Center`, `Radius` | `Centre`, `Radi` |
| `Point(path)` | `Punt` | `Incircle` | `CircumferènciaInscrita` |
| `xAxis`, `yAxis` | `EixX`, `EixY` | `Ellipse` | `El·lipse` |
| `Locus` | `LlocGeomètric` | `Sequence` | `Seqüència` |
| `Function(f,a,b)` | `Funció` | `Circle(A,B,C)` (circumscribed) | `Circumferència(A,B,C)` |

Order of arguments: `Rotació(obj, angle, centre)`, `Homotècia(obj, raó, centre)`, `Perpendicular(punt, recta)`, `Recta(punt, recta)` for the parallel. There is no `Punt(x,y)`: an unnamed point is typed as `(x,y)`.

The palette guides the student; it is not a security boundary, because every applet that is not read-only also has the input bar. Therefore:

- Every hint describes the **tool route first** and gives the command as an alternative.
- **9A, 9B and 9C need the input bar**: a function can only be defined by typing. Every other cell can be solved with its palette alone.
- `customToolBar` also works in the `graphing` app, where the palette is in the «Eines» tab. That app rejects `Tangent` and `Angle` with lines: that is why 9C runs in `classic`.
- In the formula editor of `graphing`, after an exponent the cursor stays in it until the student presses →: say so in the hint.

## 6. Validators

### 6.1 Contract

Validators are entries of the `VALIDATORS` map in `curs/validators.js`, keyed by `goalId`:

```js
'repte-3b': function(api, GV) { /* return true (pass) or a reason (fail) */ },
```

- `api` is the live applet; `GV` is the helper library of `curs/geovalidator.js`. While a validator runs, `window.ggbApplet === api`, so `GV` helpers read the right applet.
- Validate the **final state** only. Never rely on labels the student chose: iterate with `getAllObjectNames(type)` and test properties. Labels of pre-built objects (`data-commands`) may be used and should be excluded when looking for the student's objects.
- A validator returns `true` when the construction is correct. Otherwise it returns a **reason**: one short Catalan sentence that says what is missing or wrong, which the page shows after «✗ Encara no és correcte.». Never return `false`: the student would only read «Revisa la construcció.».
- Check the conditions in the order the student builds the construction (first the given points, then the auxiliary objects, then the final object), so that the reason is the next thing to do. A reason never gives away a value the student is asked to find (a circumcentre, an intersection, an area to discover). Changing the order of the checks never changes the pass condition, which is their conjunction.
- A validator must return a reason on the initial state (only `data-commands` executed).
- Validators do not modify the construction. The exceptions are `repte-10a` and `cap-10-ex`, which move sliders and put them back (`cap-10-ex` through `GV.sliderMoves`).

### 6.2 Tolerances

| Quantity | Tolerance |
|---|---|
| Coordinates, lengths, radii | `GV.tol` = 0.15 |
| Images of transformations, centres with irrational coordinates | 0.2 |
| Areas | 0.3 (0.4–0.5 where stated) |
| Angles | 1.5° |
| Angles, orientation | accept α and 360° − α: `GV.angleIs` |
| Point on a line | `GV.pointOnLine`: `Distance(P,l)` < 0.01 (`IsOnPath` does not exist) |
| `ArePerpendicular`, `AreParallel` | GeoGebra's own; compare the result with `=== 1` |

### 6.3 Helpers (`curs/geovalidator.js`)

Read the file: each helper is documented there. Use them instead of the raw API for three things that were once bugs:

- **Object lists**: `GV.names('polygon')` and `GV.names('conic')`, never `api.getAllObjectNames('polygon' | 'conic')`, because the applet uses the specific type (`triangle`, `circle`…).
- **Incidence**: `GV.pointOnLine(P, l)`. `IsOnPath` does not exist, and an expression the applet cannot parse evaluates to 0.
- **Angles**: `GV.angleIs(a, deg)`, which accepts both orientations.

Ask yourself what else would pass: a look-alike figure (a rhombus for a square, an octagon for a hexagon) needs its own condition and its own scene in the tests.

## 7. Pass condition of each cell

Checked by the validator in construction order; the order never changes the result.

### Theme 1 — El triangle

*Building triangles with prescribed properties; the polygon as a complete object.*

#### 1A — `repte-1a` · Triangle equilàter

- at least one polygon exists;
- points at (0, 0) and (4, 0);
- a point at (2, 2√3) or (2, −2√3) (2√3 ≈ 3.464);
- at least 3 segments of length 4.

#### 1B — `repte-1b` · Triangle 3-4-5

- at least one polygon exists;
- points at (0, 0), (4, 0) and (0, 3);
- at least one segment of length 5.

**Notes:**

- The measuring step is not enforced: `Polygon` already creates the three sides as segments, so the validator cannot tell whether the Distance tool was used.

#### 1C — `repte-1c` · Triangle medial

- points (other than A, B, C) at the three midpoints (4, 0), (5, 3) and (1, 3);
- a polygon other than `t` with area 6 ± 0.3 (Area(t) = 24).

### Theme 2 — El quadrat

*The square as a tightly constrained regular polygon; side versus diagonal.*

#### 2A — `repte-2a` · Quadrat a l'origen

- points at (0, 0) and (3, 0), and at (0, 3) and (3, 3) or at (0, −3) and (3, −3): without them a rhombus of side 3 would pass;
- at least 4 segments of length 3;
- a polygon with area 9 ± 0.3.

#### 2B — `repte-2b` · Quadrat per vèrtexs oposats

- points (other than A, C) at (5, 0) and (0, 5): two opposite vertices determine the square;
- a polygon with area 25 ± 0.3.

#### 2C — `repte-2c` · Duplicació del quadrat

- a polygon other than `q` with area 8 ± 0.3;
- at least 4 segments of length 2√2 ≈ 2.828 (a quadrilateral with four sides s and area s² is a square).

### Theme 3 — La circumferència

*Equivalent ways of fixing a circle: centre + radius, centre + point, three points.*

#### 3A — `repte-3a` · Circumferències concèntriques

- a circle centred at the origin with radius 2;
- a circle centred at the origin with radius 4.

#### 3B — `repte-3b` · Circumferència per dos punts

- some circle whose centre has x = 0 ± 0.15 and that passes through A and B (radius = √(9 + cy²) ± 0.15).

**Notes:**

- There are infinitely many solutions, one per centre (0, cy); the centre at the origin (radius 3) is accepted.

#### 3C — `repte-3c` · Circumferència circumscrita

- a point (other than A, B, C) at the circumcentre (0, 7/8) = (0, 0.875);
- a circle that passes within 0.15 of the three vertices (circumradius 25/8 = 3.125).

**Notes:**

- Tool 11 (circle through three points) is deliberately left out of the palette and the circumcentre must exist as a point, so that the construction goes through the perpendicular bisectors. Typing `Circumferència(A,B,C)` is accepted only if the centre is also marked.

### Theme 4 — Polígons regulars

*The regular polygon as a primitive; its relation to the circumscribed circle.*

#### 4A — `repte-4a` · Pentàgon regular

- points at (0, 0) and (2, 0);
- at least 5 segments of length 2;
- a polygon with area 6.882 ± 0.3 (regular pentagon of side 2: √(5(5 + 2√5)) ≈ 6.882; a square gives 4, a hexagon 10.39).

#### 4B — `repte-4b` · Hexàgon inscrit

- at least 6 points (other than O) at distance 3 ± 0.15 from the origin;
- a polygon with area 27√3/2 ≈ 23.383 ± 0.5 (among the hexagons inscribed in a circle the regular one has the largest area, so the area test rejects irregular ones).

#### 4C — `repte-4c` · Octàgon dins d'un quadrat

- points (other than P, Q, R, S) at the 8 vertices (±k, ±2) and (±2, ±k), with k = 2√2 − 2 ≈ 0.828;
- a polygon other than `q` with area 32(√2 − 1) ≈ 13.255 ± 0.4.

**Notes:**

- Geometry: the corner cut is 4 − 2√2 ≈ 1.172, the octagon side is 4(√2 − 1) ≈ 1.657 and its circumradius is 2/cos(π/8) ≈ 2.165. A circle centred at a corner through the centre of the square has radius 2√2, hence meets the two adjacent sides exactly at the octagon vertices.

### Theme 5 — Mediatriu i circumcentre

*The locus of points equidistant from two given points.*

#### 5A — `repte-5a` · Mediatriu d'un segment

- a line that is the perpendicular bisector of AB (through `Midpoint(A,B)` and perpendicular to AB);
- a point (other than A, B) at (1, 0).

#### 5B — `repte-5b` · El circumcentre

- a point (other than A, B, C) equidistant from the three vertices within 0.2, i.e. at the circumcentre (3, 1.7).

#### 5C — `repte-5c` · Tales i la hipotenusa

- at least 2 lines that are perpendicular bisectors of sides of the triangle;
- a point (other than A, B, C) at (3, 2), the midpoint of the hypotenuse AB;
- a circle centred at (3, 2) ± 0.15 through the three vertices (radius √13 ≈ 3.606).

### Theme 6 — Bisectriu i incentre

*The locus of points equidistant from two lines.*

#### 6A — `repte-6a` · Bisectriu d'un angle

- a line through O and through `Midpoint(A,B)`. Since |OA| = |OB| = 4, the triangle OAB is isosceles and the bisector of the angle at O is the line through O and the midpoint of AB (slope tan 22.5° ≈ 0.414).

**Notes:**

- `B` is placed at distance 4 from O (not on a grid node) precisely so that the validator can use `Midpoint(A,B)`. The rays f and g cannot satisfy the test: neither passes through that midpoint.

#### 6B — `repte-6b` · L'incentre

- at least 2 lines exist;
- a point (other than A, B, C) at the incentre ≈ (3.449, 2.132), tolerance 0.2. The incentre is computed in the validator as (a·A + b·B + c·C)/(a + b + c) with a = |BC| = √61, b = |CA| = √45, c = |AB| = 8.

#### 6C — `repte-6c` · Circumferència inscrita

- a point (other than A, B, C) at the incentre (3, 2);
- a circle with centre (3, 2) ± 0.15 and radius 2 ± 0.15.

**Notes:**

- The triangle is a 13-14-15 triangle scaled by 1/2 (sides 6.5, 7, 7.5; area 21; semiperimeter 10.5), chosen so that the incentre (3, 2) and the inradius 2 are integers.

### Theme 7 — Perpendiculars i paral·leles

*Angle relations between lines; objects derived from incidence or angle conditions.*

#### 7A — `repte-7a` · Perpendicular i peu

- some line other than `f` exists;
- a point (other than P) at the foot of the perpendicular, (64/17, 16/17) ≈ (3.765, 0.941), tolerance 0.2.

#### 7B — `repte-7b` · Paral·leles a distància 2

- a line other than `f`, parallel to `f`, passing within 0.15 of (−1.2, 1.6);
- a line other than `f`, parallel to `f`, passing within 0.15 of (1.2, −1.6).

**Notes:**

- f has direction (4, 3) and unit normal (−3/5, 4/5); the two test points are O ± 2·normal.

#### 7C — `repte-7c` · L'ortocentre

- at least 2 lines that are altitudes (perpendicular to a side and through the opposite vertex);
- a point (other than A, B, C) at the orthocentre (3, 2.5), tolerance 0.2.

### Theme 8 — Transformacions

*Plane isometries and what they preserve.*

#### 8A — `repte-8a` · Translació d'un triangle

- points (other than A, B, C) at the images A' = (4, 2), B' = (7, 2), C' = (5, 5), tolerance 0.2;
- a polygon other than `t` with area 4.5 ± 0.3.

#### 8B — `repte-8b` · Rotació de 60°

- points (other than O, A, B, C) at the images A' = (1, √3) ≈ (1, 1.732), B' = (2.5, 2.5√3) ≈ (2.5, 4.330), C' = (2.5 − √3, 2.5√3 + 1) ≈ (0.768, 5.330), tolerance 0.2;
- a polygon other than `t` with area 3 ± 0.3.

**Notes:**

- The area-measuring step is not enforced (the value of a polygon object is already its area).

#### 8C — `repte-8c` · Reflexió amb lliscament

- points (other than A, B, C) at the first glide image (2, 3), (2, 5), (4, 5), tolerance 0.2;
- points (other than A, B, C) at the second glide image (5, 4), (7, 4), (7, 6) = t + (4, 4), tolerance 0.2;
- at least 2 polygons other than `t` with area 2 ± 0.3.

**Notes:**

- Why it works: the reflection and the translation commute because v is parallel to the axis, and the reflection has order 2, so g∘g is the translation by 2v.

### Theme 9 — Funcions i corbes

*The curve as a geometric object; intersections as points.*

#### 9A — `repte-9a` · Arrels de la paràbola

- a function with f(0) = −4, f(1) = −3 and f(2) = 0 (± 0.15);
- points at (2, 0) and (−2, 0).

#### 9B — `repte-9b` · Paràbola i recta

- a function with f(−1) = 1, f(1) = 1 and f(2) = 4 (± 0.15);
- either a function with g(0) = 2 and g(1) = 3, or any object of type `line` (a student may type `y = x + 2`);
- points at (2, 4) and (−1, 1).

#### 9C — `repte-9c` · Sinus i cosinus

- a function with value 0 at 0 and 1 at π/2 (sine) and a function with value 1 at 0 and 0 at π/2 (cosine), ± 0.15;
- at least 2 distinct points (x more than 0.5 apart) with |sin x − cos x| < 0.15 and |y − sin x| < 0.15;
- an angle object measuring 70.53° or one of its companions 109.47°, 250.53°, 289.47° (± 1.5°). At x = π/4 the tangent slopes are ±√2/2, so the angle between the tangents is 2·arctan(√2/2) ≈ 70.53°; which of the four values GeoGebra reports depends on the orientation of the two lines.

**Notes:**

- **Why `classic`:** in the `graphing` app GeoGebra rejects the commands `Tangent` and `Angle` (`evalCommand` returns false for `Tangent(P,f)`, `Tangent(pi/4,g)`, `Angle(l,k)` with two lines, and for `Tangent` to a circle); the cell could not be solved there. In `classic` they work, and functions are typed in the input bar at the bottom. With the hint's commands GeoGebra reports the angle as 289.47°, one of the accepted companions.

### Theme 10 — Lliscadors i lloc geomètric

*Parametric constructions; the locus traced by a dependent point.*

#### 10A — `repte-10a` · Polígon dinàmic

- at least one polygon and one slider exist;
- dynamic test: for some slider, setting it to 3, 5 and 8 makes the largest polygon area strictly grow (by more than 5 % each step). A regular n-gon grows with n both for a fixed side and for a fixed circumradius. The slider is restored to its original value afterwards.

**Notes:**

- The only challenge whose validator changes the construction (`api.setValue`).

#### 10B — `repte-10b` · Lloc del punt mig

- an object of type locus exists;
- there are two points P and M (other than O, Q) such that P is at distance 3 ± 0.15 from the origin and M is within 0.15 of the midpoint of P and Q.

**Notes:**

- The locus is the circle of radius 1.5 centred at (3, 1): the image of c under the homothety of centre Q and ratio 1/2.
- A slider is not required: the point on the circle can be dragged directly, which is the route available with tools only. Driving P with a slider (`Point(c, t)`) is also accepted.

#### 10C — `repte-10c` · L'el·lipse com a lloc geomètric

- at least one slider exists;
- an object of type locus exists;
- a point (other than the foci) whose distances to (−3, 0) and (3, 0) add up to 10 ± 0.15.

**Notes:**

- The curve is x²/25 + y²/16 = 1 (semi-axes 5 and 4). The slider must stay within [2, 8] for the two circles to meet.
- The result is a locus object, not a conic, so the validator cannot read semi-axes; it checks the defining property on the generating point instead.

## 8. Checklist for a new or replaced challenge

1. Write `tools/pages/repte-<id>.json` (format: `tools/README.md`).
2. Add the validator to `curs/validators.js` (section 6).
3. Add scenes to `test-validators.js`: right solution, initial state, wrong solution, look-alike figure. The test prints every reason: proofread them.
4. Add `TEST_SOLUTIONS['repte-<id>']` to `curs/debug-tester.js`, with English command names.
5. Run `node tools/generate-pages.js`, `node test-revisio.js` (it prints the new `ACTIVITATS` list for the analyser if the title changed) and the rest of the tests.
6. In a browser with the real applet: run its test in `curs/index.html?debug=1` and **type the commands of the hint, in Catalan, into the input bar**, then «Comprova». Several hints that looked right were wrong.
7. Update section 7 of this file.
