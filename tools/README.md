# Ggcat — Eines de desenvolupament (`tools/`)

## `generate-pages.js` — Generador de pàgines del curs

Eina per generar HTML de capítols i reptes a partir de descripcions JSON a `tools/pages/*.json`. Permet editar en un sol lloc l'esquelet comú i canviar-lo per totes les pàgines alhora.

L'esquelet és el de les pàgines actuals de Ggcat: la capçalera (`<header class="curs-header">`)
i la barra lateral escrites a la pàgina, GeoGebra (`deployggb.js`) al `<head>`, i al final
`glossari-data.js`, `geovalidator.js`, `validators.js`, `progress.js`, `capitols.js` i el
`<script>` que pinta la barra lateral i els applets. El mateix generador és a PyCat i JSCat; només
hi canvia el bloc `PROJECTE` del principi del fitxer (l'esquelet de cada curs).

### Ús

```bash
# Genera totes les pàgines a curs/
node tools/generate-pages.js

# Genera només una (per nom del fitxer de sortida sense extensió)
node tools/generate-pages.js --only repte-3b

# Dry run: mostra què generaria sense escriure cap fitxer
node tools/generate-pages.js --dry-run

# Comprova (sense escriure res) que cada JSON produeix la pàgina que hi ha a curs/
# (GitHub ho fa a cada canvi: tests.yml)
node tools/generate-pages.js --comprova

# Canvia els directoris d'entrada/sortida
node tools/generate-pages.js --input tools/pages --out curs
```

### Format del fitxer JSON

Cada pàgina és un `tools/pages/{nom}.json` amb aquesta estructura:

```jsonc
{
  "type":  "capitol" | "repte",       // obligatori
  "num":   6,                          // capítols: el número
  "id":    "3b",                       // reptes: tema + nivell (pàgina repte-3b.html, «Repte 3B»)
  "titol": "Circumferència per dos punts",   // títol visible
  "difficulty": "facil" | "mitja" | "dificil",   // només reptes
  "lead":  "<p>Text d'introducció…</p>",              // només capítols (opcional)
  "prev":  { "url": "repte-3a.html", "label": "Repte anterior" },    // opcional (el 1A no en té)
  "next":  { "url": "repte-3c.html", "label": "Repte següent" },     // opcional; sense fletxes: les dibuixa el CSS
  "hint":  "<p>Pista HTML opcional…</p>",             // només reptes (opcional)
  "sections": [
    // Forma simple: una secció amb un h2 i body
    { "h2": "Títol", "body": "<p>HTML…</p>" },

    // Forma agrupada: una <section> amb múltiples h2s
    {
      "parts": [
        { "h2": "Objectiu",  "body": "<p>…</p>" },
        { "h2": "Simulador", "body": "<p>…</p>", "simulador": { /* veure sota */ } }
      ]
    }
  ]
}
```

### Atributs de l'applet

Dins d'una `part` o `section`, el camp `simulador` genera el `<div class="geogebra" data-*>` que
`curs/capitols.js` converteix en un applet de GeoGebra:

```jsonc
"simulador": {
  "goalId":   "repte-3b",          // per al progrés i per trobar el validador
  "commands": "A=(0,0)\nB=(4,0)",  // ordres de GeoGebra inicials (una per línia)
  "fixed":    "A,B",               // objectes que l'alumne no pot moure
  "app":      "graphing",          // només per als reptes de funcions (si no: classic)
  "tools":    "0 | 1 19 | 8",      // paleta d'eines (identificadors de GeoGebra; «|» separa grups)
  "view":     "-1 7 -1 6",         // regió visible en carregar: xmin xmax ymin ymax (opcional)
  "height":   440
}
```

`view` serveix perquè la figura no quedi tallada: la vista per defecte de GeoGebra només mostra
y entre −3.9 i 3.9. `curs/capitols.js` centra la regió i n'eixampla un dels eixos perquè tots dos
tinguin la mateixa escala (una circumferència ha de semblar una circumferència). També s'aplica
després de «Reinicia». Als capítols, que no es generen, s'escriu a mà com a `data-view="…"`; també
`data-algebra="true"`, que mostra la columna d'àlgebra a l'esquerra quan el text parla de valors.

**Els validadors no van al JSON ni a l'HTML**: són a `curs/validators.js`, al mapa `VALIDATORS`
(clau: `goalId`). Cada repte nou en necessita un, i també la seva entrada a `REPTES_DATA`
(`curs/capitols.js`). Un validador torna `true` si la construcció és correcta i, si no, una frase en
català que diu a l'alumne què li falta (secció 7.1 de `REPTES_SPECIFICATION.md`).

Un repte també pot portar `"num"` (un número) en lloc de `"id"`: és com funciona el generador a PyCat i
JSCat. La còpia de Ggcat és la que entén `"id"`, `"tools"` i `"view"`.

`prev` i `next` segueixen l'ordre de `REPTES_DATA`: quan s'afegeix un repte, cal canviar-los també als JSON
dels dos veïns i tornar-los a generar.

### Pàgines d'exemple

- `tools/pages/repte-1a.json` — repte sense ordres inicials.
- `tools/pages/repte-5a.json` — repte amb construcció inicial i objectes fixos.
- `tools/pages/repte-9a.json` — repte amb l'app `graphing`.

Hi ha un JSON per a cada repte (30), tots publicats. Què fa cada repte és a
`REPTES_SPECIFICATION.md`.

### Verificació

Després de generar:

1. `node tools/generate-pages.js --comprova` ha de dir que totes les pàgines coincideixen.
2. `node test-validators.js` prova els validadors de `curs/validators.js`.
3. Serveix el projecte amb `python3 -m http.server` i obre la pàgina al navegador (cal connexió:
   GeoGebra es carrega de geogebra.org).

### Migrar pàgines existents

L'eina **no migra automàticament** les pàgines actuals. Per passar-ne una a JSON: obre'n l'HTML,
identifica-hi el títol, les seccions (`<h2>` + contingut), el simulador (`<div class="simulador"
data-*>`) i la pista (`<details>`), i tradueix-ho a l'estructura de dalt. Després,
`--comprova` et dirà si el JSON reprodueix exactament la pàgina (no hi compten els espais ni la
indentació de l'HTML, però sí qualsevol canvi de text, d'atributs o de codi).

## `analitzador-respostes.html` — Conclusions del mode revisió

Pàgina d'un sol fitxer, sense dependències: s'obre des del web o amb doble clic. Llegeix el full de càlcul del formulari
de Google (.xlsx, .csv o cel·les enganxades) amb els textos que copien els professors en el mode revisió
(`curs/revisio.js`; el format del text és al principi d'aquell fitxer) i en fa l'informe. Com es fa servir és al README de
l'arrel.

La llista `ACTIVITATS`, al bloc `nucli`, són les activitats del web: si es canvia un capítol o un repte,
`node test-revisio.js` falla i escriu la llista que hi ha d'haver.

## `extreu-pagina.js` — De pàgina a JSON

Fa el camí invers: llegeix un repte de `curs/` i n'escriu el JSON.

```bash
node tools/extreu-pagina.js curs/repte-1a.html          # el mostra
node tools/extreu-pagina.js curs/repte-1a.html --desa   # el desa a tools/pages/repte-1a.json
```

Després, `node tools/generate-pages.js --comprova` diu si el JSON reprodueix exactament la pàgina.
Comprovat amb els 11 reptes publicats l'11/11/2026: tots surten idèntics.
