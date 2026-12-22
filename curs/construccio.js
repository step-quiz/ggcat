// ════════════════════════════════════════════════════════
// construccio.js — La construcció de l'alumne: desada al navegador i dins d'un enllaç
//
// La mateixa dada, { v: 1, xml, vista }, serveix per a dues coses:
//   · al navegador (localStorage, una clau per exercici): capitols.js la desa sola
//     mentre l'alumne construeix i, quan hi torna, li ofereix «Continua on eres»;
//   · en un codi, com al projecte «figures»: base64url(deflate(JSON)). Va darrere de
//     «#c=» a l'enllaç que copia el botó «Copia l'enllaç». El tros que va darrere del
//     «#» no s'envia a cap servidor: el llegeix la pàgina mateixa quan s'obre.
//
// xml   → només <construction>, dins d'un <geogebra> amb la versió: els objectes i les
//         ordres, sense la disposició de la finestra, que depèn de cada aparell.
// vista → la regió del pla que es veia: [xmin, xmax, ymin, ymax], o null.
//
// Un objecte de GeoGebra pot portar un script. Com que un enllaç el pot haver fet
// qualsevol, els scripts no es desen i una construcció que en porti no s'obre.
//
// No toca la pàgina: la interfície és a capitols.js. Es prova amb node test-construccio.js.
// ════════════════════════════════════════════════════════

var Construccio = (function() {

  var PREFIX_CLAU = 'geocat_construccio_';
  var MAX_CODI = 60000;                       // un codi més llarg no és d'un alumne
  var RE_SCRIPT = /<\/?(?:javascript|ggbscript)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  var RE_XML = /^<geogebra\b[^<>]*><construction\b[\s\S]*<\/construction><\/geogebra>$/;

  // ── De l'applet a la dada, i al revés ──────────────────

  /** La construcció de l'applet, o null si no es pot llegir. vista: regió visible. */
  function llegeix(api, vista) {
    var xml = String(api.getXML() || '');
    var cap = xml.match(/<geogebra\b[^>]*>/), cos = xml.match(/<construction\b[\s\S]*<\/construction>/);
    if (!cap || !cos) return null;
    var atributs = (cap[0].match(/\s(?:format|version|app|subApp)="[^"]*"/g) || []).join('');
    return {
      v: 1,
      xml: '<geogebra' + atributs + '>' + cos[0].replace(RE_SCRIPT, '') + '</geogebra>',
      vista: vista || null
    };
  }

  /** Obre la dada a l'applet, en lloc del que hi hagi. Torna false si no és vàlida. */
  function posa(api, dada) {
    if (!valida(dada)) return false;
    api.setXML('<?xml version="1.0" encoding="utf-8"?>' + dada.xml);
    return true;
  }

  function valida(dada) {
    return !!dada && dada.v === 1 && typeof dada.xml === 'string' && RE_XML.test(dada.xml) &&
      !/<\/?(?:javascript|ggbscript)\b/i.test(dada.xml) &&
      (dada.vista == null || (Array.isArray(dada.vista) && dada.vista.length === 4 && dada.vista.every(isFinite)));
  }

  // ── Al navegador ───────────────────────────────────────

  function desa(goalId, dada) {
    try { localStorage.setItem(PREFIX_CLAU + goalId, JSON.stringify(dada)); } catch (e) {}
  }

  /** La construcció desada d'un exercici, o null. */
  function desada(goalId) {
    try {
      var dada = JSON.parse(localStorage.getItem(PREFIX_CLAU + goalId));
      return valida(dada) ? dada : null;
    } catch (e) { return null; }
  }

  function oblida(goalId) {
    try { localStorage.removeItem(PREFIX_CLAU + goalId); } catch (e) {}
  }

  // ── En un codi ─────────────────────────────────────────
  // Els navegadors que no saben comprimir (CompressionStream) fan el codi sense
  // comprimir: comença amb «{», i així es distingeix en llegir-lo.

  function passa(bytes, Tipus) {
    var flux = new Blob([bytes]).stream().pipeThrough(new Tipus('deflate-raw'));
    return new Response(flux).arrayBuffer().then(function(b) { return new Uint8Array(b); });
  }

  function aBase64url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function deBase64url(codi) {
    var s = atob(codi.replace(/-/g, '+').replace(/_/g, '/'));
    var bytes = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    return bytes;
  }

  /** dada → Promise<codi> */
  function codifica(dada) {
    var bytes = new TextEncoder().encode(JSON.stringify(dada));
    if (typeof CompressionStream === 'undefined') return Promise.resolve(aBase64url(bytes));
    return passa(bytes, CompressionStream).then(aBase64url, function() { return aBase64url(bytes); });
  }

  /** codi → Promise<dada>. La promesa falla si el codi està tallat o no és d'aquí. */
  function descodifica(codi) {
    return Promise.resolve().then(function() {
      if (!/^[\w-]+$/.test(codi) || codi.length > MAX_CODI) throw new Error('codi no vàlid');
      var bytes = deBase64url(codi);
      return bytes[0] === 0x7b ? bytes : passa(bytes, DecompressionStream);
    }).then(function(bytes) {
      var dada = JSON.parse(new TextDecoder().decode(bytes));
      if (!valida(dada)) throw new Error('el codi no porta cap construcció');
      return dada;
    });
  }

  return {
    llegeix: llegeix, posa: posa,
    desa: desa, desada: desada, oblida: oblida,
    codifica: codifica, descodifica: descodifica
  };
})();
