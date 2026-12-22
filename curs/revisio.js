// ════════════════════════════════════════════════════════
// curs/revisio.js — Mode revisió (?revisio=1)
//
// Per a professorat que prova el web. El web funciona igual, però sota de cada
// activitat (cada applet dels capítols i cada repte) surten tres botons:
//   ✓ M'agrada · ✗ No funciona bé · ? Vull comentar
// A la capçalera hi ha «Copia totes les respostes»: copia un text que el
// professor enganxa a un formulari de Google. Qui llegeix el full de càlcul del
// formulari és tools/analitzador-respostes.html.
//
// Qui el carrega: el final de capitols.js (pàgines de curs/) i index.html
// (portada), només si l'adreça porta ?revisio=… o si el mode ja és actiu en
// aquesta pestanya. Sense el paràmetre, aquest fitxer ni es demana.
//
//   ?revisio=1  activa el mode (dura fins que es tanca la pestanya)
//   ?revisio=0  el desactiva (també ho fa «Surt de la revisió»)
//
// Què es desa, i on:
//   sessionStorage.ggcat_revisio            '1' mentre el mode és actiu
//   localStorage.ggcat_revisio_respostes    les respostes d'aquest navegador
// Res no s'envia enlloc. No es toca el progrés de l'alumne (geocat_progress).
// ════════════════════════════════════════════════════════

// Adreça del formulari de Google (la de «Envia» → enllaç). Si és buida, el botó
// «Obre el formulari» no surt i el missatge diu que s'enganxi el text al formulari.
var FORMULARI_URL = '';


var GGCAT_REVISIO = (function() {

  var MODE  = 'ggcat_revisio';
  var CLAU  = 'ggcat_revisio_respostes';
  var AVIS  = 'ggcat_revisio_avis';        // localStorage: ja s'ha llegit la benvinguda
  var MARCA = 'GGCAT-REVISIO';             // primera paraula del text copiat: l'analitzador la busca
  var FORMAT = 1;                          // si canvia el format del text, cal pujar-lo i avisar l'analitzador

  var VALORS = {
    si:    { simbol: '✓', nom: 'M\'agrada' },
    no:    { simbol: '✗', nom: 'No funciona bé', demana: 'Què ha passat? Digues què has fet i què esperaves.' },
    dubte: { simbol: '?', nom: 'Vull comentar',  demana: 'Escriu el comentari:' }
  };


  // ── Text que es copia ────────────────────────────────────
  // Funcions sense DOM: test-revisio.js les comprova amb Node.
  //
  //   GGCAT-REVISIO 1 | K7Q2M | 2027-01-15 10:32 | ordinador | 1366x657 | Chrome, Windows
  //   ✓ | cap-1-1 | El pla de coordenades
  //   ✗ | cap-10-2 | Lliscadors en funcions | No hi ha eines
  //   ? | general | El web en conjunt | Falta un índex
  //   FI 3
  //
  // Una línia per activitat: símbol | identificador | títol | comentari (si n'hi
  // ha). «FI n» diu quantes línies hi ha d'haver: si el text arriba tallat, es nota.

  function neteja(s) {
    return String(s || '').replace(/\s*[\r\n]+\s*/g, ' / ').replace(/\s+/g, ' ').trim();
  }

  // Ordre del web: capítols (l'exercici, l'últim de cada un) i després reptes
  function ordre(id) {
    var m = /^cap-(\d+)-(\d+|ex)$/.exec(id);
    if (m) return +m[1] * 1000 + (m[2] === 'ex' ? 999 : +m[2]);
    m = /^repte-(\d+)([abc])$/.exec(id);
    return m ? 100000 + +m[1] * 1000 + 'abc'.indexOf(m[2]) : 900000;
  }

  function contestades(e) {
    return Object.keys(e.r).filter(function(id) { return VALORS[e.r[id].v]; })
      .sort(function(a, b) { return ordre(a) - ordre(b); });
  }

  function text(e, quan, aparell) {
    var linies = contestades(e).map(function(id) {
      var x = e.r[id], c = neteja(x.t);
      return VALORS[x.v].simbol + ' | ' + id + ' | ' + neteja(x.n).replace(/\|/g, '/') + (c ? ' | ' + c : '');
    });
    if (neteja(e.general)) linies.push('? | general | El web en conjunt | ' + neteja(e.general));
    return [MARCA + ' ' + FORMAT + ' | ' + e.codi + ' | ' + quan + ' | ' + aparell]
      .concat(linies, 'FI ' + linies.length).join('\n');
  }

  // Codi a l'atzar: distingeix les respostes d'un navegador sense dir de qui són.
  // Si algú envia el formulari dues vegades, l'analitzador només compta l'última.
  function nouCodi() {
    var lletres = '23456789ABCDEFGHJKMNPQRSTVWXYZ', codi = '';
    for (var i = 0; i < 5; i++) codi += lletres.charAt(Math.floor(Math.random() * lletres.length));
    return codi;
  }


  // ── Respostes desades ────────────────────────────────────
  // { codi, general, r: { 'cap-2-1': { v: 'si'|'no'|'dubte'|'', t: comentari, n: títol } } }

  var _memoria = null;     // només si el navegador no deixa desar

  function llegeix() {
    var e = _memoria;
    if (!e) try { e = JSON.parse(localStorage.getItem(CLAU)); } catch (x) {}
    if (!e || typeof e !== 'object' || !e.r || !e.codi) e = { codi: nouCodi(), general: '', r: {} };
    return e;
  }

  function escriu(e) {
    try { localStorage.setItem(CLAU, JSON.stringify(e)); _memoria = null; }
    catch (x) { _memoria = e; }
  }

  // Es torna a llegir abans de cada canvi: pot haver-hi el web obert en dues pestanyes
  function canvia(id, titol, camps) {
    var e = llegeix(), x = e.r[id] || { v: '', t: '' };
    x.n = titol;
    Object.keys(camps).forEach(function(k) { x[k] = camps[k]; });
    e.r[id] = x;
    escriu(e);
  }


  // ── Dades de l'aparell ───────────────────────────────────
  // Serveixen per saber si una cosa només falla a les tauletes o en un navegador.

  function aparell() {
    var ua = navigator.userAgent;
    var tactil = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    var tipus = !tactil ? 'ordinador' : (Math.min(screen.width, screen.height) < 600 ? 'mòbil' : 'tauleta');
    var nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' :
              /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'altre';
    var sis = /CrOS/.test(ua) ? 'ChromeOS' : /Android/.test(ua) ? 'Android' :
              /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && tactil) ? 'iOS' :
              /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Linux';
    return tipus + ' | ' + window.innerWidth + 'x' + window.innerHeight + ' | ' + nav + ', ' + sis;
  }

  function ara() {
    var d = new Date(), dos = function(n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()) + ' ' + dos(d.getHours()) + ':' + dos(d.getMinutes());
  }


  // ── Una tira de botons sota de cada activitat ────────────

  var ICONES = {
    si:    '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.6l3.3 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    no:    '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    dubte: '<span aria-hidden="true">?</span>'
  };
  function icona(v) { return '<span class="rev-icona rev-icona-' + v + '">' + ICONES[v] + '</span>'; }

  var tires = [];

  function creaTira(id, titol) {
    var t = document.createElement('div');
    t.className = 'rev-tira';
    t.id = 'rev-' + id;
    t.innerHTML =
      '<div class="rev-fila" role="group"><span class="rev-etiqueta">Revisió</span>' +
      Object.keys(VALORS).map(function(v) {
        return '<button type="button" class="rev-boto rev-boto-' + v + '" data-v="' + v + '" aria-pressed="false">' +
          icona(v) + VALORS[v].nom + '</button>';
      }).join('') + '</div>' +
      '<label class="rev-comentari" hidden><span></span><textarea rows="2"></textarea></label>';
    t.querySelector('.rev-fila').setAttribute('aria-label', 'Valora aquesta activitat: ' + titol);
    var area = t.querySelector('textarea');

    function pinta() {
      var x = llegeix().r[id] || { v: '', t: '' };
      t.querySelectorAll('.rev-boto').forEach(function(b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === x.v));
      });
      if (area.value !== (x.t || '') && document.activeElement !== area) area.value = x.t || '';
      var valor = VALORS[x.v];
      // Amb ✓ no cal escriure res; si ja hi havia un comentari escrit, no s'amaga
      t.querySelector('.rev-comentari').hidden = !valor || !(valor.demana || x.t);
      t.querySelector('.rev-comentari span').textContent = (valor && valor.demana) || 'Comentari:';
    }
    t.addEventListener('click', function(ev) {
      var b = ev.target.closest('.rev-boto');
      if (!b) return;
      var v = b.getAttribute('data-v'), abans = (llegeix().r[id] || {}).v;
      canvia(id, titol, { v: v === abans ? '' : v });     // un segon clic la treu
      pintaTot();
      if (v !== abans && VALORS[v].demana) area.focus();
    });
    area.addEventListener('input', function() { canvia(id, titol, { t: area.value }); pintaCapcalera(); });
    _aillaTeclat(t);
    _guardaFocus(area);
    tires.push(pinta);
    return t;
  }

  // Que les tecles que s'escriuen als comentaris no arribin a GeoGebra
  function _aillaTeclat(el) {
    ['keydown', 'keypress', 'keyup'].forEach(function(ev) {
      el.addEventListener(ev, function(e) { if (e.key !== 'Escape') e.stopPropagation(); });
    });
  }

  // Amb una connexió lenta, un applet pot acabar de carregar mentre el professor ja escriu,
  // i GeoGebra es queda el cursor. Si ningú no ha clicat l'applet ni ha premut Tab, es torna.
  var _clic = null, _tab = 0;
  function _guardaFocus(area) {
    area.addEventListener('blur', function(ev) {
      var applet = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest('.geogebra-wrap');
      if (!applet || (_clic && applet.contains(_clic)) || Date.now() - _tab < 500) return;
      setTimeout(function() { area.focus({ preventScroll: true }); }, 0);
    });
  }

  // Activitats d'aquesta pàgina. Els applets amb goalId fan servir el seu («cap-2-ex»,
  // «repte-5b»); els altres es numeren dins del capítol («cap-2-1», «cap-2-2»…).
  // Els mateixos identificadors són a la llista de tools/analitzador-respostes.html.
  function posaTires() {
    var cap = location.pathname.match(/capitol-(\d+)(\.html)?$/), n = 0;
    document.querySelectorAll('.curs-content .geogebra-wrap').forEach(function(w) {
      var goal = (w._ggbCfg && w._ggbCfg.goalId) || '';
      if (!goal && !cap) return;
      var h = /^repte-/.test(goal) ? document.querySelector('.chapter-header h1')
            : !goal ? w.closest('.chapter-section') && w.closest('.chapter-section').querySelector('h2') : null;
      var titol = h ? neteja(h.textContent) : 'Exercici';
      var t = creaTira(goal || 'cap-' + cap[1] + '-' + (++n), titol);
      // Germana de l'applet, no a dins: dins del wrapper, capitols.js treu el focus
      w.parentNode.insertBefore(t, w.nextSibling);
    });
  }


  // ── Capçalera: comptador i «Copia totes les respostes» ───

  var grup;

  function creaCapcalera() {
    var cap = document.querySelector('.curs-header, .topbar');
    if (!cap) return;
    grup = document.createElement('div');
    grup.className = 'rev-cap';
    grup.setAttribute('role', 'group');
    grup.setAttribute('aria-label', 'Mode revisió');
    grup.innerHTML =
      '<button type="button" class="rev-comptador" title="Mira les teves respostes"></button>' +
      '<button type="button" class="rev-copia">Copia totes les respostes</button>';
    grup.querySelector('.rev-comptador').addEventListener('click', function() { obrePanell(false); });
    grup.querySelector('.rev-copia').addEventListener('click', copia);
    var lloc = cap.querySelector('.curs-header-actions, .topbar-actions');
    if (lloc) lloc.insertBefore(grup, lloc.firstChild);
    else cap.insertBefore(grup, cap.querySelector('.glossari-curs-btn'));
    document.body.classList.add('rev-actiu');
  }

  function recompte(e) {
    var n = { si: 0, no: 0, dubte: 0 };
    contestades(e).forEach(function(id) { n[e.r[id].v]++; });
    return n;
  }

  function pintaCapcalera() {
    if (!grup) return;
    var n = recompte(llegeix()), b = grup.querySelector('.rev-comptador');
    b.innerHTML = '<span class="rev-comptador-nom">Revisió</span>' + Object.keys(VALORS).map(function(v) {
      return '<span class="rev-n">' + icona(v) + n[v] + '</span>';
    }).join('');
    b.setAttribute('aria-label', 'Les teves respostes: ' + n.si + ' m\'agrada, ' + n.no + ' no funciona bé, ' + n.dubte + ' comentaris');
  }

  function pintaTot() {
    tires.forEach(function(f) { f(); });
    pintaCapcalera();
    if (panell && panell.open) pintaPanell();
  }


  // ── Panell: el text copiat, la llista i el comentari general ──

  var panell = null;

  function creaPanell() {
    panell = document.createElement('dialog');
    panell.className = 'rev-panell';
    panell.setAttribute('aria-labelledby', 'rev-panell-titol');
    panell.innerHTML =
      '<div class="rev-panell-cap"><h2 id="rev-panell-titol">Les teves respostes</h2>' +
        '<button type="button" class="rev-tanca" aria-label="Tanca">✕</button></div>' +
      '<div class="rev-panell-cos">' +
        '<p class="rev-missatge" role="status"></p>' +
        '<p class="rev-formulari" hidden><a target="_blank" rel="noopener">Obre el formulari</a></p>' +
        '<p class="rev-falten" hidden></p>' +
        '<label class="rev-general"><span>Comentari general sobre el web (opcional)</span><textarea rows="2"></textarea></label>' +
        '<ul class="rev-llista"></ul>' +
        '<details class="rev-text"><summary>Mira el text que es copia</summary>' +
          '<textarea rows="8" readonly aria-label="Text que es copia"></textarea>' +
          '<p>Porta les teves respostes, un codi a l\'atzar, la data, la mida de la finestra i el navegador. No hi ha cap nom.</p></details>' +
        '<div class="rev-peu"><button type="button" class="rev-copia">Copia totes les respostes</button>' +
          '<button type="button" class="rev-nou">Comença de nou</button>' +
          '<button type="button" class="rev-surt">Surt de la revisió</button></div>' +
      '</div>';
    document.body.appendChild(panell);
    _aillaTeclat(panell);

    panell.querySelector('.rev-tanca').addEventListener('click', tancaPanell);
    panell.addEventListener('click', function(ev) { if (ev.target === panell) tancaPanell(); });
    panell.querySelector('.rev-copia').addEventListener('click', copia);
    panell.querySelector('.rev-surt').addEventListener('click', surt);
    // Si l'activitat és en aquesta mateixa pàgina, s'hi va sense tornar-la a carregar
    // (es perdria el que hi hagi construït a l'applet)
    panell.querySelector('.rev-llista').addEventListener('click', function(ev) {
      var a = ev.target.closest('a'), t = a && document.getElementById(a.hash.slice(1));
      if (!t) return;
      ev.preventDefault();
      tancaPanell();
      t.scrollIntoView({ block: 'center' });
    });
    var nou = panell.querySelector('.rev-nou'), segur = 0;
    nou.addEventListener('click', function() {
      if (!segur) {
        nou.textContent = 'Segur? S\'esborraran totes';
        segur = setTimeout(function() { segur = 0; nou.textContent = 'Comença de nou'; }, 5000);
        return;
      }
      clearTimeout(segur); segur = 0; nou.textContent = 'Comença de nou';
      escriu({ codi: nouCodi(), general: '', r: {} });
      panell.querySelector('.rev-general textarea').value = '';
      missatge('Fet: no hi ha cap resposta. Pots tornar a començar.');
      pintaTot();
    });
    panell.querySelector('.rev-general textarea').addEventListener('input', function() {
      var e = llegeix(); e.general = this.value; escriu(e);
      panell.querySelector('.rev-text textarea').value = text(llegeix(), ara(), aparell());
    });
  }

  function missatge(t) { panell.querySelector('.rev-missatge').textContent = t; }

  function pagina(id) {       // adreça de la pàgina d'una activitat, vista des d'aquesta
    var m = /^cap-(\d+)-/.exec(id), curs = location.pathname.indexOf('/curs/') !== -1 ? '' : 'curs/';
    return curs + (m ? 'capitol-' + m[1] : id) + '.html?revisio=1#rev-' + id;
  }
  function etiqueta(id) {
    var m = /^cap-(\d+)-/.exec(id);
    return m ? 'Capítol ' + m[1] : 'Repte ' + id.slice(6).toUpperCase();
  }

  function pintaPanell() {
    var e = llegeix(), ids = contestades(e), ul = panell.querySelector('.rev-llista');
    ul.textContent = '';
    ids.forEach(function(id) {
      var x = e.r[id], li = document.createElement('li'), a = document.createElement('a');
      li.innerHTML = icona(x.v);
      a.href = pagina(id);
      a.textContent = etiqueta(id) + ' · ' + x.n;
      li.appendChild(a);
      if (neteja(x.t)) {
        var p = document.createElement('span');
        p.className = 'rev-llista-text';
        p.textContent = x.t;
        li.appendChild(p);
      }
      ul.appendChild(li);
    });
    var buits = ids.filter(function(id) { return e.r[id].v === 'dubte' && !neteja(e.r[id].t); });
    var falten = panell.querySelector('.rev-falten');
    falten.hidden = !buits.length;
    falten.textContent = buits.length
      ? 'Has marcat «?» sense escriure res a: ' + buits.map(function(id) { return etiqueta(id) + ' (' + e.r[id].n + ')'; }).join(', ') + '.' : '';
    var g = panell.querySelector('.rev-general textarea');
    if (document.activeElement !== g) g.value = e.general || '';
    panell.querySelector('.rev-text textarea').value = text(e, ara(), aparell());
  }

  function obrePanell(copiat) {
    if (!panell) creaPanell();
    var n = contestades(llegeix()).length;
    if (!copiat) missatge(n
      ? 'Portes ' + n + (n === 1 ? ' activitat valorada.' : ' activitats valorades.') + ' Es desen soles en aquest navegador.'
      : 'Encara no has valorat cap activitat. Els tres botons són sota de cada applet dels capítols i sota de cada repte.');
    pintaPanell();
    if (!panell.open) { if (panell.showModal) panell.showModal(); else panell.setAttribute('open', ''); }
  }
  function tancaPanell() {
    if (panell.close) panell.close(); else panell.removeAttribute('open');
    pintaTot();
  }

  function copia() {
    var e = llegeix(), t = text(e, ara(), aparell());
    obrePanell(false);
    panell.querySelector('.rev-formulari').hidden = true;
    if (!contestades(e).length && !neteja(e.general)) return;      // res per copiar: ho diu el panell
    function fet() {
      var ambElDit = window.matchMedia && matchMedia('(pointer: coarse)').matches;
      missatge('Copiat. Ara ' + (FORMULARI_URL ? 'obre el formulari' : 'ves al formulari') + ' i enganxa-hi el text (' +
        (ambElDit ? 'mantén el dit premut i tria «Enganxa»' : 'Ctrl+V, o Cmd+V en un Mac') + ').');
      if (FORMULARI_URL) {
        panell.querySelector('.rev-formulari a').href = FORMULARI_URL;
        panell.querySelector('.rev-formulari').hidden = false;
      }
    }
    function aMa() {       // el navegador no ha deixat: el text queda seleccionat
      var d = panell.querySelector('.rev-text'), a = d.querySelector('textarea');
      d.open = true; a.value = t; a.focus(); a.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (x) {}
      if (ok) fet();
      else missatge('El navegador no ha deixat copiar. El text és aquí sota, seleccionat: copia\'l amb Ctrl+C i enganxa\'l al formulari.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fet, aMa);
    else aMa();
  }


  // ── Benvinguda ───────────────────────────────────────────

  function benvinguda() {
    var vist = null;
    try { vist = localStorage.getItem(AVIS); } catch (x) {}
    if (vist) return;
    var b = document.createElement('div');
    b.className = 'rev-benvinguda';
    b.setAttribute('role', 'note');
    b.innerHTML =
      '<p><strong>Mode revisió.</strong> Fes servir el web com ho faria un alumne. Sota de cada activitat hi ha tres botons: ' +
      '<span class="rev-n">' + icona('si') + 'm\'agrada,</span> <span class="rev-n">' + icona('no') + 'no funciona bé</span> i ' +
      '<span class="rev-n">' + icona('dubte') + 'vull comentar.</span> Les respostes es desen soles. Quan acabis, ' +
      'prem <strong>«Copia totes les respostes»</strong> i enganxa el text al formulari.</p>' +
      '<button type="button" class="rev-entesos">Entesos</button>';
    b.querySelector('button').addEventListener('click', function() {
      try { localStorage.setItem(AVIS, '1'); } catch (x) {}
      b.remove();
    });
    var main = document.querySelector('.curs-content');
    if (main) main.insertBefore(b, main.firstChild);
    else { var cap = document.querySelector('.curs-header, .topbar'); cap.parentNode.insertBefore(b, cap.nextSibling); }
  }


  // ── El mode es conserva d'una pàgina a l'altra ───────────
  // sessionStorage ja ho fa dins de la pestanya. A més, els enllaços interns porten
  // ?revisio=1, perquè també funcioni si s'obren en una altra pestanya.

  function posaParametre(ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (!a || a.origin !== location.origin || /(^|[?&])revisio=/.test(a.search)) return;
    if (/\/LICENSE$|\.(?!html$)[a-z0-9]+$/i.test(a.pathname)) return;      // no és una pàgina del web
    a.search = (a.search ? a.search + '&' : '?') + 'revisio=1';
  }

  function senseParametre() {
    var q = location.search.replace(/([?&])revisio=[^&]*(&|$)/, function(_, abans, despres) { return despres ? abans : ''; });
    return location.pathname + (q === '?' ? '' : q);
  }

  function surt() {
    try { sessionStorage.removeItem(MODE); } catch (x) {}
    location.href = senseParametre();
  }

  // Un enllaç del panell porta a la tira d'una activitat (#rev-cap-2-1), que en
  // carregar la pàgina encara no hi és. I mentre l'alumne no toca res, capitols.js
  // torna la pàgina a dalt cada cop que un applet agafa el focus (_evitaFocusInicial).
  function vesALaTira() {
    var desti = /^#rev-[\w-]+$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (!desti) return;
    var hi = function() { desti.scrollIntoView({ block: 'center' }); };
    var prou = function() { document.removeEventListener('focusin', hi); };
    hi();
    document.addEventListener('focusin', hi);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function(ev) {
      document.addEventListener(ev, prou, { capture: true, once: true });
    });
  }


  // ── Estils ───────────────────────────────────────────────
  // Blanc i negre, perquè es vegi que no forma part del que veu l'alumne. Les mides
  // de lletra són les del web (--fs-*). A la capçalera no canvia l'alçada de res; en
  // pantalles estretes, on no hi cap, el grup passa a ser una barra a baix.
  var CSS = [
    '.rev-tira{border:2px solid #18181b;border-radius:8px;background:#fff;color:#18181b;padding:6px 8px;margin:0 0 1.4rem;max-width:800px;scroll-margin:120px}',
    '.zona .geogebra-wrap + .rev-tira{margin-top:-.35rem}',
    '.rev-fila{display:flex;flex-wrap:wrap;align-items:center;gap:6px}',
    '.rev-etiqueta{font-size:var(--fs-sm);font-weight:700;background:#18181b;color:#fff;border-radius:4px;padding:2px 8px;margin-right:4px}',
    '.rev-boto{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:4px 12px 4px 7px;border:1px solid #a1a1aa;border-radius:18px;background:#fff;color:#18181b;font:400 var(--fs-md)/1.2 var(--mono);cursor:pointer}',
    '.rev-boto:hover{border-color:#18181b}',
    '.rev-boto[aria-pressed="true"]{font-weight:700;color:#fff;border-color:transparent}',
    '.rev-boto-si[aria-pressed="true"]{background:#15803d}.rev-boto-no[aria-pressed="true"]{background:#b91c1c}.rev-boto-dubte[aria-pressed="true"]{background:#f59311;color:#18181b}',
    '.rev-icona{display:inline-grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;color:#fff;font:700 15px/1 var(--mono)}',
    '.rev-icona-si{background:#15803d}.rev-icona-no{background:#b91c1c}.rev-icona-dubte{background:#f59311;color:#18181b}',
    '.rev-boto[aria-pressed="true"] .rev-icona{background:#fff;color:#18181b}.rev-boto-si[aria-pressed="true"] .rev-icona{color:#15803d}.rev-boto-no[aria-pressed="true"] .rev-icona{color:#b91c1c}',
    '.rev-comentari{display:block;margin-top:8px}.rev-comentari span,.rev-general span{display:block;font-size:var(--fs-sm);margin-bottom:3px}',
    '.rev-tira textarea,.rev-panell textarea{display:block;width:100%;padding:6px 9px;border:1px solid #71717a;border-radius:6px;background:#fff;color:#18181b;font:400 var(--fs-md)/1.5 var(--mono);resize:vertical}',
    '.rev-tira :focus-visible,.rev-cap :focus-visible,.rev-panell :focus-visible,.rev-benvinguda :focus-visible{outline:3px solid #2563eb;outline-offset:2px}',

    '.rev-cap{display:flex;align-items:center;gap:6px}',
    '.curs-header > .rev-cap{margin-left:auto}.curs-header > .rev-cap + .glossari-curs-btn{margin-left:0}',
    '.rev-comptador,.rev-copia,.rev-nou,.rev-surt,.rev-entesos{font:700 var(--fs-sm)/1 var(--mono);min-height:28px;padding:0 10px;border:1px solid #18181b;border-radius:4px;cursor:pointer;white-space:nowrap}',
    '.rev-comptador,.rev-nou,.rev-surt{background:#fff;color:#18181b}.rev-copia,.rev-entesos{background:#18181b;color:#fff}',
    '.rev-comptador{display:inline-flex;align-items:center;gap:8px}',
    '.rev-comptador:hover,.rev-nou:hover,.rev-surt:hover{background:#f4f4f5}.rev-copia:hover,.rev-entesos:hover{background:#3f3f46}',
    '.rev-n{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;vertical-align:bottom}',
    '.rev-comptador .rev-icona,.rev-benvinguda .rev-icona{width:16px;height:16px;font-size:11px}.rev-comptador svg,.rev-benvinguda svg{width:10px;height:10px}',
    'body.dark .rev-cap .rev-copia{border-color:#a1a1aa}',

    '.rev-benvinguda{display:flex;align-items:center;gap:16px;background:#18181b;color:#fff;padding:12px 16px;font-size:var(--fs-md);line-height:1.6}',
    '.rev-benvinguda p{margin:0;flex:1}.rev-benvinguda .rev-entesos{background:#fff;color:#18181b;min-height:36px;flex:none}',
    '.curs-content > .rev-benvinguda{border-radius:8px;margin-bottom:1.5rem;max-width:974px}',

    '.rev-panell{margin:auto;width:min(720px,94vw);max-height:88vh;padding:0;border:2px solid #18181b;border-radius:10px;background:#fff;color:#18181b;font:400 var(--fs-md)/1.6 var(--mono);overflow:hidden}',
    '.rev-panell[open]{display:flex;flex-direction:column}.rev-panell::backdrop{background:rgba(0,0,0,.45)}',
    '.rev-panell-cap{display:flex;align-items:center;justify-content:space-between;padding:10px 12px 10px 18px;border-bottom:1px solid #d4d4d8}',
    '.rev-panell h2{font-size:var(--fs-lg);margin:0}.rev-tanca{width:36px;height:36px;border:0;background:none;color:inherit;font-size:var(--fs-lg);cursor:pointer}',
    '.rev-panell-cos{padding:14px 18px 18px;overflow-y:auto}.rev-panell p{margin:0 0 .8rem}',
    '.rev-missatge{font-weight:700}.rev-falten{background:#fff4e0;border-radius:6px;padding:8px 12px}',
    '.rev-formulari a{display:inline-flex;align-items:center;min-height:40px;padding:0 18px;border-radius:6px;background:#2563eb;color:#fff;font-weight:700;text-decoration:none}',
    '.rev-llista{list-style:none;margin:14px 0;padding:0}.rev-llista li{display:grid;grid-template-columns:22px minmax(0,1fr);gap:0 10px;align-items:start;padding:7px 0;border-top:1px solid #e4e4e7}',
    '.rev-llista a{color:#1d4ed8;overflow-wrap:anywhere}.rev-llista-text{grid-column:2;white-space:pre-wrap;overflow-wrap:anywhere}',
    '.rev-text{margin:0 0 14px}.rev-text summary{cursor:pointer}.rev-text textarea{margin:8px 0;font-size:var(--fs-sm)}.rev-text p{font-size:var(--fs-sm)}',
    '.rev-peu{display:flex;flex-wrap:wrap;gap:8px}.rev-peu button{min-height:40px}',
    '.rev-tira [hidden],.rev-panell [hidden]{display:none}',

    // Tauleta vertical i mòbil: els tres botons, tan junts com es pugui
    '@media (max-width:900px){.rev-etiqueta{display:none}.rev-boto{font-size:var(--fs-sm)}}',
    // Amb el dit: botons de 44 px, i lletra de 16 px als quadres de text (amb menys, Safari
    // de l'iPad i de l'iPhone amplia la pàgina quan s'hi comença a escriure)
    '@media (pointer:coarse){.rev-boto{min-height:44px;border-radius:22px}.rev-tira textarea,.rev-panell textarea{font-size:16px}}',
    '@media (max-width:800px){',
    '  .rev-cap{position:fixed;left:0;right:0;bottom:0;z-index:100;background:#fff;color:#18181b;border-top:2px solid #18181b;padding:6px 10px calc(6px + env(safe-area-inset-bottom,0px))}',
    '  .rev-cap button{min-height:44px}.rev-cap .rev-copia{flex:1;white-space:normal;line-height:1.25}.rev-comptador-nom{display:none}',
    '  body.rev-actiu{padding-bottom:60px}',
    '  .rev-benvinguda{flex-direction:column;align-items:flex-start;gap:10px}',
    '}',
    // Al mòbil, la capçalera del web és més ampla que la pantalla (420 px) i eixampla tota la
    // pàgina: la barra de baix quedaria mig fora. Aquí el que sobra es desplaça dins la capçalera.
    '@media (max-width:480px){.curs-header{overflow-x:auto;overflow-y:hidden;scrollbar-width:none}}'
  ].join('\n');


  // ── Arrencada ────────────────────────────────────────────

  function inicia() {
    if (window.top !== window) return;        // el provador (?debug=1) obre les pàgines en iframes
    var m = /[?&]revisio=([^&]*)/.exec(location.search);
    if (m && m[1] !== '1') {                  // ?revisio=0
      try { sessionStorage.removeItem(MODE); } catch (x) {}
      history.replaceState(null, '', senseParametre() + location.hash);
      return;
    }
    if (m) try { sessionStorage.setItem(MODE, '1'); } catch (x) {}

    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    escriu(llegeix());                        // fixa el codi des del primer moment
    creaCapcalera();
    posaTires();
    benvinguda();
    pintaTot();
    vesALaTira();
    ['pointerdown', 'click', 'keydown', 'contextmenu'].forEach(function(ev) {
      document.addEventListener(ev, posaParametre, true);
    });
    document.addEventListener('pointerdown', function(ev) { _clic = ev.target; }, true);
    document.addEventListener('keydown', function(ev) { if (ev.key === 'Tab') _tab = Date.now(); }, true);
    window.addEventListener('storage', function(ev) { if (ev.key === CLAU) pintaTot(); });
    if (_memoria) alertaNoDesa();
  }

  function alertaNoDesa() {
    obrePanell(false);
    missatge('Aquest navegador no deixa desar res. Si canvies de pàgina, les respostes es perden: copia-les abans.');
  }

  return { inicia: inicia, text: text, neteja: neteja, contestades: contestades, nouCodi: nouCodi, MARCA: MARCA, FORMAT: FORMAT };
})();

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', GGCAT_REVISIO.inicia);
  else GGCAT_REVISIO.inicia();
}
