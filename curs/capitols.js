// ════════════════════════════════════════════════════════
// curs/capitols.js — La interfície de les pàgines del curs (Ggcat)
//
// Barra lateral, zones de la pàgina, applets de GeoGebra, «Comprova» i glossari.
// Les pàgines criden, al final (l'esquelet el fa tools/generate-pages.js):
//   renderSidebar(num)        — barra lateral dels capítols, amb el ✓ dels fets
//   renderReptesSidebar(id)   — barra lateral dels reptes, per temes (id: «3b»)
//   renderSimuladors()        — zones de la pàgina i applets de GeoGebra
//   initSidebarToggle()       — botó ☰ al mòbil
//
// S'ha de carregar després de: glossari-data.js, glossari-exemples.js,
// geovalidator.js i validators.js (a les pàgines amb exercicis), progress.js,
// reptes-data.js (TEMES_DATA i REPTES_DATA), ordres.js i construccio.js.
// ════════════════════════════════════════════════════════


// ── Dades dels capítols ──────────────────────────────────
// goalId: identificador de l'exercici del capítol. Els reptes són a reptes-data.js,
// que surt de tools/pages/*.json.

var CAPITOLS_DATA = [
  { num: 0,  titol: 'Primers passos',                 arxiu: 'capitol-0.html',  goalId: 'cap-0-ex' },
  { num: 1,  titol: 'Benvingut a GeoGebra',          arxiu: 'capitol-1.html',  goalId: 'cap-1-ex' },
  { num: 2,  titol: 'Rectes i segments',              arxiu: 'capitol-2.html',  goalId: 'cap-2-ex' },
  { num: 3,  titol: 'Circumferències',                arxiu: 'capitol-3.html',  goalId: 'cap-3-ex' },
  { num: 4,  titol: 'Mesures',                        arxiu: 'capitol-4.html',  goalId: 'cap-4-ex' },
  { num: 5,  titol: 'Construccions clàssiques I',     arxiu: 'capitol-5.html',  goalId: 'cap-5-ex' },
  { num: 6,  titol: 'Construccions clàssiques II',    arxiu: 'capitol-6.html',  goalId: 'cap-6-ex' },
  { num: 7,  titol: 'Polígons',                       arxiu: 'capitol-7.html',  goalId: 'cap-7-ex' },
  { num: 8,  titol: 'Transformacions',                arxiu: 'capitol-8.html',  goalId: 'cap-8-ex' },
  { num: 9,  titol: 'Funcions i gràfiques',           arxiu: 'capitol-9.html',  goalId: 'cap-9-ex' },
  { num: 10, titol: 'Lliscadors i constr. dinàmiques',arxiu: 'capitol-10.html', goalId: 'cap-10-ex' },
];


// ── Sistema de progrés ───────────────────────────────────
// getProgress(), saveGoalCompleted(goalId) i isGoalCompleted(goalId) són a
// progress.js, un fitxer comú (step-quiz-commons) que cada pàgina carrega
// abans d'aquest. La clau de localStorage no ha canviat.

// Migració (11/11/2026): quatre reptes de la numeració antiga continuen a la
// graella amb la mateixa feina. Qui els tenia superats els conserva: es copia
// l'èxit a la clau nova. Les claus antigues es queden on són (no fan cap mal,
// i un èxit no es desgrava mai). progress.js és un fitxer comú: per això la
// migració és aquí.
var _REPTES_REANOMENATS = {
  'repte-3': 'repte-3a',
  'repte-5': 'repte-2a',
  'repte-8': 'repte-7a',
  'repte-9': 'repte-5b'
};

function migraProgresReptes() {
  if (typeof getProgress !== 'function' || typeof saveGoalCompleted !== 'function') return;
  var p = getProgress();
  for (var antic in _REPTES_REANOMENATS) {
    var nou = _REPTES_REANOMENATS[antic];
    if (p[antic] && !p[nou]) saveGoalCompleted(nou);
  }
}

migraProgresReptes();


// ── Últim capítol i últim repte visitats ─────────────────
// Cada pàgina desa quina és a localStorage (només en aquest navegador). Els enllaços
// «Capítols» i «Reptes» de la capçalera hi porten, en lloc d'anar al primer. La
// portada (index.html) llegeix les mateixes claus.

function _recordaPagina(tipus, ref) {
  try { localStorage.setItem('geocat_ultim_' + tipus, ref); } catch (e) {}
  _enllacaUltimes();
}

function _enllacaUltimes() {
  [['capitol', CAPITOLS_DATA, 'num'], ['repte', REPTES_DATA, 'id']].forEach(function(t) {
    var ref = null;
    try { ref = localStorage.getItem('geocat_ultim_' + t[0]); } catch (e) {}
    var pagina = t[1].filter(function(p) { return String(p[t[2]]) === ref; })[0];
    var enllac = document.querySelector('.curs-nav a[href^="' + t[0] + '-"]');
    if (pagina && enllac) enllac.setAttribute('href', pagina.arxiu);
  });
}
_enllacaUltimes();


// ── Barra lateral ────────────────────────────────────────

// Torna a pintar la barra lateral de la pàgina (després de superar un exercici)
var _repintaBarra = function() {};

function _marcaFet(goalId, progress) {
  return goalId && progress[goalId] ? '<span class="sidebar-check" aria-label="completat">✓</span>' : '';
}

function renderSidebar(currentNum) {
  var nav = document.getElementById('sidebar-nav');
  if (!nav) return;
  _repintaBarra = function() { renderSidebar(currentNum); };
  _recordaPagina('capitol', currentNum);
  var progress = getProgress();

  var html = '<div class="sidebar-section-title">Capítols</div>';
  html += '<ul class="sidebar-list">';
  CAPITOLS_DATA.forEach(function(c) {
    html += '<li class="sidebar-item' + (c.num === currentNum ? ' active' : '') + '">' +
      '<a href="' + c.arxiu + '">' + _marcaFet(c.goalId, progress) + c.num + '. ' + c.titol + '</a></li>';
  });
  nav.innerHTML = html + '</ul>';
}

// currentId: identificador de la casella («3b»), o res si no n'hi ha cap d'activa.
// Un desplegable per tema (només els temes que tenen algun repte), amb una
// entrada per casella: «3B · Títol». Tots plegats, tret del tema del repte
// actual. Si la barra es torna a pintar (després de «Comprova»), els temes que
// l'alumne hagi obert continuen oberts.

function renderReptesSidebar(currentId) {
  var nav = document.getElementById('sidebar-nav');
  if (!nav) return;
  _repintaBarra = function() { renderReptesSidebar(currentId); };
  var progress = getProgress();

  var actual = REPTES_DATA.filter(function(r) { return r.id === currentId; })[0];
  if (actual) _recordaPagina('repte', actual.id);
  var oberts = {};
  nav.querySelectorAll('details.sidebar-tema[open]').forEach(function(d) {
    oberts[d.getAttribute('data-tema')] = true;
  });

  var html = '<div class="sidebar-section-title">Reptes</div>';
  TEMES_DATA.forEach(function(tema) {
    var reptes = REPTES_DATA.filter(function(r) { return r.tema === tema.num; });
    if (!reptes.length) return;
    var obert = (actual && actual.tema === tema.num) || oberts[tema.num];
    html += '<details class="sidebar-tema" data-tema="' + tema.num + '"' + (obert ? ' open' : '') + '>';
    html += '<summary class="sidebar-tema-title">' + tema.num + ' · ' + tema.titol + '</summary>';
    html += '<ul class="sidebar-list">';
    reptes.forEach(function(r) {
      html += '<li class="sidebar-item' + (r.id === currentId ? ' active' : '') + '">' +
        '<a href="' + r.arxiu + '">' + _marcaFet(r.goalId, progress) +
          r.id.toUpperCase() + ' · ' + r.titol +
        '</a></li>';
    });
    html += '</ul></details>';
  });
  nav.innerHTML = html;
}

// Botó ☰ (mòbil)
function initSidebarToggle() {
  var toggle  = document.getElementById('sidebar-toggle');
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebar-overlay');
  if (!toggle || !sidebar) return;

  function posa(oberta) {
    sidebar.classList.toggle('open', oberta);
    if (overlay) overlay.classList.toggle('visible', oberta);
    toggle.setAttribute('aria-expanded', String(oberta));
  }
  toggle.addEventListener('click', function() { posa(!sidebar.classList.contains('open')); });
  if (overlay) overlay.addEventListener('click', function() { posa(false); });
}


// ── Zones de la pàgina ───────────────────────────────────
// Els capítols i els reptes es llegeixen per zones, cadascuna un desplegable
// gran amb una franja de color: capítols → Teoria · Exercici · Resum; reptes →
// Objectiu · Exercici · Pista. L'HTML ho diu a cada secció, amb
// <section data-zona="teoria">; les que van seguides amb el mateix nom formen una
// sola zona. Totes comencen obertes, menys la Pista.
var _ZONES = {
  teoria:   { icona: '📘', titol: 'Teoria' },
  exercici: { icona: '✏️', titol: 'Exercici' },
  resum:    { icona: '📌', titol: 'Resum' },
  objectiu: { icona: '🎯', titol: 'Objectiu' },
  pista:    { icona: '💡', titol: 'Pista' }
};

function _creaZona(tipus, seccions) {
  var z = _ZONES[tipus];
  var d = document.createElement('details');
  d.className = 'zona zona-' + tipus;
  d.open = tipus !== 'pista';
  d.innerHTML = '<summary class="zona-cap"><span class="zona-icona" aria-hidden="true">' + z.icona +
    '</span><span class="zona-titol">' + z.titol + '</span><span class="zona-ajuda"></span></summary>' +
    '<div class="zona-cos"></div>';
  var cos = d.querySelector('.zona-cos');
  seccions[0].parentNode.insertBefore(d, seccions[0]);
  seccions.forEach(function(s) { cos.appendChild(s); });
  var ajuda = d.querySelector('.zona-ajuda');
  function posaAjuda() { ajuda.textContent = d.open ? 'clica per tancar' : 'clica per obrir'; }
  d.addEventListener('toggle', posaAjuda);
  posaAjuda();
}

function _organitzaZones() {
  var grup = [];
  function zona(seccio) { return seccio.getAttribute('data-zona'); }
  document.querySelectorAll('.curs-content section[data-zona]').forEach(function(s) {
    var anterior = grup[grup.length - 1];
    if (anterior && (zona(anterior) !== zona(s) || s.previousElementSibling !== anterior)) {
      _creaZona(zona(anterior), grup);
      grup = [];
    }
    grup.push(s);
  });
  if (grup.length) _creaZona(zona(grup[0]), grup);
}

// Pista per passos: una llista de <div class="pista-pas">. Se'n veu la primera, i un
// botó va mostrant les altres, d'una en una.
function _pistesPerPassos() {
  document.querySelectorAll('section[data-zona="pista"]').forEach(function(pista) {
    var passos = pista.querySelectorAll('.pista-pas');
    if (passos.length < 2) return;
    var vistes = 0;
    var boto = document.createElement('button');
    boto.type = 'button';
    boto.className = 'ggb-btn pista-mes';
    function mostra() {
      vistes++;
      passos.forEach(function(p, i) { p.hidden = i >= vistes; });
      boto.textContent = 'Una altra pista (' + (vistes + 1) + ' de ' + passos.length + ')';
      if (vistes === passos.length) boto.remove();
    }
    boto.addEventListener('click', mostra);
    pista.appendChild(boto);
    mostra();
  });
}

// «Ara pots fer»: al resum d'un capítol, <p class="ara-pots" data-reptes="5a 6a"> es
// converteix en els enllaços a aquests reptes, amb el títol i el ✓ dels que ja són fets.
function _araPots() {
  var progress = getProgress();
  document.querySelectorAll('.ara-pots').forEach(function(p) {
    var ids = p.getAttribute('data-reptes').split(' ');
    p.innerHTML = '<strong>Ara pots fer:</strong> ' + ids.map(function(id) {
      var r = REPTES_DATA.filter(function(x) { return x.id === id; })[0];
      return '<a href="' + r.arxiu + '">' + r.id.toUpperCase() + ' · ' + r.titol +
        (progress[r.goalId] ? ' ✓' : '') + '</a>';
    }).join(' ');
  });
}


// ════════════════════════════════════════════════════════
// APPLETS DE GEOGEBRA
//
// deployggb.js es carrega síncronament al <head> de cada pàgina: GGBApplet ja
// existeix quan s'executa renderSimuladors(). Sense càrrega dinàmica ni cues.
//
// Cada <div class="geogebra" data-…> es converteix en un .geogebra-wrap, amb
// l'etiqueta, l'applet, la barra (estat, ✓ Comprova, ↺ Reinicia, Copia l'enllaç), el
// missatge de «Comprova» i el perquè. L'estat de cada applet és al mateix element:
//   wrapper._ggbCfg             → el que diuen els data-… (vegeu _llegeixConfig)
//   wrapper._ggbId              → id de l'applet i de l'element on es posa
//   wrapper._ggbApi             → API de GeoGebra, quan l'applet ja ha carregat
//   wrapper._inicials           → noms dels objectes que l'exercici ja dona fets
//   wrapper._ordresRebutjades   → ordres inicials que GeoGebra no ha acceptat
// i avisa, amb dos esdeveniments: «ggb-llest» (l'applet ha carregat) i «ggb-canvi»
// (detail: { tipus, nom }, vegeu _haCanviat).
// El provador (debug-tester.js) i el mode revisió (revisio.js) en llegeixen una part.
// ════════════════════════════════════════════════════════

var _ggbWidgetCount = 0;

// Focus inicial. En carregar, l'applet classic posa el cursor a la barra
// d'entrada («Entrada…») i el navegador baixa la pàgina fins allà: l'alumne no
// veu l'enunciat. El paràmetre preventFocus no ho evita. Per això, mentre
// l'alumne no hagi fet res a la pàgina (clic, tecla, roda, tocar la pantalla),
// qualsevol focus que agafi un applet es treu i la pàgina torna a dalt.
var _alumneHaInteractuat = false;
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function(ev) {
  document.addEventListener(ev, function(e) { if (e.isTrusted) _alumneHaInteractuat = true; }, true);
});

function _evitaFocusInicial(wrapper) {
  wrapper.addEventListener('focusin', function(e) {
    if (_alumneHaInteractuat) return;
    if (e.target && e.target.blur) e.target.blur();
    window.scrollTo(0, 0);
  });
}

// Teclat virtual de GeoGebra (tauletes i pantalles tàctils). En carregar, GeoGebra
// obre sol el seu teclat i tapa un terç de la pantalla; cap paràmetre de l'applet no
// ho evita. Si l'alumne encara no ha tocat res, es tanca amb el botó ✕ del mateix
// teclat (GeoGebra respon als esdeveniments de punter i de ratolí, no a click()).
// Quan l'alumne toca «Entrada…», el teclat torna a sortir.
function _tancaTeclatGeoGebra(sempre) {
  if (_alumneHaInteractuat && !sempre) return;
  document.querySelectorAll('.TabbedKeyBoard').forEach(function(k) {
    var r = k.getBoundingClientRect(), cs = getComputedStyle(k);
    if (cs.display === 'none' || cs.visibility === 'hidden' || r.height === 0 || r.top >= innerHeight) return;
    var b = k.querySelector('.closeTabbedKeyboardButton');
    if (!b) return;
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function(t) {
      var Ctor = (t.indexOf('pointer') === 0 && typeof PointerEvent === 'function') ? PointerEvent : MouseEvent;
      b.dispatchEvent(new Ctor(t, { bubbles: true, cancelable: true, view: window }));
    });
  });
}
function _vigilaTeclatGeoGebra(sempre) {
  [300, 1000, 2000, 3500].forEach(function(ms) { setTimeout(function() { _tancaTeclatGeoGebra(sempre); }, ms); });
}

// Noms dels objectes. Amb només la vista gràfica (sense la columna d'àlgebra),
// GeoGebra no mostra el nom dels punts, i els enunciats parlen d'A, B, C, f…
// Es fan visibles els noms dels punts, rectes, semirectes, circumferències i
// vectors: els que ja hi són en començar i els que crea l'alumne. Els costats dels
// polígons (segments) es deixen sense nom, perquè no s'omplin de lletres.
var _TIPUS_AMB_NOM = ['point', 'line', 'ray', 'circle', 'vector', 'ellipse', 'parabola', 'hyperbola', 'conic'];
function _posaNom(api, nom) {
  try { if (_TIPUS_AMB_NOM.indexOf(api.getObjectType(nom)) !== -1 && api.getVisible(nom)) api.setLabelVisible(nom, true); } catch (e) {}
}

// GeoGebra no disponible. deployggb.js i l'applet es carreguen de geogebra.org:
// sense connexió (o si el servidor no respon) el widget es quedaria per sempre a
// «carregant…». En aquest cas es mostra un avís dins el widget.
//   · si deployggb.js no s'ha carregat (GGBApplet no existeix), de seguida;
//   · si s'ha carregat però l'applet no arriba en _GGB_ESPERA_MS, en aquell
//     moment. Si l'applet arriba més tard, _alCarregar treu l'avís.
var _GGB_ESPERA_MS = 30000;

function _mostraErrorGeoGebra(wrapper) {
  if (wrapper._ggbApi || wrapper.querySelector('.ggb-error')) return;
  var box = document.createElement('div');
  box.className = 'ggb-error';
  box.setAttribute('role', 'alert');
  box.innerHTML =
    '<p><strong>No s\'ha pogut carregar GeoGebra.</strong></p>' +
    '<p>GeoGebra arriba des de geogebra.org: comprova la connexió a internet i torna-ho a provar.</p>' +
    '<button class="ggb-btn" type="button">↻ Torna a carregar la pàgina</button>';
  box.querySelector('button').addEventListener('click', function() { window.location.reload(); });
  document.getElementById(wrapper._ggbId).appendChild(box);
  _posaEstat(wrapper, 'sense GeoGebra', 'ggb-ko');
}


// ── Regió visible i mida ─────────────────────────────────

// La regió del pla que es veu ara: [xmin, xmax, ymin, ymax], o null.
function _regioVisible(api) {
  try {
    var v = JSON.parse(api.getViewProperties());
    var r = [v.xMin, v.xMin + v.width * v.invXscale, v.yMin, v.yMin + v.height * v.invYscale];
    return r.every(isFinite) && v.width > 0 && v.height > 0 ? r : null;
  } catch (e) { return null; }
}

// Fa visible una regió. Es conserva la mateixa escala als dos eixos (una circumferència
// ha de semblar una circumferència): es centra i s'eixampla pel costat que calgui.
function _aplicaRegio(api, r) {
  var xmin = r[0], xmax = r[1], ymin = r[2], ymax = r[3];
  try {
    var v = JSON.parse(api.getViewProperties());
    if (v.width > 0 && v.height > 0) {
      var s  = Math.max((xmax - xmin) / v.width, (ymax - ymin) / v.height);   // unitats per píxel
      var cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2;
      xmin = cx - s * v.width / 2;  xmax = cx + s * v.width / 2;
      ymin = cy - s * v.height / 2; ymax = cy + s * v.height / 2;
    }
  } catch (e) {}
  try { api.setCoordSystem(xmin, xmax, ymin, ymax); } catch (e) {}
}

// Vista inicial. data-view="xmin xmax ymin ymax" és la regió que ha de quedar
// visible (la construcció inicial i la solució). La vista per defecte de
// GeoGebra només mostra y entre −3.9 i 3.9, i molts triangles hi queden tallats.
function _aplicaVista(api, view) {
  if (!view) return;
  var r = view.trim().split(/[\s,]+/).map(Number);
  if (r.length !== 4 || !r.every(isFinite)) { console.warn('[Ggcat] data-view no vàlid:', view); return; }
  _aplicaRegio(api, r);
}

// Mida de l'applet: tota l'amplada disponible. Als portàtils de poca alçada (1366×768,
// 1280×720), l'applet i «Comprova» han de cabre sencers a la pantalla: com a molt
// l'alçada de la finestra − 230 px (capçalera, etiqueta, barra), i mai menys de 340.
function _midaApplet(wrapper) {
  var cfg = wrapper._ggbCfg, h = Math.round((parseInt(cfg.height, 10) || 420) * 1.1);
  if (!cfg.readonly) h = Math.max(340, Math.min(h, window.innerHeight - 230));
  return { w: wrapper.clientWidth || 640, h: h };
}

// Quan canvia l'amplada (en girar la tauleta, o la finestra), l'applet s'hi ajusta sense
// perdre la construcció, i la regió que es veia es continua veient. Si l'alumne no ha
// tocat la vista des de l'últim ajust, es parteix de la mateixa regió que llavors: si
// no, a cada gir la figura quedaria una mica més petita.
function _ajustaMida(wrapper) {
  var api = wrapper._ggbApi, mida = _midaApplet(wrapper);
  if (!api || !wrapper.clientWidth || Math.abs(mida.w - wrapper._amplada) < 2) return;
  wrapper._amplada = mida.w;
  var ara = _regioVisible(api), posada = wrapper._regioPosada;
  var tocada = !posada || !ara || ara.some(function(v, i) { return Math.abs(v - posada[i]) > 1e-6 * (ara[1] - ara[0]); });
  if (tocada) wrapper._regio = ara;

  var host = document.getElementById(wrapper._ggbId), escala = host.querySelector('.applet_scaler');
  host.style.width = '100%';
  host.style.height = mida.h + 'px';
  if (escala) { escala.style.width = mida.w + 'px'; escala.style.height = mida.h + 'px'; escala.style.transform = 'none'; }
  try { api.setSize(mida.w, mida.h); } catch (e) { return; }
  setTimeout(function() {                        // GeoGebra canvia la vista una mica després
    if (wrapper._regio) _aplicaRegio(api, wrapper._regio);
    wrapper._regioPosada = _regioVisible(api);
  }, 250);
}

function _vigilaMida(wrapper) {
  if (typeof ResizeObserver !== 'function') return;
  var espera;
  new ResizeObserver(function() {
    clearTimeout(espera);
    espera = setTimeout(function() { _ajustaMida(wrapper); }, 200);
  }).observe(wrapper);
}


// ── Creació ──────────────────────────────────────────────

function renderSimuladors() {
  _organitzaZones();
  _pistesPerPassos();
  _araPots();

  var wrappers = Array.prototype.map.call(document.querySelectorAll('.geogebra'), _creaWrapper);
  if (typeof GGBApplet === 'undefined') {
    console.warn('[Ggcat] deployggb.js no s\'ha carregat: GeoGebra no és disponible');
    wrappers.forEach(_mostraErrorGeoGebra);
    return;
  }
  wrappers.forEach(_injecta);
}

// Els atributs data-… d'un <div class="geogebra">
function _llegeixConfig(div) {
  function valor(nom) { return div.getAttribute('data-' + nom) || ''; }
  function llista(nom, separador) {
    return valor(nom).split(separador).map(function(s) { return s.trim(); }).filter(Boolean);
  }
  var goalId = valor('goal-id');
  var seccio = div.closest('.chapter-section');
  var prova = seccio && seccio.querySelector('pre[data-prova]');
  return {
    // Ordres de GeoGebra inicials, una per línia. En un «Prova-ho» són les que es veuen
    // al quadre, traduïdes.
    commands:  prova ? prova.textContent.split('\n').map(tradueixOrdreGlossari) : llista('commands', '\n'),
    fixed:     llista('fixed', ','),                 // objectes que no es poden moure
    readonly:  valor('readonly') === 'true',         // sense eines ni barra d'entrada
    goalId:    goalId,                               // és un exercici
    validator: (goalId && typeof VALIDATORS !== 'undefined' && VALIDATORS[goalId]) || null,
    app:       valor('app'),                         // 'graphing' per a les funcions
    tools:     valor('tools').trim(),                // paleta d'eines (customToolBar)
    view:      valor('view'),                        // regió que ha de quedar visible
    algebra:   valor('algebra') === 'true',          // es veu la columna d'àlgebra
    height:    valor('height') || '420',
    prova:     prova                                 // <pre> que es converteix en un quadre d'ordres
  };
}

function _creaWrapper(div) {
  var cfg = _llegeixConfig(div);
  var wrapper = document.createElement('div');
  wrapper.className = 'geogebra-wrap';
  wrapper._ggbCfg = cfg;
  wrapper._ggbId = 'ggb-w' + (_ggbWidgetCount++);

  _posaEtiqueta(wrapper);
  var host = document.createElement('div');
  host.id = wrapper._ggbId;
  host.className = 'ggb-applet';
  host.style.height = cfg.height + 'px';
  wrapper.appendChild(host);

  if (!cfg.readonly) wrapper.appendChild(_creaBarra(wrapper));
  if (cfg.goalId) {
    var fb = document.createElement('div');
    fb.className = 'simulador-feedback';
    fb.setAttribute('role', 'status');
    fb.setAttribute('data-goal-id', cfg.goalId);
    wrapper.appendChild(fb);
    _missatgeInicial(wrapper);
  }
  if (cfg.prova) _creaProvaHo(wrapper);
  _evitaFocusInicial(wrapper);
  div.replaceWith(wrapper);
  return wrapper;
}

// Etiqueta de sobre l'applet. L'alumne ha de saber si és per mirar o si hi ha de
// treballar. En un exemple per mirar, què s'hi pot moure no se sap fins que l'applet ha
// carregat: llavors api hi és.
function _posaEtiqueta(wrapper, api) {
  var cfg = wrapper._ggbCfg;
  var icona = '✍️', titol = 'Et toca a tu', detall = 'fes servir les eines o escriu ordres a «Entrada…»';
  if (cfg.prova) {
    icona = '✏️'; titol = 'Prova-ho'; detall = 'canvia les ordres de dalt i prem ▶ Executa';
  } else if (cfg.readonly) {
    var movibles = function(tipus) {
      return api ? (api.getAllObjectNames(tipus) || []).filter(function(n) { return api.isMoveable(n); }).length : 0;
    };
    var lliscadors = movibles('numeric');
    icona = '👁'; titol = 'Exemple per mirar'; detall = 'aquí no s\'hi escriuen ordres';
    if (movibles('point')) detall = 'pots moure\'n els punts, però ' + detall;
    else if (lliscadors) { icona = '🎚️'; titol = lliscadors > 1 ? 'Mou els lliscadors' : 'Mou el lliscador'; }
    else if (!api) detall = '';
  }
  var t = wrapper.querySelector('.ggb-etiqueta');
  if (!t) {
    var mira = cfg.readonly && !cfg.prova;
    wrapper.classList.add(mira ? 'ggb-mira' : 'ggb-treballa');
    t = document.createElement('div');
    t.className = 'ggb-etiqueta ' + (mira ? 'ggb-etiqueta-mira' : 'ggb-etiqueta-treballa');
    wrapper.insertBefore(t, wrapper.firstChild);
  }
  t.innerHTML = '<span aria-hidden="true">' + icona + '</span> <strong>' + titol + '</strong>' +
    (detall ? ' <span class="ggb-etiqueta-detall">— ' + detall + '</span>' : '');
}

function _creaBarra(wrapper) {
  var cfg = wrapper._ggbCfg;
  var tb = document.createElement('div');
  tb.className = 'ggb-toolbar';
  tb.innerHTML =
    '<span class="ggb-badge">carregant…</span>' +
    (cfg.validator ? '<button class="ggb-btn ggb-btn-primari ggb-btn-check" type="button">✓ Comprova</button>' : '') +
    '<button class="ggb-btn ggb-btn-reset" type="button">↺ Reinicia</button>' +
    (cfg.validator ? '<button class="ggb-btn ggb-btn-enllac" type="button" ' +
      'title="L\'enllaç porta la teva construcció a dins">🔗 Copia l\'enllaç</button>' : '');
  tb.querySelector('.ggb-btn-reset').addEventListener('click', function() { _demanaReinicia(wrapper, this); });
  if (cfg.validator) {
    tb.querySelector('.ggb-btn-check').addEventListener('click', function() { _comprova(wrapper); });
    tb.querySelector('.ggb-btn-enllac').addEventListener('click', function() { _copiaEnllac(wrapper); });
  }
  return tb;
}

// Un exemple amb <pre data-prova="…"> al costat: el codi es converteix en un quadre
// d'ordres (ordres.js) que actua sobre aquest applet.
function _creaProvaHo(wrapper) {
  var pre = wrapper._ggbCfg.prova;
  var quadre = creaQuadreOrdres(function(linies, acaba) {
    var api = wrapper._ggbApi;
    if (!api) { acaba(null); return; }
    api.reset();                                 // buida la construcció i conserva la vista
    _escoltaCanvis(wrapper);
    acaba(executaOrdres(api, linies));
  });
  quadre.posa(pre.textContent.split('\n'), pre.getAttribute('data-prova'));
  pre.replaceWith(quadre.el);
}

function _injecta(wrapper) {
  var cfg = wrapper._ggbCfg, mida = _midaApplet(wrapper);
  wrapper._amplada = mida.w;
  var params = {
    appName:             cfg.app || 'classic',
    width:               mida.w,
    height:              mida.h,
    showToolBar:         !cfg.readonly,
    // Barra d'entrada: només als applets on l'alumne construeix. Al classic cal
    // dir-li on va ('bottom'); al graphing és dins la vista d'àlgebra (_alCarregar).
    showAlgebraInput:    !cfg.readonly,
    algebraInputPosition: 'bottom',
    showMenuBar:         false,
    enableRightClick:    !cfg.readonly,
    enableLabelDrags:    !cfg.readonly,
    enableShiftDragZoom: true,
    showKeyboardOnFocus: false,
    // Que l'applet no agafi el focus en carregar: si no, el cursor va a la barra
    // d'entrada i el navegador baixa la pàgina fins allà.
    preventFocus:        true,
    language:            'ca',
    id:                  wrapper._ggbId,
    appletOnLoad:        function(api) { _alCarregar(wrapper, api); }
  };
  // Paleta d'eines: només si l'autor ha posat data-tools="...".
  // Format: IDs numèrics separats per espais, amb ',' '|' '||' per agrupar.
  // Veure https://geogebra.github.io/docs/reference/en/Toolbar/ per la llista.
  if (cfg.tools) params.customToolBar = cfg.tools;

  try {
    new GGBApplet(params, true).inject(wrapper._ggbId);
  } catch (e) {
    console.warn('[Ggcat] GeoGebra no s\'ha pogut injectar:', e);
  }
  setTimeout(function() { _mostraErrorGeoGebra(wrapper); }, _GGB_ESPERA_MS);
}

function _alCarregar(wrapper, api) {
  var cfg = wrapper._ggbCfg;
  console.log('[Ggcat] ✓ Applet ' + wrapper._ggbId + ' carregat OK');
  wrapper._ggbApi = api;
  var avis = wrapper.querySelector('.ggb-error');     // l'applet ha arribat tard
  if (avis) avis.remove();

  // Només Vista Gràfica (amaga la columna d'àlgebra de l'esquerra).
  // Excepció: als exercicis (goalId) amb l'app graphing. Allà la barra d'entrada
  // i les eines són dins el panell de l'esquerra, i amagar-lo deixaria l'alumne
  // sense manera de construir res.
  // data-algebra: columna d'àlgebra a l'esquerra (A) i vista gràfica (G).
  if (cfg.algebra) api.setPerspective('AG');
  else if (!(cfg.app === 'graphing' && cfg.goalId && !cfg.readonly)) api.setPerspective('G');

  // Eixos i graella sempre visibles
  api.evalCommand('ShowAxes(true)');
  api.evalCommand('ShowGrid(true)');

  _construccioInicial(wrapper);
  if (cfg.readonly) _posaEtiqueta(wrapper, api);

  // Tauleta: el teclat de GeoGebra no s'ha d'obrir sol en carregar
  _vigilaTeclatGeoGebra();
  _posaEstat(wrapper, 'llest', 'ggb-ready');
  _vigilaMida(wrapper);
  if (cfg.validator) _recuperaConstruccio(wrapper);
  wrapper.dispatchEvent(new CustomEvent('ggb-llest', { bubbles: true }));
}

// La figura que l'exercici ja dona feta: en carregar i en reiniciar
function _construccioInicial(wrapper) {
  var api = wrapper._ggbApi, cfg = wrapper._ggbCfg;

  // Les ordres que GeoGebra rebutja queden a wrapper._ordresRebutjades, que el
  // provador comprova (curs/debug-tester.js, «Demostracions dels capítols»).
  wrapper._ordresRebutjades = cfg.commands.filter(function(cmd) {
    try { return api.evalCommand(cmd) === false; } catch (e) {
      console.warn('[Ggcat] evalCommand error:', cmd, e);
      return false;
    }
  });
  cfg.fixed.forEach(function(lbl) {
    try { api.setFixed(lbl, true, true); api.setColor(lbl, 60, 100, 220); } catch (e) {}
  });
  _aplicaVista(api, cfg.view);

  var noms = api.getAllObjectNames() || [];
  noms.forEach(function(n) { _posaNom(api, n); });
  wrapper._inicials = noms;
  _escoltaCanvis(wrapper);
  // «Desfés» comença a comptar aquí: la figura inicial no es pot desfer (_haCanviat)
  if (noms.length && !cfg.readonly) try { api.setUndoPoint(); } catch (e) {}
}

// Si l'alumne ha creat algun objecte
function _hiHaFeina(wrapper) {
  try {
    return (wrapper._ggbApi.getAllObjectNames() || []).some(function(n) {
      return wrapper._inicials.indexOf(n) === -1;
    });
  } catch (e) { return false; }
}


// ── Canvis de la construcció ─────────────────────────────

// GeoGebra avisa dels canvis cridant una funció global pel seu nom. Es pot cridar més
// d'una vegada: primer treu les que ja hi hagués.
function _escoltaCanvis(wrapper) {
  var api = wrapper._ggbApi, prefix = wrapper._ggbId.replace(/-/g, '_') + '_';
  function escolta(quin, fn) {
    var nom = prefix + quin;
    window[nom] = fn;
    try { api['unregister' + quin + 'Listener'](nom); } catch (e) {}
    try { api['register' + quin + 'Listener'](nom); } catch (e) {}
  }
  escolta('Add', function(nom) { _posaNom(api, nom); _haCanviat(wrapper, 'nou', nom); });
  if (wrapper._ggbCfg.readonly) return;
  escolta('Update', function(nom) { _haCanviat(wrapper, 'canvi', nom); });
  escolta('Remove', function(nom) { _haCanviat(wrapper, 'esborrat', nom); });
  escolta('Client', function(e) {                // «Desfés» i «Refés» només avisen per aquí
    var tipus = e && (e.type || e[0]);
    if (tipus === 'undo') _haCanviat(wrapper, 'desfes');
    if (tipus === 'redo') _haCanviat(wrapper, 'refes');
  });
}

// tipus: 'nou', 'canvi', 'esborrat' (amb el nom de l'objecte), 'desfes' o 'refes'
function _haCanviat(wrapper, tipus, nom) {
  var api = wrapper._ggbApi;

  // GeoGebra comença l'historial de «Desfés» amb l'applet buit, abans de la figura
  // inicial. Si l'alumne hi arriba, es torna endavant: la figura donada no s'ha de perdre.
  if (tipus === 'desfes' && wrapper._inicials.length && !(api.getAllObjectNames() || []).length) api.redo();

  // Un «✓ Correcte» o un «✗ Incorrecte» deixa de ser cert quan la construcció canvia
  var estat = wrapper.querySelector('.ggb-badge');
  if (tipus !== 'nou' && estat && /ggb-(ok|ko)/.test(estat.className)) {
    _posaEstat(wrapper, 'llest', 'ggb-ready');
    _posaMissatge(wrapper, '');
  }
  _programaDesar(wrapper);
  wrapper.dispatchEvent(new CustomEvent('ggb-canvi', { bubbles: true, detail: { tipus: tipus, nom: nom } }));
}


// ── Comprova i Reinicia ──────────────────────────────────

function _posaEstat(wrapper, text, classe) {
  var estat = wrapper.querySelector('.ggb-badge');
  if (estat) { estat.textContent = text; estat.className = 'ggb-badge' + (classe ? ' ' + classe : ''); }
}

// classe: 'fb-ok', 'fb-ko' o res; html: el missatge
function _posaMissatge(wrapper, html, classe) {
  var fb = wrapper.querySelector('.simulador-feedback');
  if (fb) { fb.innerHTML = html; fb.className = 'simulador-feedback' + (classe ? ' ' + classe : ''); }
}

function _missatgeInicial(wrapper) {
  if (isGoalCompleted(wrapper._ggbCfg.goalId)) _posaMissatge(wrapper, '✓ Completat anteriorment.', 'fb-ok');
  else _posaMissatge(wrapper, '');
}

// L'exercici està superat: missatge amb l'enllaç a la pàgina següent, i el perquè
function superaExercici(wrapper, text) {
  var seguent = document.querySelector('.chapter-nav .btn-nav--next');
  _posaMissatge(wrapper, text + (seguent
    ? ' <a class="fb-seguent" href="' + seguent.getAttribute('href') + '">' + seguent.textContent.trim() + ' →</a>'
    : ''), 'fb-ok');
  var perque = document.querySelector('template.perque');      // només als reptes
  if (perque && !wrapper.querySelector('.ggb-perque')) {
    var caixa = document.createElement('div');
    caixa.className = 'ggb-perque';
    caixa.innerHTML = '<strong>El perquè</strong>';
    caixa.appendChild(perque.content.cloneNode(true));
    wrapper.appendChild(caixa);
  }
  saveGoalCompleted(wrapper._ggbCfg.goalId);
  _repintaBarra();
}

function _comprova(wrapper) {
  var api = wrapper._ggbApi;
  if (!api) return;
  _posaEstat(wrapper, '…');
  setTimeout(function() {
    // El validador torna true (correcte) o un text que diu què falta. Els ajudants de
    // geovalidator.js llegeixen l'applet a window.ggbApplet.
    var anterior = window.ggbApplet, res = false;
    window.ggbApplet = api;
    try { res = wrapper._ggbCfg.validator(api, GV); } catch (e) { console.warn('[Ggcat] validator error:', e); }
    window.ggbApplet = anterior;
    if (res === true) {
      _posaEstat(wrapper, '✓ Correcte', 'ggb-ok');
      superaExercici(wrapper, '✓ Correcte!');
    } else {
      _posaEstat(wrapper, '✗ Incorrecte', 'ggb-ko');
      _posaMissatge(wrapper, '', 'fb-ko');
      wrapper.querySelector('.simulador-feedback').textContent =
        '✗ Encara no és correcte. ' + (typeof res === 'string' && res ? res : 'Revisa la construcció.');
    }
  }, 100);
}

// Reinicia esborra la feina i l'historial de «Desfés». Si n'hi ha, el primer clic només
// demana confirmació, i el botó torna a ser com era al cap d'uns segons.
function _demanaReinicia(wrapper, boto) {
  if (!wrapper._ggbApi) return;
  clearTimeout(boto._espera);
  var segur = boto.classList.contains('ggb-btn-segur');
  function pregunta(si) {
    boto.classList.toggle('ggb-btn-segur', si);
    boto.textContent = si ? 'Segur? Torna-hi a clicar' : '↺ Reinicia';
  }
  if (!segur && _hiHaFeina(wrapper)) {
    pregunta(true);
    boto._espera = setTimeout(function() { pregunta(false); }, 5000);
    return;
  }
  pregunta(false);
  _reinicia(wrapper);
}

function _reinicia(wrapper) {
  var api = wrapper._ggbApi, goalId = wrapper._ggbCfg.goalId;
  try { api.reset(); } catch (e) {}
  _construccioInicial(wrapper);
  // El que hi hagi escrit a «Entrada…»
  wrapper.querySelectorAll('.ggb-applet input[type="text"], .ggb-applet input:not([type])').forEach(function(i) { i.value = ''; });
  _posaEstat(wrapper, 'llest', 'ggb-ready');
  if (goalId) {
    _missatgeInicial(wrapper);
    var perque = wrapper.querySelector('.ggb-perque');
    if (perque) perque.remove();
    Construccio.oblida(goalId);
  }
}


// ── La construcció, desada i en un enllaç (construccio.js) ──

// El provador carrega les pàgines amb ?debug=1: les construccions de prova no es desen
var _ES_PROVA = /[?&]debug=1/.test(location.search);

// Als exercicis amb «Comprova» es desa sola, una mica després de l'últim canvi, si hi ha
// alguna cosa feta
function _programaDesar(wrapper) {
  if (!wrapper._ggbCfg.validator || _ES_PROVA) return;
  clearTimeout(wrapper._esperaDesar);
  wrapper._esperaDesar = setTimeout(function() { _desa(wrapper); }, 800);
}

function _desa(wrapper) {
  if (!_hiHaFeina(wrapper)) return;
  var dada = Construccio.llegeix(wrapper._ggbApi, _regioVisible(wrapper._ggbApi));
  if (dada) Construccio.desa(wrapper._ggbCfg.goalId, dada);
}

function _posaConstruccio(wrapper, dada) {
  var api = wrapper._ggbApi;
  if (!Construccio.posa(api, dada)) return false;
  _escoltaCanvis(wrapper);
  if (dada.vista) _aplicaRegio(api, dada.vista);
  try { api.setUndoPoint(); } catch (e) {}
  _posaEstat(wrapper, 'llest', 'ggb-ready');
  return true;
}

// En carregar: si l'adreça porta una construcció (#c=…), s'obre. I si n'hi ha una de
// desada d'un altre dia, s'ofereix continuar-la.
function _recuperaConstruccio(wrapper) {
  var goalId = wrapper._ggbCfg.goalId;
  var codi = (location.hash.match(/^#c=(.+)$/) || [])[1];
  var dada = !_ES_PROVA && Construccio.desada(goalId);
  if (dada) _ofereixContinuar(wrapper, dada, codi ? 'No, gràcies' : 'Comença de nou');
  if (!codi) return;
  history.replaceState(null, '', location.pathname + location.search);
  Construccio.descodifica(codi).then(function(oberta) {
    if (!_posaConstruccio(wrapper, oberta)) throw new Error('no s\'ha pogut obrir');
    _posaMissatge(wrapper, 'Construcció oberta des d\'un enllaç.');
  }).catch(function() {
    _posaMissatge(wrapper, '⚠ Aquest enllaç no porta cap construcció que es pugui obrir. Potser s\'ha copiat a mitges.', 'fb-ko');
  });
}

function _ofereixContinuar(wrapper, dada, refus) {
  var avis = document.createElement('div');
  avis.className = 'ggb-continua';
  avis.innerHTML = '<span>Tens una construcció desada d\'aquest exercici.</span>' +
    '<button type="button" class="ggb-btn ggb-btn-primari">Continua on eres</button>' +
    '<button type="button" class="ggb-btn">' + refus + '</button>';
  var botons = avis.querySelectorAll('button');
  botons[0].addEventListener('click', function() { avis.remove(); _posaConstruccio(wrapper, dada); });
  botons[1].addEventListener('click', function() {
    avis.remove();
    if (!_hiHaFeina(wrapper)) Construccio.oblida(wrapper._ggbCfg.goalId);
  });
  wrapper.insertBefore(avis, wrapper.firstChild);
}

// L'enllaç porta la construcció darrere del «#»: qui l'obre la veu, en qualsevol ordinador
function _copiaEnllac(wrapper) {
  var api = wrapper._ggbApi, dada = api && Construccio.llegeix(api, _regioVisible(api));
  if (!dada) return;
  var enllac = Construccio.codifica(dada).then(function(codi) {
    return location.origin + location.pathname + '#c=' + codi;
  });
  _copiaText(enllac).then(function() {
    _posaMissatge(wrapper, 'Enllaç copiat. Enganxa\'l on vulguis: qui l\'obri veurà la teva construcció.');
  }, function() {                                // el navegador no deixa copiar: a mà
    enllac.then(function(text) {
      _posaMissatge(wrapper, 'Copia aquest enllaç: qui l\'obri veurà la teva construcció. <input class="ggb-enllac" type="text" readonly>');
      var camp = wrapper.querySelector('.ggb-enllac');
      camp.value = text;
      camp.select();
    });
  });
}

// promesa: la d'un text. El Safari només deixa copiar dins del mateix clic, i per això no
// es pot esperar que arribi el text: ClipboardItem accepta la promesa.
function _copiaText(promesa) {
  try {
    var blob = promesa.then(function(t) { return new Blob([t], { type: 'text/plain' }); });
    return navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
  } catch (e) { return Promise.reject(e); }
}


// ── Glossari ─────────────────────────────────────────────
// Un botó a la capçalera de totes les pàgines, també a l'índex, que obre una finestra

function _initGlossari() {
  var header = document.querySelector('.curs-header');
  if (!header) return;

  var btn = document.createElement('button');
  btn.className = 'glossari-curs-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Glossari');
  btn.innerHTML = '<span aria-hidden="true">📐</span><span class="glossari-curs-text"> Glossari</span>';
  (header.querySelector('.curs-header-actions') || header).appendChild(btn);

  var overlay = document.createElement('div');
  overlay.className = 'glossari-overlay';
  overlay.innerHTML = GLOSSARI_HTML;
  document.body.appendChild(overlay);

  // Totes les maneres de tancar-lo (✕, clic fora, Esc, el mateix botó) avisen amb
  // l'esdeveniment «glossari-tancat»: la propera vegada s'obre a la llista.
  function tanca() {
    if (!overlay.classList.contains('is-open')) return;
    overlay.classList.remove('is-open');
    overlay.dispatchEvent(new Event('glossari-tancat'));
  }
  btn.addEventListener('click', function() {
    if (overlay.classList.contains('is-open')) tanca(); else overlay.classList.add('is-open');
  });
  overlay.querySelector('#glossari-close').addEventListener('click', tanca);
  overlay.addEventListener('click', function(e) {
    if (e.target === overlay) tanca();
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') tanca();
  });

  _preparaExemplesGlossari(overlay);
}

// ── Exemples del glossari ────────────────────────────────
// Cada paraula del glossari (<code> de les graelles) és un enllaç a un exemple
// fet expressament (glossari-exemples.js). L'exemple s'obre dins la mateixa
// finestra: un quadre d'ordres (ordres.js) i un applet amb la vista algebraica (s'hi
// veuen els valors: àrees, distàncies…). Un sol applet per pàgina, creat el primer cop.

var _glossariApi = null, _glossariEspera = [];

function _preparaExemplesGlossari(overlay) {
  var modal = overlay.querySelector('.glossari-modal');
  var body  = overlay.querySelector('.glossari-body');

  var panell = document.createElement('div');
  panell.className = 'glossari-exemple';
  panell.hidden = true;
  panell.innerHTML =
    '<button type="button" class="glossari-tornar">← Torna al glossari</button>' +
    '<h3 class="glossari-exemple-titol"></h3>' +
    '<p class="glossari-exemple-desc"></p>' +
    '<div class="glossari-exemple-applet"><div id="ggb-glossari"></div></div>';
  body.parentNode.insertBefore(panell, body.nextSibling);

  var actual = null;
  var quadre = creaQuadreOrdres(function(linies, acaba) {
    _ambApiGlossari(panell, function(api) { acaba(api && _executaExempleGlossari(api, linies, actual.view)); });
  });
  panell.insertBefore(quadre.el, panell.querySelector('.glossari-exemple-applet'));

  function mostraLlista() {
    panell.hidden = true; body.hidden = false;
    modal.classList.remove('amb-exemple');
  }
  function obre(clau, desc) {
    actual = GLOSSARI_EXEMPLES[clau];
    panell.querySelector('.glossari-exemple-titol').textContent = clau;
    panell.querySelector('.glossari-exemple-desc').innerHTML = desc || '';
    quadre.posa(actual.codi, actual.prova);
    body.hidden = true; panell.hidden = false;
    modal.classList.add('amb-exemple');
    panell.scrollTop = 0;
    quadre.executa();
  }

  // Les paraules del glossari, convertides en botons
  body.querySelectorAll('.glossari-grid > code').forEach(function(c) {
    var clau = c.textContent.trim();
    if (!GLOSSARI_EXEMPLES[clau]) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'glossari-terme';
    b.title = 'Mira un exemple';
    var desc = c.nextElementSibling ? c.nextElementSibling.innerHTML : '';
    c.parentNode.insertBefore(b, c);
    b.appendChild(c);
    b.addEventListener('click', function() { obre(clau, desc); });
  });

  panell.querySelector('.glossari-tornar').addEventListener('click', mostraLlista);
  // En tancar el glossari (de qualsevol manera), la propera vegada torna a la llista
  overlay.addEventListener('glossari-tancat', mostraLlista);

  // Per al provador: executa tots els exemples i torna les línies que fallen
  window.GLOSSARI_PROVA_TOTS = function(fet) {
    var claus = Object.keys(GLOSSARI_EXEMPLES), out = {};
    overlay.classList.add('is-open');
    if (panell.hidden) obre(claus[0]);
    _ambApiGlossari(panell, function(api) {
      claus.forEach(function(k) {
        var ex = GLOSSARI_EXEMPLES[k];
        var errors = _executaExempleGlossari(api, ex.codi, ex.view);
        var indefinits = api.getAllObjectNames().filter(function(n) { return !api.isDefined(n); });
        if (errors.length || indefinits.length) out[k] = { linies: errors, indefinits: indefinits };
      });
      fet({ total: claus.length, fallen: out });
    });
  };
}

// Crida fet(api) quan l'applet del glossari està llest (el crea el primer cop), o
// fet(null) si GeoGebra no es pot carregar
function _ambApiGlossari(panell, fet) {
  if (_glossariApi) { fet(_glossariApi); return; }
  _glossariEspera.push(fet);
  if (_glossariEspera.length > 1) return;
  function avisa(api) {
    var cues = _glossariEspera; _glossariEspera = [];
    cues.forEach(function(f) { f(api); });
  }
  function crea() {
    var host = panell.querySelector('#ggb-glossari');
    var W = host.parentNode.offsetWidth || 640;
    new GGBApplet({
      appName: 'classic', width: W, height: 380, language: 'ca', id: 'ggb-glossari',
      showToolBar: false, showAlgebraInput: false, showMenuBar: false,
      enableRightClick: false, enableShiftDragZoom: true, errorDialogsActive: false,
      showKeyboardOnFocus: false, preventFocus: true,
      appletOnLoad: function(api) { _glossariApi = api; avisa(api); }
    }, true).inject('ggb-glossari');
  }
  if (typeof GGBApplet !== 'undefined') { crea(); return; }
  // Pàgines sense applets (l'índex del curs) no carreguen deployggb.js: el carreguem ara
  var sc = document.createElement('script');
  sc.src = 'https://www.geogebra.org/apps/deployggb.js';
  sc.onload = crea;
  sc.onerror = function() { avisa(null); };
  document.head.appendChild(sc);
}

// Comença de zero, executa les línies i torna els números de les que han fallat
function _executaExempleGlossari(api, linies, view) {
  try { api.newConstruction(); } catch (e) {}
  try { api.setPerspective('AG'); api.evalCommand('ShowAxes(true)'); api.evalCommand('ShowGrid(true)'); } catch (e) {}
  var errors = executaOrdres(api, linies);
  _aplicaVista(api, view);
  _vigilaTeclatGeoGebra(true);
  return errors;
}

_initGlossari();


// ── Mode revisió (?revisio=1) ────────────────────────────
// Per a professorat que prova el web: sota de cada activitat surten tres botons
// (✓ ✗ ?). Tot és a revisio.js, que només es carrega si l'adreça porta el
// paràmetre o si el mode ja és actiu en aquesta pestanya. index.html fa el mateix.
(function() {
  var actiu = /[?&]revisio=/.test(location.search);
  try { actiu = actiu || sessionStorage.getItem('ggcat_revisio') === '1'; } catch (e) {}
  if (!actiu) return;
  var s = document.createElement('script');
  s.src = 'revisio.js' + (document.currentScript.src.match(/\?v=\w+/) || [''])[0];   // la mateixa versió
  document.head.appendChild(s);
})();
