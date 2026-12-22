// ════════════════════════════════════════════════════════
// ordres.js — Un quadre d'ordres en català que es pot editar i tornar a executar
//
// El fan servir els exemples del glossari i els exemples «Prova-ho» dels capítols
// (<pre class="code-example" data-prova="…">): les ordres, ▶ Executa, ↺ Exemple
// original, un missatge i una proposta de què canviar.
//
// GeoGebra només entén els noms anglesos de les ordres quan s'executen des del
// codi (evalCommand): tradueixOrdreGlossari (glossari-exemples.js) els tradueix.
// ════════════════════════════════════════════════════════

/** Executa les línies, en català, i torna els números de les que GeoGebra no ha acceptat.
 *  No esborra res abans: ho ha de fer qui la crida. */
function executaOrdres(api, linies) {
  var errors = [];
  linies.forEach(function(l, i) {
    l = l.trim();
    if (!l) return;
    var ok = false;
    try { ok = api.evalCommand(tradueixOrdreGlossari(l)); } catch (e) { ok = false; }
    if (!ok) errors.push(i + 1);
  });
  // Una línia «nom=…» pot ser acceptada i desaparèixer després: per exemple, un
  // polígon posa nom als seus costats (f, g, h…) i una línia posterior «f=…»
  // el destrueix. Si un objecte amb nom no existeix al final, la línia és un error.
  linies.forEach(function(l, i) {
    var m = l.trim().match(/^([A-Za-zÀ-ÖØ-öø-ÿα-ω][A-Za-z0-9À-ÖØ-öø-ÿα-ω_']*)\s*(\([^)]*\))?\s*=/);
    if (!m || errors.indexOf(i + 1) !== -1) return;
    if (/^[xyz]$/.test(m[1])) return;          // x=3, y=2x+1: equacions, no noms
    try { if (!api.exists(m[1])) errors.push(i + 1); } catch (e) {}
  });
  errors.sort(function(a, b) { return a - b; });
  // Els lliscadors creats amb PuntLliscant(...) no surten a la vista gràfica si no es diu
  (api.getAllObjectNames('numeric') || []).forEach(function(n) {
    try { if (api.isMoveable(n)) api.setVisible(n, true); } catch (e) {}
  });
  return errors;
}

var _quadresOrdres = 0;

/** Crea un quadre d'ordres. executa(linies, acaba) les ha d'executar i cridar
 *  acaba(errors), amb el que torna executaOrdres, o acaba(null) si no hi ha GeoGebra.
 *  Torna { el, posa(linies, prova), executa() }: l'element, el que hi canvia l'exemple
 *  (prova és HTML) i el mateix que fa ▶ Executa. */
function creaQuadreOrdres(executa) {
  var id = 'ordres-' + (++_quadresOrdres);
  var el = document.createElement('div');
  el.className = 'ordres';
  el.innerHTML =
    '<label class="ordres-titol" for="' + id + '">Ordres de l\'exemple (pots canviar-les):</label>' +
    '<textarea id="' + id + '" class="ordres-codi" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>' +
    '<div class="ordres-botons">' +
      '<button type="button" class="ggb-btn ggb-btn-primari ordres-executa">▶ Executa</button>' +
      '<button type="button" class="ggb-btn ordres-original">↺ Exemple original</button>' +
      '<span class="ordres-msg" role="status"></span>' +
    '</div>' +
    '<p class="ordres-prova"></p>';
  var codi = el.querySelector('.ordres-codi'), msg = el.querySelector('.ordres-msg');
  var original = '';

  function avisa(text, classe) {
    msg.textContent = text;
    msg.className = 'ordres-msg' + (classe ? ' ' + classe : '');
  }
  function corre() {
    avisa('carregant GeoGebra…');
    executa(codi.value.split('\n'), function(errors) {
      if (!errors) avisa('⚠ No s\'ha pogut carregar GeoGebra: comprova la connexió.', 'ordres-error');
      else if (!errors.length) avisa('✓ Fet', 'ordres-ok');
      else avisa('⚠ GeoGebra no ha entès ' + (errors.length === 1 ? 'la línia ' : 'les línies ') +
        errors.join(', ') + '. Revisa el nom de l\'ordre, els parèntesis i les comes.', 'ordres-error');
    });
  }

  el.querySelector('.ordres-executa').addEventListener('click', corre);
  el.querySelector('.ordres-original').addEventListener('click', function() { codi.value = original; corre(); });
  codi.addEventListener('keydown', function(e) {          // Ctrl+Enter també executa
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); corre(); }
  });

  return {
    el: el,
    posa: function(linies, prova) {
      original = linies.join('\n');
      codi.value = original;
      codi.rows = Math.max(2, linies.length);
      el.querySelector('.ordres-prova').innerHTML = '<strong>Prova-ho:</strong> ' + prova;
      avisa('');
    },
    executa: corre
  };
}
