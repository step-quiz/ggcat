// ════════════════════════════════════════════════════════
// passos.js — Capítol 0: sis passos que es marquen sols
//
// La pàgina té una llista <ol class="passos">, amb un <li data-pas="…"> per a cada pas, i un
// applet. capitols.js avisa de cada canvi de la construcció amb l'esdeveniment «ggb-canvi»;
// aquí es decideix quin pas s'ha fet i es marca. No hi ha «Comprova»: amb tots els passos
// marcats, el capítol queda superat.
//
// passosDelCanvi no toca la pàgina: es prova amb node test-passos.js.
// ════════════════════════════════════════════════════════

// Números de les eines de GeoGebra
var _EINA_MOU = 0, _EINA_POLIGON = 16;

/** Els passos que fa un canvi: una llista dels noms de data-pas.
 *  canvi: { tipus, nom }, el detall de «ggb-canvi». llocs: on es va crear cada punt; hi
 *  apunta els nous. */
function passosDelCanvi(api, canvi, llocs) {
  if (canvi.tipus === 'desfes') return ['desfes'];
  if (canvi.tipus !== 'nou' && canvi.tipus !== 'canvi') return [];

  var nom = canvi.nom, objecte = api.getObjectType(nom), eina = api.getMode();
  if (objecte === 'point') {
    var x = api.getXcoord(nom), y = api.getYcoord(nom), lloc = llocs[nom];
    if (canvi.tipus === 'nou') {
      llocs[nom] = [x, y];
      var ordre = nom === 'P' && Math.abs(x - 2) < 1e-6 && Math.abs(y - 3) < 1e-6;
      return ordre ? ['punt', 'ordre'] : ['punt'];
    }
    // En crear un punt, un clic una mica tremolós també el mou: només compta amb «Mou»
    var mogut = lloc && Math.max(Math.abs(x - lloc[0]), Math.abs(y - lloc[1])) > 0.1;
    return mogut && eina === _EINA_MOU ? ['mou'] : [];
  }
  if (canvi.tipus !== 'nou') return [];
  if (objecte === 'triangle') return ['triangle'];
  // Els costats d'un polígon també són segments nous, però no són el pas del segment
  return objecte === 'segment' && eina !== _EINA_POLIGON ? ['segment'] : [];
}

(function() {
  if (typeof document === 'undefined') return;
  var llocs = {};
  document.addEventListener('ggb-canvi', function(e) {
    var wrapper = e.target;
    passosDelCanvi(wrapper._ggbApi, e.detail, llocs).forEach(function(pas) {
      var li = document.querySelector('.passos [data-pas="' + pas + '"]');
      if (li.classList.contains('fet')) return;
      li.classList.add('fet');
      li.querySelector('.pas-fet').textContent = 'Fet.';
      if (!document.querySelector('.passos li:not(.fet)')) superaExercici(wrapper, '✓ Molt bé, ja els tens tots sis!');
    });
  });
})();
