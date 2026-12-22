#!/usr/bin/env node
// ════════════════════════════════════════════════════════════
// test-construccio.js — La construcció desada i en un enllaç (curs/construccio.js)
//
//   · de l'applet a la dada i al revés: només <construction>, i sense scripts;
//   · desada al navegador: una clau per exercici, i res si és dolenta;
//   · en un codi: anada i tornada, i què passa si arriba tallat, buit o amb un script.
// ════════════════════════════════════════════════════════════

const vm = require('vm');
const fs = require('fs');
const path = require('path');

let ok = 0, ko = 0;
function test(nom, cond, detall) {
  if (cond) ok++;
  else { ko++; console.log('  ✗ ' + nom + (detall !== undefined ? '  (' + JSON.stringify(detall) + ')' : '')); }
}

// Un navegador de mentida. comprimeix: sap comprimir; magatzem: localStorage funciona
function navegador({ comprimeix = true, magatzem = true } = {}) {
  const claus = {};
  const localStorage = {
    getItem: k => { if (!magatzem) throw new Error('bloquejat'); return k in claus ? claus[k] : null; },
    setItem: (k, v) => { if (!magatzem) throw new Error('ple'); claus[k] = String(v); },
    removeItem: k => { if (!magatzem) throw new Error('bloquejat'); delete claus[k]; }
  };
  const globals = { localStorage, Blob, Response, TextEncoder, TextDecoder, Uint8Array, btoa, atob };
  if (comprimeix) Object.assign(globals, { CompressionStream, DecompressionStream });
  const ctx = vm.createContext(globals);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'curs', 'construccio.js'), 'utf8'), ctx);
  return { C: vm.runInContext('Construccio', ctx), claus };
}

// El que torna getXML de GeoGebra 5.4.936 (retallat): finestra, vista i objectes
const objectes = `<construction title="" author="" date="">
<element type="point" label="A"><show object="true" label="true"/><fixed val="true"/><coords x="0.0" y="0.0" z="1.0"/></element>
<command name="PerpendicularBisector"><input a0="A" a1="B"/><output a0="m_1"/></command>
<element type="line" label="m_1"><caption val="L&apos;eix &lt;m&gt; és «així» · 45°"/></element>
</construction>`;
const xml = '<?xml version="1.0" encoding="utf-8"?>\n' +
  '<geogebra format="5.0" version="5.4.936.0" app="classic" platform="w" id="a1b2" xsi:noNamespaceSchemaLocation="https://www.geogebra.org/apps/xsd/ggb.xsd" xmlns="" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" >\n' +
  '<gui><window width="900" height="440"/></gui>\n<euclidianView><axis id="0" show="true"/></euclidianView>\n' + objectes + '\n</geogebra>';
const applet = text => ({ posat: null, getXML: () => text, setXML(x) { this.posat = x; } });
const vista = [-1, 7, -2.5, 6];

(async () => {
  const { C, claus } = navegador();

  // ── 1. De l'applet a la dada, i al revés ──
  const dada = C.llegeix(applet(xml), vista);
  test('la dada porta la versió 1 i la vista', dada.v === 1 && JSON.stringify(dada.vista) === JSON.stringify(vista));
  test('només <construction>, amb la versió de GeoGebra', dada.xml === '<geogebra format="5.0" version="5.4.936.0" app="classic">' + objectes + '</geogebra>', dada.xml.slice(0, 120));
  const desti = applet('');
  test('es torna a posar a l\'applet', C.posa(desti, dada) && desti.posat === '<?xml version="1.0" encoding="utf-8"?>' + dada.xml);
  test('sense XML, no hi ha dada', C.llegeix(applet(''), vista) === null && C.llegeix(applet(null), vista) === null);
  test('sense vista, també val', C.llegeix(applet(xml), null).vista === null && C.posa(applet(''), C.llegeix(applet(xml), null)));

  // ── 2. Cap script ──
  const script = '<javascript val="alert(&quot;hola&quot;) // 1 > 0" onUpdate="x()"/><ggbscript onClick="Esborra(A)"/>';
  const ambScript = xml.replace('<coords x="0.0"', script + '<coords x="0.0"');
  test('els scripts no es desen', C.llegeix(applet(ambScript), vista).xml === dada.xml);
  const dolenta = { v: 1, xml: dada.xml.replace('<coords', script + '<coords'), vista };
  const intacte = applet('');
  test('una construcció amb scripts no s\'obre', C.posa(intacte, dolenta) === false && intacte.posat === null);
  test('amb majúscules, tampoc', C.posa(intacte, { v: 1, xml: dada.xml.replace('<coords', '<JavaScript val="x"/><coords'), vista }) === false);
  [null, {}, { v: 2, xml: dada.xml }, { v: 1, xml: 7 }, { v: 1, xml: '<svg onload="x()"></svg>' }, { v: 1, xml: dada.xml + '<b>' },
    { v: 1, xml: dada.xml, vista: [1, 2, 3] }, { v: 1, xml: dada.xml, vista: [1, 2, 'a', 4] }
  ].forEach((d, i) => test('dada no vàlida ' + (i + 1), C.posa(intacte, d) === false));

  // ── 3. Al navegador ──
  test('sense res desat', C.desada('repte-5b') === null);
  C.desa('repte-5b', dada);
  test('una clau per exercici, amb el prefix geocat', Object.keys(claus).join() === 'geocat_construccio_repte-5b');
  test('es recupera igual', JSON.stringify(C.desada('repte-5b')) === JSON.stringify(dada) && C.desada('repte-5c') === null);
  claus['geocat_construccio_repte-1a'] = '{"v":1,"xml":';
  claus['geocat_construccio_repte-1b'] = JSON.stringify(dolenta);
  test('una dada trencada o amb scripts no compta', C.desada('repte-1a') === null && C.desada('repte-1b') === null);
  C.oblida('repte-5b');
  test('s\'oblida', C.desada('repte-5b') === null);
  const bloquejat = navegador({ magatzem: false }).C;
  bloquejat.desa('x', dada); bloquejat.oblida('x');
  test('amb localStorage bloquejat no peta', bloquejat.desada('x') === null);

  // ── 4. En un codi ──
  const codi = await C.codifica(dada);
  test('el codi es pot posar en una adreça', /^[\w-]+$/.test(codi), codi.slice(0, 40));
  test('comprimit', codi.length < JSON.stringify(dada).length, codi.length);
  test('anada i tornada', JSON.stringify(await C.descodifica(codi)) === JSON.stringify(dada));
  const antic = navegador({ comprimeix: false }).C;
  const senseComprimir = await antic.codifica(dada);
  test('un navegador que no comprimeix també en fa', JSON.stringify(await C.descodifica(senseComprimir)) === JSON.stringify(dada));
  test('i se\'l pot tornar a llegir', JSON.stringify(await antic.descodifica(senseComprimir)) === JSON.stringify(dada));
  for (const [nom, c] of [
    ['tallat', codi.slice(0, Math.floor(codi.length / 2))], ['buit', ''], ['amb un espai', codi.slice(0, 20) + ' ' + codi.slice(20)],
    ['que no és un codi', 'hola'], ['massa llarg', 'A'.repeat(60001)], ['amb scripts', await C.codifica(dolenta)]
  ]) test('codi ' + nom + ': error', await C.descodifica(c).then(() => false, () => true));

  console.log('');
  console.log(ko === 0 ? '  ✓ CONSTRUCCIÓ: TOTES LES COMPROVACIONS PASSEN (' + ok + '/' + ok + ')' : '  ✗ CONSTRUCCIÓ: FALLADES ' + ko + '/' + (ok + ko));
  process.exit(ko ? 1 : 0);
})();
