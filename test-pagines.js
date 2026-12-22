#!/usr/bin/env node
// ════════════════════════════════════════════════════════════
// test-pagines.js — Les pàgines, sense navegador
//
//   · tots els enllaços, imatges, estils i scripts interns porten a un fitxer que hi és;
//   · cada secció té una zona que capitols.js coneix (data-zona), i els capítols i els
//     reptes tenen les que toca;
//   · «Ara pots fer» (data-reptes) i «Prova-ho» (data-prova) són vàlids;
//   · les eines: cada nom que surt en un capítol, una pista o un missatge de «Comprova»
//     és el de la interfície, i és a la paleta d'aquella pàgina;
//   · 404.html i _redirects porten a pàgines que hi són.
// ════════════════════════════════════════════════════════════

const vm = require('vm');
const fs = require('fs');
const path = require('path');

const hiEs = r => fs.existsSync(path.join(__dirname, r));
const llegeix = r => fs.readFileSync(path.join(__dirname, r), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const net = s => s.replace(/<[^>]+>/g, '').replace(/&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

let ok = 0, ko = 0;
function test(nom, cond, detall) {
  if (cond) ok++;
  else { ko++; console.log('  ✗ ' + nom + (detall !== undefined ? '  (' + (typeof detall === 'string' ? detall : JSON.stringify(detall)) + ')' : '')); }
}

const ctx = vm.createContext({});
for (const f of ['reptes-data.js', 'glossari-exemples.js', 'geovalidator.js', 'validators.js']) vm.runInContext(llegeix('curs/' + f), ctx);
const { REPTES_DATA, TEMES_DATA, GLOSSARI_ORDRES, tradueixOrdreGlossari, VALIDATORS } =
  vm.runInContext('({ REPTES_DATA, TEMES_DATA, GLOSSARI_ORDRES, tradueixOrdreGlossari, VALIDATORS })', ctx);
const capitolsJs = llegeix('curs/capitols.js');
const dada = nom => vm.runInNewContext('(' + capitolsJs.match(new RegExp('var ' + nom + ' = ([\\[{][\\s\\S]*?\\n[\\]}]);'))[1] + ')');
const CAPITOLS_DATA = dada('CAPITOLS_DATA'), ZONES = Object.keys(dada('_ZONES')), REANOMENATS = dada('_REPTES_REANOMENATS');

// Els noms de les eines, tal com surten a l'applet en català (REPTES_SPECIFICATION.md, secció 5)
const EINES = {
  0: 'Mou', 1: 'Punt', 2: 'Recta', 3: 'Recta paral·lela', 4: 'Recta perpendicular', 5: 'Intersecció',
  7: 'Vector entre dos punts', 8: 'Mediatriu', 9: 'Bisectriu', 10: 'Circumferència donats el centre i un punt per on passa',
  11: 'Circumferència que passa per tres punts', 13: 'Tangents', 15: 'Segment', 16: 'Polígon', 18: 'Semirecta',
  19: 'Punt mitjà o centre', 25: 'Punt lliscant', 29: 'Simetria central', 30: 'Simetria axial',
  31: 'Translació segons un vector', 32: 'Rotació al voltant d\'un punt', 33: 'Homotècia', 34: 'Circumferència: Centre i Radi',
  36: 'Angle', 38: 'Longitud, perímetre o distància', 47: 'Lloc geomètric', 49: 'Àrea', 51: 'Polígon regular', 501: 'Punt en un objecte'
};
const NOMS_EINES = Object.values(EINES);
const paleta = html => ((html.match(/data-tools="([^"]*)"/) || [])[1] || '').split(/[\s|]+/).filter(Boolean).map(Number);

// Els «…» d'un text que no són eines. Els enllaços a Regle i compàs porten el nom d'un repte d'allà.
const ALTRES = ['Eines', 'Entrada…', 'Crea Punts Lliscants', 'Cancel·la', 'Desfés'];
const citats = html => [...net(html.replace(/<a [\s\S]*?<\/a>/g, '')).matchAll(/«([^«»]+)»/g)].map(m => m[1]);

const pagines = ['index.html', '404.html', ...fs.readdirSync(path.join(__dirname, 'curs')).filter(f => f.endsWith('.html')).map(f => 'curs/' + f)];


// ── 1. Enllaços i recursos interns ──
pagines.forEach(p => {
  const html = llegeix(p).replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '$1');       // sense el codi
  [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(https?:|#|mailto:|data:)/.test(u)).forEach(u => {
    const ruta = u.replace(/[?#].*$/, '');
    let r = ruta.startsWith('/') ? ruta.slice(1) : path.posix.join(path.posix.dirname(p), ruta);
    if (r === '' || r.endsWith('/')) r += 'index.html';
    test(p + ' → ' + u, hiEs(r));
  });
  (html.match(/<img[^>]*>/g) || []).forEach(i => test(p + ': imatge amb alt i mida', /\balt="/.test(i) && /\bwidth="\d+"/.test(i) && /\bheight="\d+"/.test(i), i));
});
[...llegeix('404.html').matchAll(/\b(?:href|src)="([^"]+)"/g)].forEach(m => test('404.html: adreça absoluta', m[1].startsWith('/'), m[1]));
['style.css', 'curs/curs.css', 'fonts/space-mono.css'].forEach(f => {
  [...llegeix(f).matchAll(/url\((?:"([^"]+)"|'([^']+)'|([^"')]+))\)/g)].map(m => m[1] || m[2] || m[3]).filter(u => !u.startsWith('data:'))
    .forEach(u => test(f + ' → ' + u, hiEs(path.posix.join(path.posix.dirname(f), u))));
});


// ── 2. Zones ──
const zones = html => [...html.matchAll(/<section class="chapter-section"(?: data-zona="(\w+)")?/g)].map(m => m[1]);
CAPITOLS_DATA.forEach(c => {
  const html = llegeix('curs/' + c.arxiu), z = zones(html);
  test(c.arxiu + ': totes les zones són conegudes', z.every(x => ZONES.includes(x)), z);
  test(c.arxiu + ': teoria, exercici i resum, per ordre', /^(teoria,)+exercici(,resum)+$/.test(z.join()), z);
  test(c.arxiu + ': el seu exercici', html.includes('data-goal-id="' + c.goalId + '"') && (html.match(/data-goal-id=/g) || []).length === 1);
  test(c.arxiu + ': el títol', net(html.match(/<h1>([\s\S]*?)<\/h1>/)[1]).length > 3);
});
REPTES_DATA.forEach(r => {
  const html = llegeix('curs/' + r.arxiu);
  test(r.arxiu + ': objectiu, exercici i pista', zones(html).join() === 'objectiu,exercici,pista', zones(html));
  test(r.arxiu + ': el perquè', /<template class="perque"><p>[\s\S]{20,}<\/p><\/template>/.test(html));
});
test('30 reptes de 10 temes', REPTES_DATA.length === 30 && TEMES_DATA.length === 10);


// ── 3. «Ara pots fer» i «Prova-ho» ──
const ANGLES = GLOSSARI_ORDRES.map(p => p[1]);
const proposats = [];
CAPITOLS_DATA.forEach(c => {
  const html = llegeix('curs/' + c.arxiu);
  (html.match(/data-reptes="([^"]*)"/g) || []).forEach(a => {
    const ids = a.slice(13, -1).split(' ');
    test(c.arxiu + ': ' + a, ids.length <= 4 && ids.every(id => REPTES_DATA.some(r => r.id === id) && !proposats.includes(id)));
    proposats.push(...ids);
  });
  html.split('<section ').forEach(seccio => {
    const prova = seccio.match(/<pre class="code-example" data-prova="([^"]+)">([\s\S]*?)<\/pre>/);
    if (!prova) { test(c.arxiu + ': data-prova ben escrit', !/data-prova/.test(seccio)); return; }
    test(c.arxiu + ': un sol applet, per mirar i sense ordres pròpies', (seccio.match(/class="geogebra"/g) || []).length === 1 &&
      /data-readonly="true"/.test(seccio) && !/data-commands/.test(seccio), prova[1]);
    net(prova[2]).split('\n').forEach(l => {
      const noms = [...tradueixOrdreGlossari(l.replace(/^[a-z]\(x\)\s*=/, '')).matchAll(/([A-Za-zÀ-ÿ·]+)\(/g)].map(m => m[1]);
      test(c.arxiu + ': «' + l + '» es pot traduir', noms.every(n => ANGLES.includes(n)), noms);
    });
  });
});


// ── 4. Eines ──
const activitats = CAPITOLS_DATA.concat(REPTES_DATA);
activitats.forEach(a => {
  const html = llegeix('curs/' + a.arxiu), ids = paleta(html);
  // Sense data-tools, l'applet les té totes
  test(a.arxiu + ': la paleta comença amb Mou i les eines són conegudes', !ids.length || (ids[0] === 0 && ids.every(id => EINES[id])), ids);
  const seves = ids.length ? ids.map(id => EINES[id]) : NOMS_EINES;

  // Els missatges de «Comprova», també els que surten de trossos de text enganxats
  const codi = VALIDATORS[a.goalId] ? String(VALIDATORS[a.goalId]).replace(/\\'/g, '\'').replace(/'\s*\+\s*'/g, '') : '';
  test(a.arxiu + ': té validador', !!codi || a.goalId === 'cap-0-ex');
  citats(codi).forEach(n => test(a.arxiu + ', «Comprova»: «' + n + '» és a la paleta', seves.includes(n) || ALTRES.includes(n), seves));

  // El text de la pàgina (als capítols, el de l'exercici)
  const text = a.nivell ? html.match(/<main[\s\S]*<\/main>/)[0] : html.split(/<section /).filter(s => /data-zona="exercici"/.test(s)).join('');
  citats(text).forEach(n => test(a.arxiu + ': «' + n + '» és a la paleta', seves.includes(n) || ALTRES.includes(n), seves));
});
CAPITOLS_DATA.forEach(c => {
  (llegeix('curs/' + c.arxiu).match(/<p class="eina">[\s\S]*?<\/p>/g) || []).forEach(p => {
    const noms = [...p.matchAll(/<strong>([\s\S]*?)<\/strong>/g)].map(m => net(m[1]));
    test(c.arxiu + ': la línia d\'eina porta un nom de la interfície', noms.length > 0 && noms.every(n => NOMS_EINES.includes(n)), noms);
  });
});


// ── 5. _redirects ──
const regles = fs.readFileSync(path.join(__dirname, '_redirects'), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.trim().split(/\s+/));
const desti = u => hiEs((u + (u.endsWith('/') ? 'index' : '') + '.html').slice(1));
regles.forEach(([de, a, codi]) => {
  test('_redirects ' + de + ' → ' + a, desti(a) && /^30[12]$/.test(codi));
  test('_redirects ' + de + ': no amaga cap pàgina', !hiEs(de.slice(1).replace(/\.html$/, '') + '.html'));
});
for (const [antic, nou] of Object.entries(REANOMENATS))
  test('_redirects: ' + antic + ' → ' + nou, regles.some(r => r[0] === '/curs/' + antic && r[1] === '/curs/' + nou));
test('_redirects: cap adreça repetida', new Set(regles.map(r => r[0])).size === regles.length);

console.log('');
console.log(ko === 0 ? '  ✓ PÀGINES: TOTES LES COMPROVACIONS PASSEN (' + ok + '/' + ok + ')' : '  ✗ PÀGINES: FALLADES ' + ko + '/' + (ok + ko));
process.exit(ko ? 1 : 0);
