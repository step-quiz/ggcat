#!/usr/bin/env node
// ════════════════════════════════════════════════════════
// tools/generate-pages.js — Generador de pàgines del curs
//
// Llegeix descripcions de pàgines en JSON (tools/pages/*.json) i genera els
// fitxers HTML corresponents a curs/*.html, amb l'esquelet que fa servir
// aquest curs (bloc PROJECTE, a sota).
//
// Ús:
//   node tools/generate-pages.js                    # genera tot a curs/
//   node tools/generate-pages.js --only repte-3b    # només una pàgina
//   node tools/generate-pages.js --dry-run          # no escriu, només mostra
//   node tools/generate-pages.js --comprova         # no escriu: diu si tot el que genera
//                                                   # és igual que el que hi ha
//   node tools/generate-pages.js --out /tmp/        # canvia el directori de sortida
//   node tools/generate-pages.js --input other/     # canvia el directori d'entrada
//
// El mateix fitxer és a PyCat, JSCat i Ggcat: només hi canvia el bloc PROJECTE
// (i, a Ggcat, el que genera el simulador, que és un applet de GeoGebra).
// Des de l'11/11/2026 la còpia de Ggcat va per davant de les altres: un repte
// es pot identificar amb "id" (tema + nivell: "3b" → repte-3b.html, «Repte 3B»)
// en lloc de "num". Amb "num" tot funciona com abans, de manera que aquest
// fitxer es pot copiar als altres cursos canviant-hi només el bloc PROJECTE.
//
// Des del 22/12/2026, a Ggcat el JSON és l'única font de cada repte. D'aquí surten:
//   · curs/repte-<id>.html: la dificultat i els enllaços d'anterior i següent es
//     dedueixen de l'identificador i de l'ordre de la graella;
//   · curs/reptes-data.js: TEMES_DATA (tools/temes.json) i REPTES_DATA, que fan servir
//     la barra lateral, l'índex, el provador i les proves;
//   · l'esquelet dels capítols (el <head>, la capçalera i els scripts). El contingut,
//     de <main> a </main>, s'escriu a mà a curs/capitol-*.html i no es toca;
//   · el nombre de capítols i de reptes de la portada (data-recompte, a index.html);
//   · la versió (?v=…) dels CSS i JS que demana cada pàgina.
// El format del JSON és a tools/README.md.
// ════════════════════════════════════════════════════════

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ── Què té de propi aquest curs ─────────────────────────
const PROJECTE = {
  nom: 'Ggcat',
  web: 'https://ggcat.step-quiz.net/',   // per a les dades de compartir (Open Graph), que volen adreces senceres
  // Fitxer de curs/ amb TEMES_DATA i REPTES_DATA (null: la llista s'escriu a mà a capitols.js)
  dades: 'reptes-data.js',
  // Capítols amb el contingut fet a mà: el generador en refà l'esquelet (null: no en toca cap)
  capitols: /^capitol-\d+\.html$/,
  // Pàgines fetes a mà on el generador només posa la versió dels CSS i JS i els comptadors
  // <… data-recompte="capitols|reptes">N</…>
  paginesAMa: ['index.html', '404.html', 'curs/index.html', 'curs/edit.html'],
  // CSS i JS que compten per a la versió. progress.js no: és un fitxer comú, i es posa al
  // dia sol (comuns.yml) sense passar pel generador. null: les adreces no porten versió.
  versiona: ['style.css', 'footer.js', 'fonts/space-mono.css', /^curs\/(?!progress\.js$)[^/]+\.(js|css)$/],
  // 'injectat': <body data-pagina data-num> i només el <main>; capitols.js hi
  //             afegeix la capçalera i la barra lateral (initCursPage).
  // 'complet':  la pàgina porta escrites la capçalera i la barra lateral.
  esquelet: 'complet',
  // Línies de <head> abans del full d'estils: descripció, dades per compartir l'enllaç,
  // icona i lletra
  headAbans: page => [
    `<meta name="description" content="${escAttr(descripcio(page))}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${escAttr(nomPagina(page) + ' — ' + page.titol)} | Ggcat">`,
    `<meta property="og:description" content="${escAttr(descripcio(page))}">`,
    `<meta property="og:image" content="${PROJECTE.web}compartir.png">`,
    '<link rel="icon" href="../favicon.svg" type="image/svg+xml">',
    '<link rel="stylesheet" href="../fonts/space-mono.css">',
  ],
  headExtra: ['<script src="https://www.geogebra.org/apps/deployggb.js"></script>'],
  // Pàgines on porten els enllaços «Capítols» i «Reptes» de la capçalera la primera vegada;
  // després, capitols.js hi posa l'últim capítol i l'últim repte visitats
  primerCapitol: 'capitol-0.html',
  primerRepte: 'repte-1a.html',
  // Enllaç que surt després de l'últim repte
  finalReptes: { url: 'index.html', label: 'Índex del curs' },
  // Scripts del final, en ordre: un nom de fitxer, o { inline: page => codi }.
  scripts: [
    'glossari-data.js',
    'glossari-exemples.js',
    'geovalidator.js',
    'validators.js',
    'progress.js',
    'reptes-data.js',
    'ordres.js',
    'construccio.js',
    'capitols.js',
    '../footer.js',               // peu amb l'autoria i la llicència
    { inline: page => `  ${page.type === 'capitol' ? 'renderSidebar' : 'renderReptesSidebar'}(${refJs(page)});
  renderSimuladors();
  initSidebarToggle();` },
  ],
  insigniaAmbClasse: false,     // true: class="badge--facil"; false: style="background…"
  // Pista dels reptes: 'zona' (<section data-zona="pista">, com les altres zones de la
  // pàgina), 'estil-div' o 'estil-p' (<details> amb estils en línia, amb el text dins
  // d'un <div> o d'un <p>).
  pista: 'zona',
  // aria-label de <nav class="chapter-nav">: un text, null (cap) o page => text
  navAria: page => (page.type === 'capitol' ? 'Navegació entre capítols' : null),
  capcalera: page => `<header class="curs-header">
  <button id="sidebar-toggle" aria-label="Mostra/amaga els ${page.type === 'capitol' ? 'capítols' : 'reptes'}" aria-expanded="false">☰</button>
  <a class="curs-header-logo" href="../index.html" title="Inici de Ggcat">
    <span class="logo-icon"></span>
    Ggcat
  </a>
  <nav class="curs-nav" aria-label="Principal">
    <a href="index.html">Índex</a>
    <a href="${PROJECTE.primerCapitol}"${page.type === 'capitol' ? ' class="active"' : ''}>Capítols</a>
    <a href="${PROJECTE.primerRepte}"${page.type === 'capitol' ? '' : ' class="active"'}>Reptes</a>
  </nav>
  <span class="curs-header-title">${nomPagina(page)} — ${page.titol}</span>
  <div class="curs-header-actions"></div>
</header>

<div class="curs-layout">
  <div id="sidebar-overlay" aria-hidden="true"></div>
  <nav id="sidebar" class="curs-sidebar" aria-label="${page.type === 'capitol' ? 'Capítols' : 'Reptes'} del curs">
    <div id="sidebar-nav"></div>
  </nav>`,
  // Simulador: un applet de GeoGebra. Els validadors no són a l'HTML: són a
  // curs/validators.js, al mapa VALIDATORS (clau: goalId).
  //   commands → ordres de GeoGebra inicials (una per línia)
  //   fixed    → etiquetes dels objectes que no es poden moure (separades per comes)
  //   app      → 'graphing' per als reptes de funcions (si no hi és: classic)
  //   tools    → paleta d'eines (customToolBar): «0 | 1 | 51»
  //   view     → regió que ha de quedar visible al principi: «xmin xmax ymin ymax»
  classeSimulador: 'geogebra',
  atributsSimulador: ['commands', 'fixed', 'app', 'tools', 'view', 'goal-id', 'height'],
  alcadaSimulador: 440,         // data-height si el JSON no en diu cap
};

// ── Parser d'arguments CLI ───────────────────────────────
function parseArgs(argv) {
  const args = { dryRun: false, comprova: false, only: null, input: null, output: null };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run')       args.dryRun = true;
    else if (a === '--comprova') args.comprova = true;
    else if (a === '--only')     args.only   = argv[++i];
    else if (a === '--input')    args.input  = argv[++i];
    else if (a === '--out')      args.output = argv[++i];
    else if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
    else { console.error('Arg desconegut:', a); printHelp(); process.exit(1); }
  }
  return args;
}

function printHelp() {
  console.log('Ús: node tools/generate-pages.js [opcions]');
  console.log('  --only NAME    De les pàgines, només aquesta (p.ex. repte-3b)');
  console.log('  --dry-run      No escriu, mostra el contingut que generaria');
  console.log('  --comprova     No escriu: comprova que tot el que genera és igual que el que hi ha');
  console.log('  --input DIR    Directori d\'entrada (defecte: tools/pages)');
  console.log('  --out DIR      Directori de sortida (defecte: curs)');
  console.log('  --help         Mostra aquesta ajuda');
}

// ── Helpers ─────────────────────────────────────────────

// Identificador d'una pàgina. Els capítols i els reptes numerats tenen "num"; un
// repte d'una graella té "id" (tema + nivell: "3b").
function refPagina(page) {                 // per al nom del fitxer: 6, "3b"
  return page.type === 'repte' && page.id != null ? page.id : page.num;
}
function etiquetaPagina(page) {            // la que es veu: 6, "3B"
  const r = refPagina(page);
  return typeof r === 'string' ? r.toUpperCase() : r;
}
function nomPagina(page) {                 // «Capítol 6», «Repte 3B»
  return (page.type === 'capitol' ? 'Capítol ' : 'Repte ') + etiquetaPagina(page);
}
function refJs(page) {                     // com a literal de JavaScript: 6, '3b'
  const r = refPagina(page);
  return typeof r === 'string' ? "'" + r + "'" : r;
}
function descripcio(page) {                // la que surt als cercadors i en compartir l'enllaç
  return nomPagina(page) + ' de ' + PROJECTE.nom + ': ' + page.titol + '. ' + (page.type === 'capitol'
    ? 'Aprèn GeoGebra en català, al navegador i sense instal·lar res.'
    : 'Es construeix amb GeoGebra al navegador i es comprova a l\'instant.');
}
function escAttr(s) {
  // Escapa per atribut amb cometes dobles. Preserva salts de línia.
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function escAttrSingle(s) {
  // Escapa per atribut amb cometes simples (utilitzat per data-tests JSON).
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/'/g, '&#39;');
}

// ── Insígnies dels reptes segons dificultat ─────────────
const DIFFICULTY_BADGE = {
  facil:     { color: '#d1fae5', fg: '#065f46', label: 'Fàcil' },
  intermedi: { color: '#fef3c7', fg: '#92400e', label: 'Intermedi' },
  mitja:     { color: '#fef3c7', fg: '#92400e', label: 'Mitjà' },      // Ggcat
  dificil:   { color: '#fee2e2', fg: '#991b1b', label: 'Difícil' },
};

// En una graella, la dificultat surt de la lletra de l'identificador
const DIFICULTAT_DEL_NIVELL = { a: 'facil', b: 'mitja', c: 'dificil' };

// ── Genera el bloc del simulador des d'un objecte config ────
// Cada atribut de PROJECTE.atributsSimulador, si el JSON el porta, es converteix
// en data-<atribut> (els noms del JSON són en camelCase: goal-id → goalId).
function nomJson(atribut) { return atribut.replace(/-(\w)/g, (_, c) => c.toUpperCase()); }

function renderSimulador(sim) {
  if (!sim) return '';
  const parts = ['      <div class="' + PROJECTE.classeSimulador + '"'];
  for (const at of PROJECTE.atributsSimulador) {
    let v = sim[nomJson(at)];
    if (at === 'height' && v == null) v = PROJECTE.alcadaSimulador;
    if (v == null || v === false) continue;
    if (at === 'tests') {
      // data-tests és JSON; amb cometes simples externes com les pàgines existents
      const json = typeof v === 'string' ? v : JSON.stringify(v);
      parts.push("           data-tests='" + escAttrSingle(json) + "'");
    } else {
      parts.push('           data-' + at + '="' + escAttr(v === true ? 'true' : v) + '"');
    }
  }
  parts[parts.length - 1] += '>';
  parts.push('      </div>');
  return parts.join('\n');
}

// ── Genera una <section> ─────────────────────────────────
// Cada entrada de "sections" pot ser:
//   A) Simple:  { h2, body, simulador }           → una secció amb un h2
//   B) Agrupada: { parts: [ {h2, body, simulador}, ... ] }  → una secció amb múltiples h2s
//   C) Zona:    { zona, body, simulador }         → <section data-zona="objectiu">, sense
//      títol: el posa capitols.js, que en fa una zona desplegable (Ggcat)
// No re-indentem el contingut de `body` perquè pot contenir blocs <pre>.
function renderSection(section) {
  const lines = ['    <section class="chapter-section"' + (section.zona ? ' data-zona="' + section.zona + '"' : '') + '>'];
  const parts = Array.isArray(section.parts) ? section.parts : [section];
  parts.forEach((p, idx) => {
    if (idx > 0) lines.push('');
    if (p.h2)   lines.push('      <h2>' + p.h2 + '</h2>');
    if (p.body) lines.push(p.body.trim());
    if (p.simulador) {
      lines.push('');
      lines.push(renderSimulador(p.simulador));
    }
  });
  lines.push('    </section>');
  return lines.join('\n');
}

// ── Genera <nav class="chapter-nav"> ─────────────────────
function renderNav(prev, next, page) {
  if (!prev && !next) return '';
  const aria = typeof PROJECTE.navAria === 'function' ? PROJECTE.navAria(page) : PROJECTE.navAria;
  const lines = ['    <nav class="chapter-nav"' + (aria ? ' aria-label="' + aria + '"' : '') + '>'];
  if (prev) lines.push('      <a href="' + prev.url + '" class="btn-nav btn-nav--prev">' + prev.label + '</a>');
  if (next) lines.push('      <a href="' + next.url + '" class="btn-nav btn-nav--next">' + next.label + '</a>');
  lines.push('    </nav>');
  return lines.join('\n');
}

// ── Genera la insígnia de capçalera ──────────────────────
function renderBadge(page) {
  if (page.type === 'capitol') return '      <span class="chapter-badge">Capítol ' + page.num + '</span>';
  const diff = page.difficulty && DIFFICULTY_BADGE[page.difficulty];
  if (!diff) return '      <span class="chapter-badge">⚡ ' + nomPagina(page) + '</span>';
  const text = '⚡ ' + nomPagina(page) + ' — ' + diff.label;
  return PROJECTE.insigniaAmbClasse
    ? '      <span class="chapter-badge badge--' + page.difficulty + '">' + text + '</span>'
    : '      <span class="chapter-badge" style="background: ' + diff.color + '; color: ' + diff.fg + ';">' + text + '</span>';
}

// ── Genera la pista (només reptes) ──────────────────────
// Amb zones, "hint" pot ser un text o una llista de textos: les pistes que l'alumne
// va demanant, una a una (capitols.js, _pistesPerPassos).
function renderHint(hint) {
  if (!hint || !hint.length) return '';
  if (PROJECTE.pista === 'zona') {
    const passos = Array.isArray(hint)
      ? hint.map(h => '      <div class="pista-pas">' + h.trim() + '</div>').join('\n')
      : hint.trim();
    return '    <section class="chapter-section" data-zona="pista">\n' + passos + '\n    </section>';
  }
  if (PROJECTE.pista === 'estil-p') {
    // El text de la pista va directament dins d'un <p> amb estils (sense <p> propi al JSON)
    return `    <details style="margin-top: 1.5rem;">
      <summary style="cursor:pointer; font-size:0.82rem; color:var(--muted);">💡 Pista</summary>
      <p style="margin-top:0.5rem; font-size:0.85rem; color:var(--muted);">
        ${hint.trim().replace(/^<p>|<\/p>$/g, '').replace(/\n/g, '\n        ')}
      </p>
    </details>`;
  }
  return `    <details style="margin-top: 1.5rem;">
      <summary style="cursor:pointer; font-size:0.82rem; color:var(--muted);">💡 Pista</summary>
      <div style="margin-top:0.5rem; font-size:0.85rem; color:var(--muted);">
        ${hint.trim().replace(/\n/g, '\n        ')}
      </div>
    </details>`;
}

// ── El perquè d'un repte ────────────────────────────────
// Dins d'un <template>, que no es veu: capitols.js el mostra quan «Comprova» diu que és correcte.
function renderPerque(perque) {
  return perque ? '    <template class="perque">' + perque.trim() + '</template>' : '';
}

// ── Scripts finals ───────────────────────────────────────
function renderScripts(page) {
  return PROJECTE.scripts.map(s => typeof s === 'string'
    ? `<script src="${s}"></script>`
    : '<script>\n' + s.inline(page) + '\n</script>').join('\n');
}

// ── Contingut de <main> ─────────────────────────────────
function renderContingut(page) {
  const sections = (page.sections || []).map(renderSection).join('\n\n');
  const nav  = renderNav(page.prev, page.next, page);
  const hint = [renderPerque(page.perque), renderHint(page.hint)].filter(Boolean).join('\n\n');
  const lead = page.lead ? '\n      <p class="chapter-lead">' + page.lead + '</p>' : '';
  const cos = `    <header class="chapter-header">
${renderBadge(page)}
      <h1>${page.titol}</h1>${lead}
    </header>

${sections}

${hint ? hint + '\n\n' : ''}${nav}`;
  // Els capítols porten el contingut dins de <div class="chapter-content-inner">
  return page.type === 'capitol' ? `    <div class="chapter-content-inner">\n${cos}\n    </div>` : cos;
}

// ── Capçalera i barra lateral (només esquelet 'complet') ──
function renderCapcalera(page) {
  const isCapitol = page.type === 'capitol';
  const togglelabel  = isCapitol ? 'Mostra/amaga els capítols' : 'Mostra/amaga els reptes';
  const sidebarLabel = isCapitol ? 'Capítols del curs' : 'Reptes del curs';
  if (PROJECTE.capcalera) return PROJECTE.capcalera(page, { togglelabel, sidebarLabel });
  const label = nomPagina(page);
  return `<header class="curs-header">
  <button id="sidebar-toggle" aria-label="${togglelabel}" aria-expanded="false">☰</button>
  <span class="curs-header-logo">
    <span class="logo-icon"></span>
    ${PROJECTE.nom}
  </span>
  <nav class="curs-nav">
    <a href="capitol-1.html"${isCapitol ? ' class="active"' : ''}>Capítols</a>
    <a href="${PROJECTE.primerRepte || 'repte-1.html'}"${isCapitol ? '' : ' class="active"'}>Reptes</a>
    <a href="../index.html">Simulador</a>
  </nav>
  <span class="curs-header-title">${label} — ${page.titol}</span>
  <div class="curs-header-actions"></div>
</header>

<div class="curs-layout">
  <div id="sidebar-overlay" aria-hidden="true"></div>
  <nav id="sidebar" class="curs-sidebar" aria-label="${sidebarLabel}">
    <div id="sidebar-nav"></div>
  </nav>`;
}

// Lletra des de Google Fonts, als cursos que no la serveixen ells mateixos (Ggcat: fonts/)
const LLETRA_GOOGLE = '<link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">';

// ── Genera la pàgina HTML completa ───────────────────────
// contingut: el de <main>, si ja és fet (els capítols de Ggcat); si no, surt del JSON
function renderPage(page, contingut) {
  const label = nomPagina(page);
  const head = `<!DOCTYPE html>
<html lang="ca">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${label} — ${page.titol} | ${PROJECTE.nom}</title>
  ${(PROJECTE.headAbans ? PROJECTE.headAbans(page) : [LLETRA_GOOGLE]).join('\n  ')}
  <link rel="stylesheet" href="curs.css">${PROJECTE.headExtra.map(l => '\n  ' + l).join('')}
</head>`;
  if (PROJECTE.esquelet === 'injectat') {
    return `${head}
<body data-pagina="${page.type}" data-num="${refPagina(page)}">

<main class="curs-content">

${renderContingut(page)}
</main>

${renderScripts(page)}
</body>
</html>
`;
  }
  return `${head}
<body>

${renderCapcalera(page)}

  <main class="curs-content">
${contingut != null ? contingut : '\n' + renderContingut(page) + '\n'}
  </main>
</div>

${renderScripts(page)}

</body>
</html>
`;
}

// ── Comparació amb la pàgina publicada (--comprova) ──────
// Converteix l'HTML en una seqüència de peces comparables: les etiquetes amb els
// atributs descodificats (data-tests com a JSON), el text amb els espais
// col·lapsats i els <pre> tal qual. Així no compten la indentació ni els salts de
// línia de l'HTML, però sí qualsevol canvi de contingut, d'atributs o de codi.
function descodifica(s) {
  return s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

function peces(html) {
  const out = [];
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  // Una etiqueta acaba al primer '>' que no és dins d'un valor entre cometes
  // (data-html porta HTML sencer a dins).
  const re = /<pre\b[\s\S]*?<\/pre>|<\/?[a-zA-Z](?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g;
  let m;
  while ((m = re.exec(html))) {
    const t = m[0];
    if (t.startsWith('<pre')) { out.push('PRE ' + descodifica(t)); continue; }
    if (t.startsWith('<')) {
      const nom = t.match(/^<\/?([a-zA-Z][\w-]*)/)[0];
      const attrs = [];
      const ra = /([\w:-]+)(?:=("([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
      const resta = t.slice(nom.length).replace(/\/?>$/, '');
      let a;
      while ((a = ra.exec(resta))) {
        let v = descodifica(a[3] != null ? a[3] : a[4] != null ? a[4] : a[5] != null ? a[5] : '');
        if (a[1] === 'data-tests') { try { v = JSON.stringify(JSON.parse(v)); } catch (e) { /* tal qual */ } }
        attrs.push(a[1] + '=' + JSON.stringify(v));
      }
      out.push(nom + (attrs.length ? ' ' + attrs.sort().join(' ') : '') + '>');
      continue;
    }
    const text = descodifica(t).replace(/\s+/g, ' ').trim();
    if (text) out.push('TEXT ' + text);
  }
  return out;
}

function diferencia(a, b) {
  const pa = peces(a), pb = peces(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if (pa[i] !== pb[i]) return { i, publicada: pa[i], generada: pb[i] };
  }
  return null;
}

// ── Determina el nom del fitxer de sortida ──────────────
function outputFilename(page) {
  return (page.type === 'capitol' ? 'capitol-' : 'repte-') + refPagina(page) + '.html';
}

// ── Reptes d'una graella: el que surt de l'identificador i de l'ordre ──
// Ordena els reptes per tema i nivell i hi afegeix la dificultat i els enllaços
// d'anterior i següent (si el JSON en porta, manen els del JSON).
function completaReptes(pagines) {
  const reptes = pagines.filter(p => p.type === 'repte' && p.id != null);
  for (const p of reptes) {
    const [, tema, nivell] = p.id.match(/^(\d+)([a-z])$/);
    p.tema = Number(tema);
    p.nivell = nivell;
    if (!p.difficulty) p.difficulty = DIFICULTAT_DEL_NIVELL[nivell];
  }
  reptes.sort((a, b) => a.tema - b.tema || a.nivell.localeCompare(b.nivell));
  const enllac = (page, label) => (page ? { url: outputFilename(page), label } : null);
  reptes.forEach((p, i) => {
    p.prev = p.prev || enllac(reptes[i - 1], 'Repte anterior');
    p.next = p.next || enllac(reptes[i + 1], 'Repte següent') || PROJECTE.finalReptes;
  });
  return reptes;
}

// ── Fitxer de dades: TEMES_DATA i REPTES_DATA ───────────
function renderDades(temes, reptes) {
  const text = v => "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  const fila = obj => '  { ' + Object.entries(obj)
    .map(([k, v]) => k + ': ' + (typeof v === 'number' ? v : text(v))).join(', ') + ' },\n';
  return `// Fitxer generat: no l'editis a mà.
// Surt de tools/temes.json i de tools/pages/repte-*.json amb «node tools/generate-pages.js».

// Reptes: una graella de temes × 3 nivells ('a' Fàcil, 'b' Mitjà, 'c' Difícil), en l'ordre
// de la navegació. Una casella sense repte no hi surt.

var TEMES_DATA = [
${temes.map((titol, i) => fila({ num: i + 1, titol })).join('')}];

var REPTES_DATA = [
${reptes.map(p => fila({
    id: p.id, tema: p.tema, nivell: p.nivell, titol: p.titol,
    arxiu: outputFilename(p), goalId: 'repte-' + p.id, dificultat: p.difficulty,
  })).join('')}];
`;
}

// ── Capítols fets a mà: se'n refà l'esquelet ────────────
// El número i el títol surten del <title>; el contingut, de <main>. Torna null si
// la pàgina no té aquesta forma.
function renderCapitol(html) {
  const titol = html.match(/<title>Capítol (\d+) — ([\s\S]*?) \| /);
  const main = html.match(/<main class="curs-content">\n([\s\S]*?)\n[ \t]*<\/main>/);
  if (!titol || !main) return null;
  return renderPage({ type: 'capitol', num: Number(titol[1]), titol: titol[2] }, main[1]);
}

// ── Versió dels CSS i JS ────────────────────────────────
// Cloudflare fa que el navegador es quedi els CSS i JS unes hores: després d'una pujada, qui
// havia visitat el web veuria pàgines noves amb fitxers antics. Amb ?v=… a l'adreça, una
// pàgina nova demana sempre els fitxers nous. La versió és un resum del contingut de tots.
// dades: el contingut nou de PROJECTE.dades, que encara no s'ha escrit.
function versioFitxers(root, dades) {
  const h = crypto.createHash('sha256');
  const fitxers = ['', 'curs/', 'fonts/'].flatMap(dir =>
    fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).map(f => dir + f) : []);
  for (const f of fitxers.sort()) {
    if (!PROJECTE.versiona.some(v => (typeof v === 'string' ? v === f : v.test(f)))) continue;
    h.update(f + '\n').update(f === 'curs/' + PROJECTE.dades ? dades : fs.readFileSync(path.join(root, f)));
  }
  return h.digest('hex').slice(0, 8);
}

// Posa la versió a cada src o href que porti a un CSS o JS del web ('' la treu)
function posaVersio(html, versio) {
  return html.replace(/\b(src|href)(\s*=\s*)(["'])((?!https?:|\/\/)[^"'?#]+\.(?:js|css))(?:\?v=\w*)?\3/g,
    (_, nom, igual, q, ruta) => nom + igual + q + ruta + (versio ? '?v=' + versio : '') + q);
}

// ── Comptadors de la portada ────────────────────────────
function posaRecomptes(html, recomptes) {
  return html.replace(/(<[^>]*\bdata-recompte="(\w+)"[^>]*>)[^<]*/g,
    (tot, etiqueta, clau) => (clau in recomptes ? etiqueta + recomptes[clau] : tot));
}

// ── Valida una pàgina abans de generar-la ──────────────
function validatePage(page, sourceFile) {
  const errs = [];
  if (!page.type || (page.type !== 'capitol' && page.type !== 'repte'))
    errs.push('type ha de ser "capitol" o "repte"');
  if (page.type === 'repte' && page.id != null) {
    if (!/^\d+[a-c]$/.test(page.id)) errs.push('id ha de ser tema + nivell, en minúscules: "3b"');
    if (page.num != null) errs.push('un repte porta "id" o "num", no tots dos');
    if (sourceFile !== 'repte-' + page.id + '.json') errs.push('el fitxer s\'ha de dir repte-' + page.id + '.json');
    for (const s of page.sections || [])
      if (s.simulador && s.simulador.goalId && s.simulador.goalId !== 'repte-' + page.id)
        errs.push('goalId ha de ser "repte-' + page.id + '"');
  } else if (typeof page.num !== 'number') {
    errs.push(page.type === 'repte' ? 'cal "id" ("3b") o "num" (un número)' : 'num ha de ser un número');
  }
  if (!page.titol) errs.push('titol és obligatori');
  if (!Array.isArray(page.sections)) errs.push('sections ha de ser un array');
  if (errs.length) {
    console.error('❌ ' + sourceFile + ':');
    errs.forEach(e => console.error('    ' + e));
    return false;
  }
  return true;
}

// ── Main ────────────────────────────────────────────────
function main() {
  const args = parseArgs(process.argv);
  const root = path.resolve(__dirname, '..');
  const inputDir  = args.input  ? path.resolve(args.input)  : path.join(root, 'tools', 'pages');
  const outputDir = args.output ? path.resolve(args.output) : path.join(root, 'curs');
  const llegeix = ruta => fs.readFileSync(ruta, 'utf8');

  if (!fs.existsSync(inputDir)) {
    console.error('❌ No existeix el directori d\'entrada:', inputDir);
    process.exit(1);
  }
  const files = fs.readdirSync(inputDir).filter(f => f.endsWith('.json')).sort();
  if (!files.length) {
    console.error('❌ No s\'han trobat fitxers JSON a', inputDir);
    process.exit(1);
  }

  let generated = 0, skipped = 0, failed = 0;

  // 1. Els JSON
  const pagines = [];
  for (const file of files) {
    let data;
    try {
      data = JSON.parse(llegeix(path.join(inputDir, file)));
    } catch (e) {
      console.error('❌ JSON invàlid a', file, '—', e.message);
      failed++;
      continue;
    }
    if (validatePage(data, file)) pagines.push(data); else failed++;
  }
  const reptes = completaReptes(pagines);

  // 2. Tot el que se n'ha de fer: { nom, font, text, ruta }
  const sortides = pagines.map(p => ({
    nom: outputFilename(p), font: outputFilename(p).replace('.html', '.json'), text: renderPage(p),
  }));
  const capitols = PROJECTE.capitols
    ? fs.readdirSync(path.join(root, 'curs')).filter(f => PROJECTE.capitols.test(f)) : [];
  for (const nom of capitols) {
    const text = renderCapitol(llegeix(path.join(root, 'curs', nom)));
    if (text) { sortides.push({ nom, font: 'esquelet', text }); continue; }
    console.error('❌ ' + nom + ': li falta <title>Capítol N — Títol | …</title> o <main class="curs-content">');
    failed++;
  }
  // Amb un JSON dolent, la llista de reptes i els comptadors serien incomplets: no es toquen
  if (PROJECTE.dades && !failed) {
    const { temes } = JSON.parse(llegeix(path.join(root, 'tools', 'temes.json')));
    sortides.push({ nom: PROJECTE.dades, font: 'temes.json i pages/*.json', text: renderDades(temes, reptes) });
  }
  if (!args.output && !failed) for (const pagina of PROJECTE.paginesAMa || []) {
    const ruta = path.join(root, pagina);
    sortides.push({
      nom: pagina, font: 'versió i comptadors', ruta,
      text: posaRecomptes(llegeix(ruta), { capitols: capitols.length, reptes: reptes.length }),
    });
  }
  // La versió, al final: depèn de les dades noves
  const versio = PROJECTE.versiona && !failed
    ? versioFitxers(root, (sortides.find(s => s.nom === PROJECTE.dades) || {}).text) : '';
  if (versio) for (const s of sortides) if (s.nom.endsWith('.html')) s.text = posaVersio(s.text, versio);

  // 3. S'escriu, o es compara amb el que hi ha. Una versió antiga és un sol error, no un
  //    per pàgina: la resta es compara sense mirar-la.
  if (args.comprova && versio) {
    const antigues = sortides.filter(s => s.nom.endsWith('.html')).filter(s => {
      const ruta = s.ruta || path.join(outputDir, s.nom);
      return fs.existsSync(ruta) && llegeix(ruta) !== posaVersio(llegeix(ruta), versio);
    });
    if (antigues.length) {
      console.error('❌ Ha canviat un CSS o un JS i ' + antigues.length + ' pàgines encara demanen la versió ' +
        'antiga (?v=…): executa «node tools/generate-pages.js» i desa el que canviï.');
      failed++;
    }
  }
  for (const s of sortides) {
    const esPagina = /^(capitol|repte)-/.test(s.nom);
    if (args.only && esPagina && s.nom !== args.only.replace(/\.html$/, '') + '.html') { skipped++; continue; }
    const outPath = s.ruta || path.join(outputDir, s.nom);

    if (args.comprova) {
      if (!fs.existsSync(outPath)) { console.log('🆕 ' + s.nom + ': encara no existeix (es crearà en generar)'); generated++; continue; }
      const publicat = llegeix(outPath);
      const d = s.nom.endsWith('.html')
        ? diferencia(posaVersio(publicat, ''), posaVersio(s.text, ''))
        : (publicat === s.text ? null : { publicada: publicat, generada: s.text });
      if (d) {
        // Mostra el tros on comencen a diferir
        const a = String(d.publicada), b = String(d.generada);
        let k = 0;
        while (k < a.length && a[k] === b[k]) k++;
        const tros = t => (k > 50 ? '…' : '') + t.slice(Math.max(0, k - 50), k + 70);
        console.error(`❌ ${s.font} → ${s.nom}: no coincideix amb el que hi ha publicat`);
        console.error('     publicat: ' + tros(a));
        console.error('     generat:  ' + tros(b));
        failed++;
      } else {
        console.log('✅ ' + s.font + ' → ' + s.nom + ': coincideix');
        generated++;
      }
      continue;
    }
    if (args.dryRun) {
      console.log('── DRY-RUN: ' + outPath + ' (' + s.text.length + ' bytes) ──');
      console.log(s.text.substring(0, 200) + '…');
    } else {
      if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(outPath, s.text);
      console.log('✅ ' + outPath);
    }
    generated++;
  }

  const verb = args.comprova ? 'comprovats' : 'generats';
  console.log('\n' + generated + ' fitxers ' + verb +
    (skipped ? ', ' + skipped + ' omesos' : '') +
    (failed ? ', ' + failed + ' amb errors' : '') + '.');
  if (failed) process.exit(1);
}

if (require.main === module) main();
module.exports = {
  renderPage, renderCapitol, renderDades, completaReptes, posaRecomptes, posaVersio, peces, diferencia, PROJECTE,
};
