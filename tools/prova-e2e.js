#!/usr/bin/env node
// ════════════════════════════════════════════════════════
// tools/prova-e2e.js — Passa sol les proves del web amb el GeoGebra de debò
//
// GeoGebra es carrega sempre de geogebra.org, en l'última versió: un canvi allà pot trencar
// un repte sense que ningú toqui aquest repositori. Aquest script obre el provador
// (curs/index.html?debug=1), passa totes les proves (la solució correcta i la incorrecta de
// cada exercici, les demostracions dels capítols i els exemples del glossari) i acaba amb
// error si alguna falla dues vegades seguides.
//
// GitHub l'executa cada setmana (.github/workflows/e2e.yml) i avisa per correu si falla.
// A mà:
//   npm install --no-save playwright && npx playwright install chromium
//   node tools/prova-e2e.js                          # el web publicat
//   node tools/prova-e2e.js http://localhost:8000/   # una altra còpia del web
// ════════════════════════════════════════════════════════

const { chromium } = require('playwright');

const WEB = (process.argv[2] || 'https://ggcat.step-quiz.net/').replace(/\/*$/, '/');
const MAXIM_MS = 45 * 60 * 1000;        // totes les proves en són uns 20

const acabat = () => {
  const resum = document.getElementById('dbg-summary');
  return !!resum && !resum.classList.contains('dbg-summary-running');
};

// Les files del panell: { id: 'repte-3b', nom, be, detall }
const llegeixFiles = files => files.map(f => ({
  id: f.querySelector('[data-label] code').textContent,
  nom: f.querySelector('[data-label]').textContent.trim(),
  be: f.querySelector('[data-status]').textContent === '✓',
  detall: f.querySelector('[data-detail]').innerText.trim()
}));

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 900 } });
  await pagina.goto(WEB + 'curs/index.html?debug=1', { waitUntil: 'load' });

  async function passa(boto) {
    await pagina.locator(boto).evaluate(b => b.click());        // alguns són dins d'un desplegable tancat
    await pagina.waitForFunction(acabat, null, { timeout: MAXIM_MS, polling: 1000 });
    return pagina.locator('.dbg-result').evaluateAll(llegeixFiles);
  }

  console.log('Provant ' + WEB + ' …');
  const files = await passa('#dbg-all');
  if (!files.length) throw new Error('el provador no té cap prova');

  // El que ha fallat es torna a provar una vegada: podria ser la connexió
  const dolentes = files.filter(f => !f.be);
  const fallades = [];
  for (const f of dolentes.filter(x => !x.id.startsWith('demos-')))
    fallades.push(...(await passa('[data-test-goal="' + f.id + '"]')).filter(x => !x.be));
  if (dolentes.some(x => x.id.startsWith('demos-')))
    fallades.push(...(await passa('#dbg-demos')).filter(x => !x.be));

  const glossari = await pagina.evaluate(() => Promise.race([
    new Promise(fet => GLOSSARI_PROVA_TOTS(fet)),
    new Promise(fet => setTimeout(fet, 180000, { total: 0, fallen: { 'GeoGebra': 'no s\'ha carregat' } }))
  ]));
  for (const clau of Object.keys(glossari.fallen))
    fallades.push({ nom: 'Glossari: ' + clau, detall: JSON.stringify(glossari.fallen[clau]) });

  const versio = await pagina.evaluate(() => (_glossariApi ? _glossariApi.getVersion() : 'desconeguda'));
  await navegador.close();

  console.log('GeoGebra ' + versio + ': ' + files.length + ' proves i ' + glossari.total + ' exemples del glossari.');
  if (!fallades.length) { console.log('✓ Tot passa.'); return; }
  console.error('✗ Han fallat ' + fallades.length + ':');
  fallades.forEach(f => console.error('\n  ' + f.nom + '\n    ' + f.detall.replace(/\n/g, '\n    ')));
  process.exitCode = 1;
})().catch(e => { console.error('✗ No s\'han pogut passar les proves: ' + e.message); process.exit(1); });
