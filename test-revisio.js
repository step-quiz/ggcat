#!/usr/bin/env node
// ════════════════════════════════════════════════════════════
// test-revisio.js — Mode revisió i analitzador de respostes, sense navegador
//
//   · la llista d'activitats de tools/analitzador-respostes.html és la que hi ha
//     a les pàgines (si es toca un capítol o un repte, aquí es veu);
//   · el text que fa curs/revisio.js es torna a llegir igual a l'analitzador,
//     també si arriba tallat, sense salts de línia o enganxat dues vegades;
//   · l'analitzador llegeix .xlsx, .csv i cel·les enganxades;
//   · les conclusions surten com toca en casos petits fets a mà;
//   · sense ?revisio=1, cap pàgina no demana revisio.js.
//
// Com es veu i com es comporta a la pàgina només es pot provar al navegador:
// obre index.html?revisio=1.
// ════════════════════════════════════════════════════════════

const vm = require('vm');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const llegeix = (...p) => fs.readFileSync(path.join(__dirname, ...p), 'utf8');

let ok = 0, ko = 0;
function test(nom, cond, detall) {
  if (cond) { ok++; }
  else { ko++; console.log('  ✗ ' + nom + (detall !== undefined ? '  (' + (typeof detall === 'string' ? detall : JSON.stringify(detall)) + ')' : '')); }
}
const igual = (nom, a, b) => test(nom, JSON.stringify(a) === JSON.stringify(b), a);

// ── Càrrega: revisio.js sense document no arrenca; de l'analitzador, només el nucli ──
const ctx = vm.createContext({});
vm.runInContext(llegeix('curs', 'revisio.js'), ctx);
const REV = vm.runInContext('GGCAT_REVISIO', ctx);

const html = llegeix('tools', 'analitzador-respostes.html');
const nucli = (html.match(/<script id="nucli">([\s\S]*?)<\/script>/) || [])[1] || '';
const N = vm.runInContext(nucli + '\nNucli', vm.createContext({ TextDecoder, Blob, Response, DecompressionStream, Uint8Array, DataView, ArrayBuffer, console }));


// ── 1. Les activitats de l'analitzador són les de les pàgines ──
const net = s => s.replace(/<[^>]+>/g, '').replace(/&#39;|&apos;/g, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const reals = [];
for (let n = 0; fs.existsSync(path.join(__dirname, 'curs', 'capitol-' + n + '.html')); n++) {
  let k = 0;
  llegeix('curs', 'capitol-' + n + '.html').replace(/<!--[\s\S]*?-->/g, '').split(/<section class="chapter-section/).slice(1).forEach(sec => {
    const h2 = net((sec.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1] || '');
    (sec.match(/<div class="geogebra"[\s\S]*?<\/div>/g) || []).forEach(d => {
      const goal = (d.match(/data-goal-id="([^"]+)"/) || [])[1];
      reals.push(goal ? [goal, 'Exercici', 'ex'] : ['cap-' + n + '-' + (++k), h2, /data-readonly="true"/.test(d) ? 'mira' : 'lliure']);
    });
  });
}
const reptes = vm.runInNewContext(llegeix('curs', 'reptes-data.js') + '\nREPTES_DATA');
reptes.forEach(r => reals.push([r.goalId, r.titol, 'repte']));
const NOMS = vm.runInNewContext(llegeix('curs', 'capitols.js').match(/var CAPITOLS_DATA = (\[[\s\S]*?\n\]);/)[1]).map(c => c.titol);
igual('els noms dels capítols', N.CAPITOLS, NOMS);
test('mateix nombre d\'activitats', N.ACTIVITATS.length === reals.length, N.ACTIVITATS.length + ' a l\'analitzador, ' + reals.length + ' a les pàgines');
reals.forEach((a, i) => igual('activitat ' + a[0], N.ACTIVITATS[i], a));
if (JSON.stringify(N.ACTIVITATS) !== JSON.stringify(reals))
  console.log('\n  La llista ACTIVITATS de tools/analitzador-respostes.html ha de ser:\n' + reals.map(a => '    ' + JSON.stringify(a)).join(',\n') + '\n');


// ── 2. El text: anada i tornada ──
const estat = {
  codi: 'K7Q2M', general: 'Molt bé.\nHi falta un índex',
  r: {
    'repte-10a': { v: 'si', t: '', n: 'Polígon dinàmic' },
    'cap-2-ex':  { v: 'no', t: 'Primera línia\r\n\r\nsegona | amb barra', n: 'Exercici' },
    'cap-10-1':  { v: 'dubte', t: '  espais   de més ', n: 'Crear un lliscador: a | b' },
    'repte-2c':  { v: 'dubte', t: '', n: 'Duplicació del quadrat' },
    'cap-2-1':   { v: 'si', t: '', n: 'Recta per dos punts: Recta(A,B)' },
    'cap-3-1':   { v: '', t: 'escrit i després desmarcat', n: 'Res' }
  }
};
const text = REV.text(estat, '2027-01-15 10:32', 'tauleta | 1180x820 | Safari, iOS');
igual('el text, línia a línia', text.split('\n'), [
  'GGCAT-REVISIO 1 | K7Q2M | 2027-01-15 10:32 | tauleta | 1180x820 | Safari, iOS',
  '✓ | cap-2-1 | Recta per dos punts: Recta(A,B)',
  '✗ | cap-2-ex | Exercici | Primera línia / segona | amb barra',
  '? | cap-10-1 | Crear un lliscador: a / b | espais de més',
  '? | repte-2c | Duplicació del quadrat',
  '✓ | repte-10a | Polígon dinàmic',
  '? | general | El web en conjunt | Molt bé. / Hi falta un índex',
  'FI 6'
]);
const L = N.llegeixRevisio(text);
igual('capçalera', [L.codi, L.quan, L.aparell, L.mida, L.navegador], ['K7Q2M', '2027-01-15 10:32', 'tauleta', '1180x820', 'Safari, iOS']);
igual('valors', Object.entries(L.r).map(([id, x]) => id + ':' + x.v), ['cap-2-1:si', 'cap-2-ex:no', 'cap-10-1:dubte', 'repte-2c:dubte', 'repte-10a:si']);
igual('comentari amb barra vertical', L.r['cap-2-ex'].t, 'Primera línia / segona | amb barra');
igual('comentari general', L.general, 'Molt bé. / Hi falta un índex');
igual('sense avisos', L.avisos, []);
test('un text sense cap resposta', /\nFI 0$/.test(REV.text({ codi: 'AAAAA', general: '', r: {} }, 'x', 'y | z | w')));
for (let i = 0; i < 200; i++) if (!/^[2-9A-HJKMNP-Z]{5}$/.test(REV.nouCodi())) { test('codi de cinc lletres o xifres clares', false); break; }
test('el format del text és el que l\'analitzador coneix', REV.FORMAT === 1 && REV.MARCA === 'GGCAT-REVISIO');


// ── 3. Textos que arriben malament ──
const valors = x => Object.entries(x.r).map(([id, y]) => id + ':' + y.v + (y.t ? '=' + y.t : '')).join(' ') + (x.general ? ' g=' + x.general : '');
const tallat = N.llegeixRevisio(text.slice(0, text.indexOf('? | repte-2c')));
igual('tallat: avisa', tallat.avisos, ['el text ha arribat tallat']);
test('tallat: conserva el que ha arribat', Object.keys(tallat.r).length === 3);
igual('falta una línia del mig: avisa', N.llegeixRevisio(text.replace(/\n✓ \| repte-10a.*/, '')).avisos, ['hi ha d\'haver 6 línies i n\'hi ha 5']);
igual('sense salts de línia (pregunta de resposta curta)', valors(N.llegeixRevisio(text.replace(/\n/g, ' '))), valors(L));
igual('sense salts de línia: cap avís', N.llegeixRevisio(text.replace(/\n/g, ' ')).avisos, []);
igual('salts de línia de Windows', valors(N.llegeixRevisio(text.replace(/\n/g, '\r\n'))), valors(L));
const altre = REV.text({ codi: 'K7Q2M', general: '', r: { 'cap-1-1': { v: 'si', t: '', n: 'El pla' } } }, '2027-01-15 11:00', 'a | b | c');
igual('enganxat dues vegades: val l\'última', valors(N.llegeixRevisio(text + '\n' + altre)), 'cap-1-1:si');
igual('text afegit abans i després', N.llegeixRevisio('Hola, David!\n' + altre + '\nGràcies').general, 'Hola, David! / Gràcies');
igual('sense la primera línia', N.llegeixRevisio(altre.split('\n').slice(1).join('\n')).avisos, ['falta la primera línia del text']);
igual('símbols semblants', valors(N.llegeixRevisio('✔ | cap-1-1 | x\n✘ | cap-1-2 | x | mal\n❓ | cap-1-3 | x | dubte\nFI 3')), 'cap-1-1:si cap-1-2:no=mal cap-1-3:dubte=dubte');
const malLlegit = new TextDecoder('windows-1252').decode(Buffer.from(text, 'utf8'));
igual('UTF-8 llegit com a Windows-1252', valors(N.llegeixRevisio(malLlegit)), valors(L));
test('un text qualsevol no és una resposta', N.llegeixRevisio('M\'ha agradat molt el web!') === null && N.llegeixRevisio('') === null);


// ── 4. Fitxers: el mateix full en tots els formats ──
const cometes = c => /[",;\t\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
const comentat = REV.text({ codi: 'BBBBB', general: '', r: { 'cap-1-1': { v: 'no', t: 'Diu «correcte», però "no" ho és; ok?', n: 'El pla' } } }, '2027-01-15 10:40', 'ordinador | 1366x657 | Chrome, Windows');
const full = [['Marca de temps', 'Com et dius? (nom)', 'Enganxa aquí, si us plau, el text'], ['15/01/2027 10:33:01', 'Núria', text], ['15/01/2027 10:41:12', 'Martí', comentat]];
const csv = sep => full.map(f => f.map(cometes).join(sep)).join('\r\n');
const enter = s => N.descodifica(new Uint8Array(Buffer.from(s, 'utf8')).buffer);
igual('CSV amb comes', N.llegeixTaula(enter(csv(','))), full);
igual('CSV amb BOM', N.llegeixTaula(enter('\ufeff' + csv(','))), full);
igual('CSV amb punts i coma', N.llegeixTaula(enter(csv(';'))), full);
igual('cel·les enganxades (tabuladors)', N.llegeixTaula(csv('\t')), full);
igual('CSV en Windows-1252', N.llegeixTaula(N.descodifica(new Uint8Array(Buffer.from('Nom,Text\nN\xfaria,Bon dia', 'latin1')).buffer)), [['Nom', 'Text'], ['Núria', 'Bon dia']]);

// Un .xlsx com el que baixa de Google: un ZIP amb el text en una taula compartida
function zip(fitxers) {
  const locals = [], central = [];
  let on = 0;
  Object.entries(fitxers).forEach(([nom, cos], i) => {
    const n = Buffer.from(nom), brut = Buffer.from(cos, 'utf8'), metode = i % 2 ? 0 : 8;       // de les dues maneres
    const dades = metode ? zlib.deflateRawSync(brut) : brut, crc = zlib.crc32 ? zlib.crc32(brut) : 0;
    const cap = Buffer.alloc(26);
    cap.writeUInt16LE(20, 0); cap.writeUInt16LE(0x800, 2); cap.writeUInt16LE(metode, 4); cap.writeUInt32LE(crc, 10);
    cap.writeUInt32LE(dades.length, 14); cap.writeUInt32LE(brut.length, 18); cap.writeUInt16LE(n.length, 22);
    const l = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), cap, n, dades]);
    const c = Buffer.alloc(46); c.write('PK\x01\x02', 0, 'latin1'); c.writeUInt16LE(20, 4); cap.copy(c, 6, 0, 26); c.writeUInt32LE(on, 42);
    locals.push(l); central.push(Buffer.concat([c, n])); on += l.length;
  });
  const c = Buffer.concat(central), fi = Buffer.alloc(22);
  fi.write('PK\x05\x06', 0, 'latin1'); fi.writeUInt16LE(central.length, 8); fi.writeUInt16LE(central.length, 10); fi.writeUInt32LE(c.length, 12); fi.writeUInt32LE(on, 16);
  const b = Buffer.concat([...locals, c, fi]);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}
const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const llibre = {
  '[Content_Types].xml': '<Types/>',
  'xl/workbook.xml': '<?xml version="1.0"?><workbook><sheets><sheet state="visible" name="Buit" sheetId="1" r:id="rId4"/><sheet name="Respostes al formulari 1" sheetId="2" r:id="rId5"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId4" Type="x" Target="worksheets/sheet1.xml"/><Relationship Id="rId5" Type="x" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst>' + [full[0][0], full[0][1], full[0][2], 'Núria', text, 'Martí'].map(s => '<si><t xml:space="preserve">' + x(s) + '</t></si>').join('') +
    '<si><r><t>' + x(comentat.slice(0, 50)) + '</t></r><r><rPr><b/></rPr><t xml:space="preserve">' + x(comentat.slice(50)) + '</t></r></si></sst>',
  'xl/worksheets/sheet1.xml': '<worksheet><sheetData/></worksheet>',
  'xl/worksheets/sheet2.xml': '<worksheet><cols><col min="1" max="3" width="18.9"/></cols><sheetData>' +
    '<row r="1"><c r="A1" s="1" t="s"><v>0</v></c><c r="B1" s="1" t="s"><v>1</v></c><c r="C1" s="1" t="s"><v>2</v></c></row>' +
    '<row r="2"><c r="A2" s="2"><v>46402.43959490741</v></c><c r="B2" t="s"><v>3</v></c><c r="C2" t="s"><v>4</v></c><c r="D2" s="3"/></row>' +
    '<row r="3"/><row r="4"><c r="A4" s="2"><v>46402.4452777778</v></c><c r="C4" t="s"><v>6</v></c></row>' +
    '<row r="5"><c r="B5" t="inlineStr"><is><t>Pau &amp; Mar</t></is></c></row></sheetData></worksheet>'
};

// ── 5. Del full als professors ──
const E = N.extreu(full);
igual('troba les columnes i els noms', E.revisors.map(p => p.nom + ' ' + p.codi + ' fila ' + p.fila), ['Núria K7Q2M fila 2', 'Martí BBBBB fila 3']);
igual('cap avís', E.avisos, []);
const fa = (codi, hora, r, aparell = 'ordinador') => REV.text({ codi, general: '', r: Object.fromEntries(Object.entries(r).map(([id, v]) => [id, { v: v[0], t: v[1] || '', n: 'T' }])) }, '2027-01-15 ' + hora, aparell + ' | 1x1 | Chrome, Windows');
const rep = N.extreu([['Marca de temps', 'Adreça electrònica', 'Text', 'Quin curs fas?'], ['1', 'aina@x.cat', fa('AAAAA', '10:00', { 'cap-1-1': ['si'] }), '1r'], ['2', 'aina@x.cat', fa('AAAAA', '10:30', { 'cap-1-1': ['no', 'ara no va'] }), '1r'], ['3', 'joan@x.cat', 'No sé què he d\'enganxar', '2n'], ['', '', '', '']]);
igual('dues respostes del mateix navegador: val l\'última', rep.revisors.map(p => p.nom + ':' + p.r['cap-1-1'].v), ['aina:no']);
const avisos = (e, tot = true) => e.avisos.map(a => a(tot ? p => p.nom || p.codi : p => p.codi, tot));
igual('avisa de la repetida i de la fila que no es pot llegir', avisos(rep), ['aina ha enviat el formulari més d\'una vegada: compta la fila 3 i no la 2.',
  'No he pogut llegir la fila 4 («joan@x.cat · No sé què he d\'enganxar · 2n»): no hi ha el text copiat del web.']);
igual('els avisos de l\'informe no porten noms', avisos(rep, false), ['AAAAA ha enviat el formulari més d\'una vegada: compta la fila 3 i no la 2.', 'No he pogut llegir la fila 4: no hi ha el text copiat del web.']);
igual('altres preguntes del formulari', rep.revisors[0].altres, [['Quin curs fas?', '1r']]);
const bessons = N.extreu([['Nom', 'Text'], ['Aina', fa('AAAAA', '10:00', { 'cap-1-1': ['si'] })], ['Pol', fa('AAAAA', '10:30', { 'cap-1-1': ['si'], 'cap-1-2': ['no'] })]]);
test('mateix codi i dos noms: són dos professors, i avisa', bessons.revisors.length === 2 && /^Aina i Pol tenen el mateix codi \(AAAAA\)/.test(avisos(bessons)[0]), avisos(bessons));
igual('sense fila de títols', N.extreu([[fa('CCCCC', '10:00', { 'cap-1-1': ['si'] })]]).revisors.length, 1);
igual('enganxat a la pregunta equivocada', N.extreu([['Nom', 'Text'], ['Aina', fa('AAAAA', '10:00', { 'cap-1-1': ['si'] })], [fa('DDDDD', '10:00', { 'cap-1-1': ['si'] }), 'Pol']]).revisors.length, 2);
test('un full que no és del formulari', N.extreu([['a', 'b'], ['1', '2']]) === null && N.extreu([]) === null);


// ── 6. Conclusions en un cas petit ──
// 6 professors (3 amb tauleta). 2A: 3 ✗, tots de tauleta, i 3 ✓ · 3A: 2 ✗ · 5B: 1 ✗ · cap-1-1: 6 ✓ ·
// cap-1-2: 5 ✓ i un «?» · cap-1-3: 2 ✓ · la resta, sense opinions
const profes = [0, 1, 2, 3, 4, 5].map(i => {
  const t = i < 3, r = { 'cap-1-1': ['si'], 'cap-1-2': i === 4 ? ['dubte', 'Quina eina és?'] : ['si'], 'repte-2a': t ? ['no', i ? 'Un rombe és correcte' : ''] : ['si'] };
  if (i === 5) r['repte-5b'] = ['no', 'La pista no va'];
  if (i === 3 || i === 4) r['repte-3a'] = ['no', 'No em surt'];
  if (i < 2) r['cap-1-3'] = ['si'];
  return ['Prof' + i, fa('PR' + i + 'AA', '10:0' + i, r, t ? 'tauleta' : 'ordinador')];
});
const R = N.analitza(N.extreu([['Nom', 'Text'], ...profes]));
const ids = xs => xs.map(a => a.id).join(' ');
igual('totals', [R.T.profes, R.T.n, R.T.si, R.T.dubte, R.T.no, R.T.amb], [6, 23, 16, 1, 6, 6]);
igual('arregla primer: dos ✗ o més', ids(R.arregla), 'repte-2a repte-3a');
igual('per confirmar: un sol ✗', ids(R.confirma), 'repte-5b');
igual('el que més agrada (6 de 6 davant de 5 de 6)', ids(R.agrada), 'cap-1-1 cap-1-2');
igual('només falla amb tauleta', R.arregla.map(a => a.aparell), ['tauleta', '']);
igual('estats del mapa', ['cap-1-1', 'cap-1-2', 'cap-1-3', 'repte-2a', 'repte-5b', 'cap-9-1'].map(id => R.totes.find(a => a.id === id).estat), ['be', 'comenta', 'poques', 'arregla', 'confirma', 'cap']);
igual('titular', R.titular, 'Comença pel repte 2A: 3 de 6 professors diuen que no funciona bé');
const frases = R.conclusions.map(c => c.titol).join('\n');
['Arregla primer 2A i 3A.', '2A falla només en un tipus d\'aparell (tauleta).', 'Comprova 1 activitat més', 'El que més agrada', '1 ✗ o «?» no diu per què.'].forEach(f => test('conclusió: ' + f, frases.includes(f), frases));
R.conclusions.forEach(c => test('conclusió ben formada: ' + c.titol, /^[A-ZÀ-Ú0-9«]/.test(c.titol) && /[.]$/.test(c.titol) && /[.]$/.test(c.detall) && ['si', 'no', 'dubte'].includes(c.v), c));
const cap0 = N.analitza(N.extreu([['Nom', 'Text'], ['A', fa('AAAAA', '10:00', { 'cap-1-1': ['si'] })]]));
test('sense cap ✗, ho diu', /Cap error/.test(cap0.titular) && cap0.conclusions[0].titol === 'Ningú no ha trobat cap error.', cap0.titular);
const zero = N.analitza(N.extreu([['Nom', 'Text'], ['A', REV.text({ codi: 'AAAAA', general: 'Només això', r: {} }, 'x', 'a | b | c')]]));
test('només un comentari general', zero.T.n === 0 && zero.generals.length === 1 && /Encara no hi ha cap valoració/.test(zero.titular));
const nova = N.analitza(N.extreu([['Nom', 'Text'], ['A', '✓ | cap-11-1 | Un capítol nou\nFI 1']]));
test('una activitat que no és a la llista no es perd', nova.T.n === 1 && nova.totes.some(a => a.id === 'cap-11-1' && a.titol === 'Un capítol nou'));

const inf = N.informe(R);
test('l\'informe porta els comentaris i els codis', inf.includes('- repte-2a · Quadrat a l\'origen: ✓ 3 · ? 0 · ✗ 3 · els ✗ són tots de tauleta') && inf.includes('  - ✗ Un rombe és correcte (PR1AA, tauleta, Chrome, Windows)'), inf);
test('l\'informe no porta cap nom', !/Prof\d/.test(inf));

// ── 7. Estadística ──
test('Wilson: 11 de 12 passa davant de 3 de 3', N.wilson(11, 12) > N.wilson(3, 3));
test('Wilson: valor conegut (8 de 10 → 0,490)', Math.abs(N.wilson(8, 10) - 0.4902) < 0.0005, String(N.wilson(8, 10)));
const grups = (a, b) => [...a.map(k => ({ k, n: 20, g: 1 })), ...b.map(k => ({ k, n: 20, g: 0 }))];
test('permutacions: dos grups iguals', N.pValor(grups([2, 3, 2, 3, 2], [3, 2, 3, 2, 3])) > 0.3);
test('permutacions: dos grups ben separats', N.pValor(grups([9, 10, 11, 9, 10], [1, 0, 1, 2, 1])) < 0.02);
test('permutacions: un sol professor no fa una diferència', N.pValor(grups([18, 1, 1, 1, 1], [1, 1, 1, 1, 1])) > 0.3);
test('permutacions: sempre el mateix resultat', N.pValor(grups([5, 6, 7], [1, 2, 3])) === N.pValor(grups([5, 6, 7], [1, 2, 3])));

// ── 8. L'exemple amb dades inventades ──
const X = N.analitza(N.extreu(N.exemple()));
test('exemple: 20 professors, cap avís i conclusions', X.revisors.length === 20 && !X.avisos.length && X.conclusions.length > 5 && X.arregla.length > 0, X.avisos);
X.exemple = true;
test('exemple: l\'informe diu que són dades inventades', /INVENTADES/.test(N.informe(X).split('\n')[0]));

// ── 9. Sense ?revisio=1 no canvia res ──
const pagines = ['index.html', ...fs.readdirSync(path.join(__dirname, 'curs')).filter(f => f.endsWith('.html')).map(f => 'curs/' + f)];
pagines.forEach(f => test(f + ' no carrega revisio.js directament', !/<script[^>]+src="[^"]*revisio\.js/.test(llegeix(f))));
[['curs/capitols.js', 'revisio.js'], ['index.html', 'curs/revisio.js']].forEach(([f, src]) => {
  const s = llegeix(f), bloc = (s.match(/\(function\(\) \{\s*var actiu = [\s\S]*?\}\)\(\);/) || [])[0] || '';
  const prova = (search, desat) => {
    const posats = [], script = { src: 'https://ggcat.step-quiz.net/curs/capitols.js?v=12ab34cd' };
    vm.runInNewContext(bloc, { location: { search }, sessionStorage: { getItem: () => desat },
      document: { currentScript: script, createElement: () => ({}), head: { appendChild: e => posats.push(e.src) } } });
    return posats.join().replace(/\?v=\w+$/, '');
  };
  test(f + ': sense paràmetre, res', prova('', null) === '' && prova('?debug=1', null) === '');
  test(f + ': amb ?revisio=1, revisio.js', prova('?revisio=1', null) === src, prova('?revisio=1', null));
  test(f + ': amb el mode ja actiu, revisio.js', prova('', '1') === src);
});
test('cap enllaç a un formulari de Google', !/docs\.google\.com|forms\.gle/.test(llegeix('curs', 'revisio.js')));

// ── 4 bis. El .xlsx es llegeix de manera asíncrona ──
(async () => {
  try {
    const fulls = await N.llegeixXLSX(zip(llibre));
    igual('.xlsx: dos fulls', fulls.length, 2);
    igual('.xlsx: títols', fulls[1][0], full[0]);
    igual('.xlsx: text amb salts de línia', fulls[1][1][2], text);
    igual('.xlsx: text amb format a trossos i símbols', fulls[1][3][2], comentat);
    igual('.xlsx: cel·les buides i text a la cel·la', [fulls[1][3][1], fulls[1][4][1]], ['', 'Pau & Mar']);
    const e = N.extreu(fulls[1]);
    igual('.xlsx: professors', e.revisors.map(p => (p.nom || p.codi) + ' ' + p.temps), ['Núria 2027-01-15 10:33', 'BBBBB 2027-01-15 10:41']);
    await N.llegeixXLSX(new Uint8Array(40).buffer).then(() => test('.xlsx: un fitxer trencat dona error', false), er => test('.xlsx: un fitxer trencat dona error', /vàlid/.test(er.message)));
  } catch (er) { test('.xlsx: es llegeix', false, String(er && er.stack || er)); }

  console.log('');
  console.log(ko === 0
    ? '  ✓ REVISIÓ: TOTES LES COMPROVACIONS PASSEN (' + ok + '/' + ok + ')'
    : '  ✗ REVISIÓ: FALLADES ' + ko + '/' + (ok + ko));
  process.exit(ko ? 1 : 0);
})();
