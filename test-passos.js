#!/usr/bin/env node
// ════════════════════════════════════════════════════════════
// test-passos.js — Els sis passos del capítol 0 (curs/passos.js), sense navegador
//
// Cada cas és el que fa un alumne: una llista de canvis, tal com els dona GeoGebra, amb
// l'eina que té triada. Es mira quins passos queden marcats i quins no.
// ════════════════════════════════════════════════════════════

const vm = require('vm');
const fs = require('fs');
const path = require('path');

const llegeix = (...p) => fs.readFileSync(path.join(__dirname, 'curs', ...p), 'utf8');
const ctx = vm.createContext({});
vm.runInContext(llegeix('passos.js'), ctx);
const { passosDelCanvi } = ctx;

let ok = 0, ko = 0;
function test(nom, obtingut, esperat) {
  const a = JSON.stringify(obtingut), b = JSON.stringify(esperat);
  if (a === b) ok++;
  else { ko++; console.log('  ✗ ' + nom + '\n      esperat:  ' + b + '\n      obtingut: ' + a); }
}

// Un applet de mentida: objectes amb tipus i coordenades, i l'eina triada
function alumne() {
  const objectes = {}, llocs = {}, fets = [];
  let eina = 0;
  const api = {
    getObjectType: n => objectes[n].tipus, getXcoord: n => objectes[n].x, getYcoord: n => objectes[n].y, getMode: () => eina
  };
  const avisa = (tipus, nom) => passosDelCanvi(api, { tipus, nom }, llocs).forEach(p => { if (!fets.includes(p)) fets.push(p); });
  return {
    fets,
    tria(n) { eina = n; return this; },
    crea(nom, tipus, x, y) { objectes[nom] = { tipus, x, y }; avisa('nou', nom); return this; },
    mou(nom, x, y) { Object.assign(objectes[nom], { x, y }); avisa('canvi', nom); return this; },
    avisa(tipus) { avisa(tipus); return this; }
  };
}
const MOU = 0, PUNT = 1, SEGMENT = 15, POLIGON = 16;

// ── Els sis passos, un per un ──
test('posa un punt', alumne().tria(PUNT).crea('A', 'point', 1, 1).fets, ['punt']);
test('mou el punt', alumne().tria(PUNT).crea('A', 'point', 1, 1).tria(MOU).mou('A', 3, 1).fets, ['punt', 'mou']);
test('segment', alumne().tria(SEGMENT).crea('f', 'segment').fets, ['segment']);
test('desfés', alumne().avisa('desfes').fets, ['desfes']);
test('triangle', alumne().tria(POLIGON).crea('t1', 'triangle').fets, ['triangle']);
test('ordre P=(2,3)', alumne().crea('P', 'point', 2, 3).fets, ['punt', 'ordre']);

// ── El que no compta ──
test('un clic tremolós no és moure', alumne().tria(PUNT).crea('A', 'point', 1, 1).mou('A', 1.4, 1).fets, ['punt']);
test('moure\'l menys d\'una dècima no compta', alumne().tria(PUNT).crea('A', 'point', 1, 1).tria(MOU).mou('A', 1.05, 1).fets, ['punt']);
test('els costats del polígon no són el segment', alumne().tria(POLIGON)
  .crea('A', 'point', 0, 0).crea('B', 'point', 2, 0).crea('C', 'point', 0, 2)
  .crea('t1', 'triangle').crea('a', 'segment').crea('b', 'segment').crea('c', 'segment').fets, ['punt', 'triangle']);
test('un quadrilàter no és un triangle', alumne().tria(POLIGON).crea('q1', 'quadrilateral').fets, []);
test('un punt P en un altre lloc no és l\'ordre', alumne().crea('P', 'point', 3, 2).fets, ['punt']);
test('(2,3) amb un altre nom no és l\'ordre', alumne().crea('A', 'point', 2, 3).fets, ['punt']);
test('refer no és desfer', alumne().avisa('refes').fets, []);
test('esborrar no és desfer', alumne().avisa('esborrat').fets, []);

// ── Les dades de la pàgina ──
const pagina = llegeix('capitol-0.html');
const passos = [...pagina.matchAll(/data-pas="(\w+)"/g)].map(m => m[1]);
test('els sis passos de la pàgina', passos, ['punt', 'mou', 'segment', 'desfes', 'triangle', 'ordre']);
test('la paleta té les eines dels passos', pagina.match(/data-tools="([^"]*)"/)[1], '0 | 1 | 15 | 16');

console.log('');
console.log(ko === 0 ? '  ✓ PASSOS: TOTES LES COMPROVACIONS PASSEN (' + ok + '/' + ok + ')' : '  ✗ PASSOS: FALLADES ' + ko + '/' + (ok + ko));
process.exit(ko ? 1 : 0);
