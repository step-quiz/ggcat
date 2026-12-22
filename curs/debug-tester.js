// ════════════════════════════════════════════════════════════════
// debug-tester.js — Test automàtic del botó "Comprova"
//
// S'activa quan es carrega curs/index.html?debug=1
//
// Per a cada capítol i repte amb exercici validable:
//   1. Carrega la pàgina en un iframe invisible.
//   2. Espera que l'applet GeoGebra estigui llest.
//   3. SIMULA UNA SOLUCIÓ CORRECTA → clica "Comprova" → espera "✓ Correcte".
//   4. Reinicia i SIMULA UNA SOLUCIÓ INCORRECTA → clica "Comprova" → espera "✗ Incorrecte".
//   5. Un test passa només si les dues simulacions donen el resultat esperat.
// El capítol 0 no té «Comprova»: es fan els sis passos i es mira si tots queden marcats.
//
// A més, per a cada capítol, comprova les DEMOSTRACIONS: que GeoGebra no hagi
// rebutjat cap ordre de data-commands i que cada objecte que s'hi anomena
// existeixi i estigui definit (secció 4b).
//
// És "end-to-end": no fa servir mocks, sinó la pipeline real
// (validator + GeoGebra API + actualització de l'UI). tools/prova-e2e.js el fa anar sol, i
// GitHub l'executa cada setmana.
// ════════════════════════════════════════════════════════════════

(function() {
  'use strict';

  // ── Només actiu si ?debug=1 i NO som dins d'un iframe ─────
  if (location.search.indexOf('debug=1') === -1) return;
  if (window.parent !== window) return;


  // ══════════════════════════════════════════════════════════
  // 1. SOLUCIONS DE TEST per a cada goalId
  //
  // Per a cada exercici definim:
  //   correct:  comandes GeoGebra que el validador ha d'acceptar  → s'espera ✓
  //   wrong:    comandes GeoGebra que el validador NO ha d'acceptar → s'espera ✗
  //
  // Les comandes són les MATEIXES que escriuria un alumne a la
  // barra d'entrada de GeoGebra (sintaxi anglesa, que funciona
  // independentment de l'idioma de l'applet). El que un alumne fa amb el ratolí i no té
  // cap ordre (moure un punt, desfer) és una funció que rep l'API de l'applet.
  // ══════════════════════════════════════════════════════════

  var TEST_SOLUTIONS = {

    // ── Capítols ───────────────────────────────────────────

    'cap-0-ex': {
      label: 'Cap 0 — Els sis passos',
      correct: ['A=(1,1)', function(api) { api.setCoords('A', 3, 1); }, 's=Segment(A,(5,3))',
                function(api) { api.setUndoPoint(); api.undo(); }, 't=Polygon((0,0),(2,0),(0,2))', 'P=(2,3)'],
      wrong:   ['A=(1,1)', 'P=(2,3)']          // dos passos de sis
    },
    'cap-1-ex': {
      label: 'Cap 1 — Crear punt P=(3,2)',
      correct: ['P=(3,2)'],
      wrong:   ['P=(0,0)']
    },
    'cap-2-ex': {
      // Inicial: A=(-3,0), B=(3,0), s=Segment(A,B) [fixats]
      label: 'Cap 2 — Punt mig de AB',
      correct: ['M=Midpoint(A,B)'],            // → punt a (0,0) ✓
      wrong:   ['N=(1,1)']                     // → punt fora origen ✗
    },
    'cap-3-ex': {
      label: 'Cap 3 — Circumferència centre (0,0) radi 3',
      correct: ['O=(0,0)', 'c=Circle(O,3)'],
      wrong:   ['O=(0,0)', 'c=Circle(O,2)']    // radi incorrecte
    },
    'cap-4-ex': {
      // Inicial: A=(0,0), B=(4,0), C=(1,3), p=Polygon(A,B,C) [fixats]
      // Els angles fan 71,57° (A), 45° (B) i 63,43° (C).
      label: 'Cap 4 — Angle B = 45°',
      correct: ['alfa=Angle(A,B,C)'],
      wrong:   ['alfa=Angle(B,A,C)']           // l'angle A
    },
    'cap-5-ex': {
      // Inicial: A=(-3,0), B=(3,0), s=Segment(A,B) [fixats]
      label: 'Cap 5 — Mediatriu de AB',
      correct: ['m=PerpendicularBisector(A,B)'],
      wrong:   ['m=Line(A,B)']                 // recta AB no és perpendicular a si mateixa
    },
    'cap-6-ex': {
      // Inicial: f=Line((0,0),(3,1)), P=(0,3) [fixats]
      label: 'Cap 6 — Paral·lela a f per P',
      correct: ['g=Line(P,f)'],                // Line(punt, recta) = paral·lela per P
      wrong:   ['g=PerpendicularLine(P,f)']    // perpendicular, no paral·lela
    },
    'cap-7-ex': {
      label: 'Cap 7 — Hexàgon regular (6 costats)',
      correct: ['A=(0,0)', 'B=(1,0)', 'h=Polygon(A,B,6)'],
      wrong:   ['A=(0,0)', 'B=(1,0)', 'o=Polygon(A,B,8)']    // octàgon: també té 6 costats iguals
    },
    'cap-8-ex': {
      // Inicial: A=(1,1), B=(4,1), C=(2,4), t=Polygon(A,B,C), f=Line((0,-5),(0,5)) [fixats]
      // f és l'eix Y; reflectir t respecte f.
      label: 'Cap 8 — Reflexió sobre l\'eix Y',
      correct: ['t2=Reflect(t,f)'],            // imatge: (-1,1), (-4,1), (-2,4) ✓
      wrong: [                                 // crea un polígon a coordenades equivocades
        'A2=(1,-1)', 'B2=(4,-1)', 'C2=(2,-4)',
        't2=Polygon(A2,B2,C2)'
      ]
    },
    'cap-9-ex': {
      // App graphing. Validador vol f(x)=2x+1 i un punt a (-0.5, 0).
      label: 'Cap 9 — f(x)=2x+1 i tall amb eix X',
      correct: ['f(x)=2x+1', 'P=(-0.5,0)'],
      wrong:   ['f(x)=2x+1', 'P=(0,1)']        // punt al Y-intercept, no al X-intercept
    },
    'cap-10-ex': {
      label: 'Cap 10 — Lliscador i circumferència que en depèn',
      correct: ['a=Slider(1,5)', 'O=(0,0)', 'c=Circle(O,a)'],
      wrong:   ['a=Slider(1,5)', 'O=(0,0)', 'c=Circle(O,3)']    // hi ha lliscador, però c no en depèn
    },


    // ── Reptes ─────────────────────────────────────────────

    'repte-1a': {
      label: 'Repte 1A — Triangle equilàter',
      correct: ['A=(0,0)', 'B=(4,0)', 'p=Polygon(A,B,3)'],
      wrong:   ['A=(0,0)', 'B=(4,0)', 'C=(2,3)', 'p=Polygon(A,B,C)']   // isòsceles: (2, 3) en lloc de (2, 3.464)
    },
    'repte-1b': {
      label: 'Repte 1B — Triangle 3-4-5',
      correct: ['A=(0,0)', 'B=(4,0)', 'C=(0,3)', 't=Polygon(A,B,C)'],
      wrong:   ['A=(0,0)', 'B=(4,0)', 'C=(0,2)', 't=Polygon(A,B,C)']   // C mal posat: hipotenusa √20
    },
    'repte-1c': {
      label: 'Repte 1C — Triangle medial',
      correct: ['D=Midpoint(A,B)', 'E=Midpoint(B,C)', 'F=Midpoint(A,C)', 'm=Polygon(D,E,F)'],
      wrong:   ['D=Midpoint(A,B)', 'E=Midpoint(B,C)', 'm=Polygon(A,D,E)']   // només dos punts mitjos; el polígon no és el triangle medial
    },
    'repte-2a': {
      label: 'Repte 2A — Quadrat a l\'origen, costat 3',
      correct: ['A=(0,0)', 'B=(3,0)', 'q=Polygon(A,B,4)'],
      wrong:   ['A=(0,0)', 'B=(3,0)', 'C=(4.5,3*sqrt(3)/2)', 'D=(1.5,3*sqrt(3)/2)', 'q=Polygon(A,B,C,D)']   // rombe de costat 3
    },
    'repte-2b': {
      // Inicial: A=(0,0), C=(5,5) [fixats]
      label: 'Repte 2B — Quadrat per vèrtexs oposats',
      correct: ['B=(5,0)', 'D=(0,5)', 'q=Polygon(A,B,C,D)'],
      wrong:   ['B=(5,0)', 'D=(0,4)', 'q=Polygon(A,B,C,D)']   // quart vèrtex mal posat: àrea 22.5
    },
    'repte-2c': {
      label: 'Repte 2C — Duplicació del quadrat',
      correct: ['r=Polygon(A,C,4)'],
      wrong:   ['E=(4,0)', 'r=Polygon(A,E,4)']   // costat doblat: àrea 16
    },
    'repte-3a': {
      label: 'Repte 3A — Circumferències concèntriques r=2 i r=4',
      correct: ['O=(0,0)', 'c=Circle(O,2)', 'd=Circle(O,4)'],
      wrong:   ['O=(0,0)', 'c=Circle(O,2)']    // només una circumferència
    },
    'repte-3b': {
      // Inicial: A=(-3,0), B=(3,0) [fixats]
      label: 'Repte 3B — Circumferència per dos punts',
      correct: ['K=(0,4)', 'd=Circle(K,A)'],
      wrong:   ['K=(1,4)', 'd=Circle(K,A)']   // centre fora de l'eix Y: no passa per B
    },
    'repte-3c': {
      label: 'Repte 3C — Circumferència circumscrita',
      correct: ['m=PerpendicularBisector(A,B)', 'n=PerpendicularBisector(B,C)', 'O=Intersect(m,n)', 'd=Circle(O,A)'],
      wrong:   ['O=(0,0)', 'd=Circle(O,B)']   // centre a l'origen: passa per B i C, però no per A
    },
    'repte-4a': {
      label: 'Repte 4A — Pentàgon regular',
      correct: ['A=(0,0)', 'B=(2,0)', 'p=Polygon(A,B,5)'],
      wrong:   ['A=(0,0)', 'B=(2,0)', 'p=Polygon(A,B,6)']   // hexàgon
    },
    'repte-4b': {
      // Inicial: O=(0,0), c=Circle(O,3) [fixats]
      label: 'Repte 4B — Hexàgon inscrit',
      correct: ['A=(3,0)', 'B=Rotate(A,pi/3,O)', 'h=Polygon(A,B,6)'],
      wrong:   ['A=(3,0)', 'B=(0,3)', 'h=Polygon(A,B,4)']   // quadrat inscrit: 4 punts sobre c
    },
    'repte-4c': {
      label: 'Repte 4C — Octàgon dins d\'un quadrat',
      correct: ['k=2*sqrt(2)-2', 'E=(k,-2)', 'F=(2,-k)', 'G=(2,k)', 'H=(k,2)', 'J=(-k,2)', 'K=(-2,k)', 'L=(-2,-k)', 'M=(-k,-2)', 'o=Polygon(E,F,G,H,J,K,L,M)'],
      wrong:   ['E=(1.2,-2)', 'F=(2,-1.2)', 'G=(2,1.2)', 'H=(1.2,2)', 'J=(-1.2,2)', 'K=(-2,1.2)', 'L=(-2,-1.2)', 'M=(-1.2,-2)', 'o=Polygon(E,F,G,H,J,K,L,M)']   // cantonades retallades 0.8 en lloc de 1.172: no és regular
    },
    'repte-5a': {
      // Inicial: A=(-2,0), B=(4,0), s=Segment(A,B) [fixats]
      label: 'Repte 5A — Mediatriu d\'un segment',
      correct: ['m=PerpendicularBisector(A,B)', 'M=Midpoint(A,B)'],
      wrong:   ['m=PerpendicularLine(A,s)', 'M=Midpoint(A,B)']   // perpendicular per A, no pel punt mig
    },
    'repte-5b': {
      // Inicial: A=(0,0), B=(6,0), C=(2,5), t=Polygon(A,B,C) [fixats]
      label: 'Repte 5B — Circumcentre',
      correct: [
        'm1=PerpendicularBisector(A,B)',
        'm2=PerpendicularBisector(B,C)',
        'D=Intersect(m1,m2)'                   // circumcentre ≈ (3, 1.7)
      ],
      wrong: ['D=(2,2)']                        // punt qualsevol, no equidistant
    },
    'repte-5c': {
      label: 'Repte 5C — Tales i la hipotenusa',
      correct: ['m=PerpendicularBisector(A,C)', 'n=PerpendicularBisector(B,C)', 'O=Intersect(m,n)', 'd=Circle(O,A)'],
      wrong:   ['M=Midpoint(A,B)', 'd=Circle(M,A)']   // la circumferència bona, però sense cap mediatriu
    },
    'repte-6a': {
      // Inicial: O=(0,0), A=(4,0), B=(√8,√8), f=Ray(O,A), g=Ray(O,B) [fixats]
      label: 'Repte 6A — Bisectriu d\'un angle',
      correct: ['b=AngleBisector(A,O,B)'],
      wrong:   ['b=Line(O,(4,2))']             // recta per O de pendent 0.5 (no 0.414)
    },
    'repte-6b': {
      // Inicial: A=(0,0), B=(8,0), C=(3,6), t=Polygon(A,B,C) [fixats]
      label: 'Repte 6B — L\'incentre',
      correct: ['m=AngleBisector(B,A,C)', 'n=AngleBisector(A,B,C)', 'I=Intersect(m,n)'],
      wrong:   ['m=PerpendicularBisector(A,B)', 'n=PerpendicularBisector(B,C)', 'I=Intersect(m,n)']   // circumcentre (4, 1.75)
    },
    'repte-6c': {
      label: 'Repte 6C — Circumferència inscrita',
      correct: ['m=AngleBisector(B,A,C)', 'n=AngleBisector(A,B,C)', 'I=Intersect(m,n)', 'h=PerpendicularLine(I,Line(A,B))', 'T=Intersect(h,Line(A,B))', 'd=Circle(I,T)'],
      wrong:   ['m=AngleBisector(B,A,C)', 'n=AngleBisector(A,B,C)', 'I=Intersect(m,n)', 'd=Circle(I,A)']   // centre a l'incentre, però passa per un vèrtex (radi √13)
    },
    'repte-7a': {
      // Inicial: f=Line((0,0),(4,1)), P=(3,4) [fixats]
      label: 'Repte 7A — Perpendicular i peu',
      correct: ['g=PerpendicularLine(P,f)', 'F=Intersect(g,f)'],
      wrong:   ['F=(0,0)']                     // cap perpendicular, peu equivocat
    },
    'repte-7b': {
      // Inicial: O=(0,0), f=Line(O,(4,3)) [fixats]
      label: 'Repte 7B — Paral·leles a distància 2',
      correct: ['g=Line((-1.2,1.6),f)', 'h=Line((1.2,-1.6),f)'],
      wrong:   ['g=Line((-1.2,1.6),f)', 'h=Line((-2.4,3.2),f)']   // totes dues a la mateixa banda (2 i 4)
    },
    'repte-7c': {
      label: 'Repte 7C — L\'ortocentre',
      correct: ['h=PerpendicularLine(C,Line(A,B))', 'k=PerpendicularLine(A,Line(B,C))', 'H=Intersect(h,k)'],
      wrong:   ['M=Midpoint(B,C)', 'N=Midpoint(A,B)', 'h=Line(A,M)', 'k=Line(C,N)', 'G=Intersect(h,k)']   // medianes i baricentre (11/3, 2)
    },
    'repte-8a': {
      // Inicial: A=(0,0), B=(3,0), C=(1,3), t=Polygon(A,B,C), v=Vector((0,0),(4,2)) [fixats]
      label: 'Repte 8A — Translació d\'un triangle',
      correct: ['Translate(t,v)'],
      wrong:   ['Translate(t,Vector((0,0),(2,4)))']   // un altre vector
    },
    'repte-8b': {
      // Inicial: O=(0,0), A=(2,0), B=(5,0), C=(5,2), t=Polygon(A,B,C) [fixats]
      label: 'Repte 8B — Rotació de 60°',
      correct: ['Rotate(t,pi/3,O)'],
      wrong:   ['Rotate(t,-pi/3,O)']   // gir en sentit horari
    },
    'repte-8c': {
      label: 'Repte 8C — Reflexió amb lliscament',
      correct: ['r=Reflect(t,f)', 'g=Translate(r,v)', 's=Reflect(g,f)', 'h=Translate(s,v)'],
      wrong:   ['r=Reflect(t,f)', 'g=Translate(r,v)']   // la reflexió amb lliscament, aplicada només una vegada
    },
    'repte-9a': {
      // App graphing.
      label: 'Repte 9A — Arrels de la paràbola',
      correct: ['f(x)=x^2-4', 'Z=Intersect(f,xAxis)'],
      wrong:   ['f(x)=x^2-1', 'Z=Intersect(f,xAxis)']   // una altra paràbola: arrels a ±1
    },
    'repte-9b': {
      // App graphing.
      label: 'Repte 9B — Paràbola i recta',
      correct: ['f(x)=x^2', 'g(x)=x+2', 'P=Intersect(f,g)'],
      wrong:   ['f(x)=x^2', 'g(x)=x+2']   // els punts de tall no s'han marcat
    },
    'repte-9c': {
      // App classic: a l'app graphing, GeoGebra rebutja Tangent i Angle.
      label: 'Repte 9C — Sinus i cosinus',
      correct: ['f(x)=sin(x)', 'g(x)=cos(x)', 'P=Intersect(f,g,0,2)', 'Q=Intersect(f,g,3,5)', 'a=Tangent(P,f)', 'b=Tangent(P,g)', 'w=Angle(a,b)'],
      wrong:   ['f(x)=sin(x)', 'g(x)=cos(x)', 'P=Intersect(f,g,0,2)', 'Q=Intersect(f,g,3,5)']   // punts de tall marcats, angle sense mesurar
    },
    'repte-10a': {
      label: 'Repte 10A — Polígon dinàmic',
      correct: ['n=Slider(3,12,1)', 'A=(1,0)', 'B=Rotate(A,2*pi/n,(0,0))', 'p=Polygon(A,B,n)'],
      wrong:   ['n=Slider(3,12,1)', 'A=(1,0)', 'B=(0,1)', 'p=Polygon(A,B,4)']   // hi ha lliscador, però el polígon no en depèn
    },
    'repte-10b': {
      // Inicial: O=(0,0), c=Circle(O,3), Q=(6,2) [fixats]
      label: 'Repte 10B — Lloc del punt mig',
      correct: ['P=Point(c)', 'M=Midpoint(P,Q)', 'l=Locus(M,P)'],
      wrong:   ['P=Point(c)', 'M=Midpoint(P,Q)']   // sense el lloc geomètric
    },
    'repte-10c': {
      label: 'Repte 10C — L\'el·lipse com a lloc geomètric',
      correct: ['a=Slider(2,8,0.1)', 'SetValue(a,5)', 'c=Circle(F_1,a)', 'd=Circle(F_2,10-a)', 'M=Intersect(c,d,1)', 'l=Locus(M,a)'],
      wrong:   ['a=Slider(2,8,0.1)', 'SetValue(a,5)', 'c=Circle(F_1,a)', 'd=Circle(F_2,8-a)', 'M=Intersect(c,d,1)', 'l=Locus(M,a)']   // suma focal 8 en lloc de 10
    }
  };


  // ══════════════════════════════════════════════════════════
  // 2. UTILITATS asíncrones
  // ══════════════════════════════════════════════════════════

  function delay(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms); });
  }

  /**
   * Polling: espera que predicate() retorni un valor truthy.
   * Resol amb aquest valor, o rebutja per timeout.
   */
  function waitFor(predicate, timeoutMs, pollMs) {
    timeoutMs = timeoutMs || 30000;
    pollMs    = pollMs    || 100;
    return new Promise(function(resolve, reject) {
      var start = Date.now();
      (function check() {
        var v;
        try { v = predicate(); } catch (_) { v = null; }
        if (v) { resolve(v); return; }
        if (Date.now() - start > timeoutMs) {
          reject(new Error('Timeout (' + timeoutMs + 'ms)'));
          return;
        }
        setTimeout(check, pollMs);
      })();
    });
  }


  // ══════════════════════════════════════════════════════════
  // 3. CARREGA UN IFRAME I EXECUTA UN ESCENARI
  //
  // En lloc de reutilitzar el mateix iframe i fer "Reinicia" entre
  // escenaris (que en algunes versions de GeoGebra deixa l'applet en
  // un estat inestable on certes comandes evalCommand fallen),
  // utilitzem un iframe NET per a cada escenari. És més lent però
  // garanteix un estat inicial perfecte.
  // ══════════════════════════════════════════════════════════

  function loadAndRunScenario(arxiu, goalId, commands) {
    var iframe = document.createElement('iframe');
    iframe.src = arxiu + '?debug=1';        // les construccions de prova no es desen (capitols.js)
    iframe.style.cssText =
      'position:fixed; left:-10000px; top:0; ' +
      'width:900px; height:700px; border:0; visibility:hidden;';
    document.body.appendChild(iframe);

    function cleanup() { try { iframe.remove(); } catch (_) {} }

    var failedCommands = [];

    // 1) Espera document complete
    return waitFor(function() {
      return iframe.contentDocument &&
             iframe.contentDocument.readyState === 'complete';
    }, 25000).then(function() {

      // 2) Espera applet ready (badge "llest" i _ggbApi assignat)
      return waitFor(function() {
        var doc = iframe.contentDocument;
        if (!doc) return null;
        var wrappers = doc.querySelectorAll('.geogebra-wrap');
        for (var i = 0; i < wrappers.length; i++) {
          var w = wrappers[i];
          if (w._ggbCfg && w._ggbCfg.goalId === goalId && w._ggbApi) {
            var badge = w.querySelector('.ggb-badge');
            if (badge && badge.classList.contains('ggb-ready')) return w;
          }
        }
        return null;
      }, 45000);

    }).then(function(wrapper) {
      var api = wrapper._ggbApi;

      // 3) Marge generós després de "ready": deixa que els mòduls
      //    de GeoGebra que es carreguen "lazy" (PerpendicularBisector,
      //    Reflect, Slider, etc.) estiguin totalment disponibles.
      return delay(1200).then(function() {

        // 4) Injecta cada comanda seqüencialment, amb delays petits.
        return (commands || []).reduce(function(prev, cmd) {
          return prev.then(function() {
            if (!cmd) return;
            try {
              var ok = typeof cmd === 'function' ? cmd(api) : api.evalCommand(cmd);
              if (ok === false) failedCommands.push(cmd);
            } catch (e) {
              failedCommands.push(cmd + ' [' + (e && e.message) + ']');
              console.warn('[debug-tester] evalCommand error:', cmd, e);
            }
            return delay(150);
          });
        }, Promise.resolve());

      }).then(function() {
        return delay(400);
      }).then(function() {
        // 5) Clica Comprova (el capítol 0 no en té: hi ha una llista de passos)
        var checkBtn = wrapper.querySelector('.ggb-btn-check');
        if (checkBtn) checkBtn.click();
        else if (!iframe.contentDocument.querySelector('.passos')) throw new Error('Botó "Comprova" no trobat');
        return delay(500);
      }).then(function() {
        // 6) Llegeix l'estat, o els passos marcats
        var badge = wrapper.querySelector('.ggb-badge');
        var passos = iframe.contentDocument.querySelectorAll('.passos li');
        var fets = iframe.contentDocument.querySelectorAll('.passos li.fet').length;
        var result = {
          text: passos.length ? fets + ' de ' + passos.length + ' passos' : badge.textContent.trim(),
          ok:   passos.length ? fets === passos.length : badge.classList.contains('ggb-ok'),
          ko:   passos.length ? fets < passos.length : badge.classList.contains('ggb-ko'),
          failedCommands: failedCommands
        };
        cleanup();
        return result;
      });
    }).catch(function(err) {
      cleanup();
      throw err;
    });
  }


  // ══════════════════════════════════════════════════════════
  // 4. TEST COMPLET d'una pàgina
  //
  // Per a cada (arxiu, goalId), executa l'escenari CORRECTE en un
  // iframe fresc, després l'escenari INCORRECTE en un altre iframe
  // fresc. Total: 2 càrregues d'applet per exercici.
  // ══════════════════════════════════════════════════════════

  function runTestForFile(arxiu, goalId) {
    var testData = TEST_SOLUTIONS[goalId];

    if (!testData) {
      return Promise.resolve({
        goalId: goalId, arxiu: arxiu, label: goalId,
        passed: false,
        error: 'Sense dades de test definides per a "' + goalId + '"'
      });
    }

    return loadAndRunScenario(arxiu, goalId, testData.correct).then(function(correctResult) {
      return loadAndRunScenario(arxiu, goalId, testData.wrong).then(function(wrongResult) {
        var correctPassed = correctResult.ok === true;
        var wrongPassed   = wrongResult.ko === true;
        return {
          goalId: goalId,
          arxiu: arxiu,
          label: testData.label,
          correctResult: correctResult,
          wrongResult: wrongResult,
          correctPassed: correctPassed,
          wrongPassed: wrongPassed,
          passed: correctPassed && wrongPassed
        };
      });
    }).catch(function(err) {
      return {
        goalId: goalId, arxiu: arxiu,
        label: (testData && testData.label) || goalId,
        passed: false,
        error: (err && err.message) || String(err)
      };
    });
  }


  // ══════════════════════════════════════════════════════════
  // 4b. DEMOSTRACIONS DELS CAPÍTOLS
  //
  // Cada applet d'un capítol executa les ordres de data-commands quan es
  // carrega. Si GeoGebra en rebutja una, o si una ordre posterior n'esborra
  // un objecte (a=Area(p) esborra el polígon p si un costat de p ja es deia
  // a), l'alumne veu una figura incompleta i ningú no ho avisa. Aquí es
  // carrega cada capítol i es mira, applet per applet:
  //   · que GeoGebra no hagi rebutjat cap ordre (wrapper._ordresRebutjades,
  //     que omple capitols.js);
  //   · que cada objecte que una ordre anomena («nom=…», «f(x)=…» o
  //     «nom: …») existeixi i estigui definit. Una ordre que en crea
  //     diversos (Intersect, AngleBisector…) els numera: «P» pot ser P_1.
  // ══════════════════════════════════════════════════════════

  // Nom de l'objecte que crea una ordre, o null si no n'anomena cap
  // (x, y i z no compten: «y=2x+1» és una recta sense nom).
  function nomDeLOrdre(cmd) {
    var s = String(cmd).trim();
    var m = s.match(/^([^\s=:(),{}\[\]"]+)\s*:/) ||                       // «f: y = 2x + 1»
            s.match(/^([^\s=:(),{}\[\]"]+)\s*(?:\([a-z]\))?\s*=(?!=)/);    // «A=(1,2)», «f(x)=x^2»
    if (!m || /^[xyz]$/.test(m[1])) return null;
    return m[1];
  }

  // El nom amb què l'objecte és a l'applet («P» o «P_1»), o null.
  function nomALApplet(api, nom) {
    var noms = [nom, nom + '_1', nom + '_{1}'];
    for (var i = 0; i < noms.length; i++) {
      try { if (api.exists(noms[i])) return noms[i]; } catch (_) {}
    }
    return null;
  }

  function comprovaDemos(arxiu) {
    var iframe = document.createElement('iframe');
    iframe.src = arxiu + '?debug=1';        // les construccions de prova no es desen (capitols.js)
    iframe.style.cssText =
      'position:fixed; left:-10000px; top:0; ' +
      'width:900px; height:700px; border:0; visibility:hidden;';
    document.body.appendChild(iframe);
    function cleanup() { try { iframe.remove(); } catch (_) {} }

    return waitFor(function() {
      return iframe.contentDocument &&
             iframe.contentDocument.readyState === 'complete';
    }, 25000).then(function() {
      // appletOnLoad posa _ggbApi i executa les ordres en el mateix pas:
      // quan tots els applets tenen _ggbApi, totes les ordres ja s'han executat.
      return waitFor(function() {
        var ws = iframe.contentDocument.querySelectorAll('.geogebra-wrap');
        if (!ws.length) return null;
        for (var i = 0; i < ws.length; i++) if (!ws[i]._ggbApi) return null;
        return ws;
      }, 60000);
    }).then(function(ws) {
      return delay(800).then(function() {
        var problemes = [], objectes = 0;
        Array.prototype.forEach.call(ws, function(w, i) {
          var cfg = w._ggbCfg || {}, api = w._ggbApi;
          var on = 'applet ' + (i + 1) + (cfg.goalId ? ' (exercici)' : '');
          (w._ordresRebutjades || []).forEach(function(cmd) {
            problemes.push(on + ': GeoGebra ha rebutjat «' + cmd + '»');
          });
          (cfg.commands || []).forEach(function(cmd) {
            var nom = nomDeLOrdre(cmd);
            if (!nom) return;
            objectes++;
            var real = nomALApplet(api, nom);
            if (!real) problemes.push(on + ': no hi ha l\'objecte «' + nom + '» (' + cmd + ')');
            else if (!api.isDefined(real)) problemes.push(on + ': «' + real + '» no està definit (' + cmd + ')');
          });
        });
        cleanup();
        return { demos: true, arxiu: arxiu, applets: ws.length, objectes: objectes,
                 problemes: problemes, passed: problemes.length === 0 };
      });
    }).catch(function(err) {
      cleanup();
      return { demos: true, arxiu: arxiu, passed: false, error: (err && err.message) || String(err) };
    });
  }


  // ══════════════════════════════════════════════════════════
  // 5. INTERFÍCIE D'USUARI
  // ══════════════════════════════════════════════════════════

  // Estils del panell de debug
  var DEBUG_CSS = [
    '.debug-panel {',
    '  font-family: var(--mono);',
    '  max-width: 880px; margin: 0 auto; padding: 16px;',
    '}',
    '.debug-panel h2 {',
    '  font-size: 1.1rem; margin-bottom: 6px;',
    '  border-bottom: 1px solid var(--border); padding-bottom: 6px;',
    '}',
    '.debug-intro {',
    '  font-size: 0.78rem; color: var(--muted);',
    '  line-height: 1.5; margin-bottom: 14px;',
    '}',
    '.debug-actions {',
    '  display: flex; flex-wrap: wrap; gap: 8px;',
    '  margin-bottom: 14px;',
    '}',
    '.debug-btn {',
    '  font-family: var(--mono); font-size: 0.78rem; font-weight: 700;',
    '  padding: 0.45rem 0.8rem; border-radius: 6px; cursor: pointer;',
    '  background: transparent; color: var(--text);',
    '  border: 1px solid var(--border); transition: all 0.1s;',
    '}',
    '.debug-btn:hover:not(:disabled) {',
    '  border-color: var(--accent); color: var(--accent);',
    '}',
    '.debug-btn:disabled { opacity: 0.4; cursor: not-allowed; }',
    '.debug-btn-primary {',
    '  background: var(--accent); color: #fff; border-color: var(--accent);',
    '}',
    '.debug-btn-primary:hover:not(:disabled) {',
    '  filter: brightness(1.15); color: #fff;',
    '}',
    '.debug-individual { margin-bottom: 14px; }',
    '.debug-individual details {',
    '  border: 1px solid var(--border); border-radius: 6px;',
    '  padding: 6px 10px; margin-bottom: 6px;',
    '}',
    '.debug-individual summary {',
    '  cursor: pointer; font-size: 0.82rem; font-weight: 700;',
    '  padding: 4px 0;',
    '}',
    '.dbg-grid {',
    '  display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));',
    '  gap: 6px; padding: 8px 0 4px;',
    '}',
    '.dbg-grid .debug-btn { font-size: 0.72rem; padding: 0.35rem 0.5rem; }',
    '.debug-results {',
    '  margin-top: 14px;',
    '  border: 1px solid var(--border); border-radius: 8px;',
    '  background: var(--surface);',
    '}',
    '.dbg-summary {',
    '  padding: 10px 14px; font-size: 0.82rem; font-weight: 700;',
    '  border-bottom: 1px solid var(--border);',
    '}',
    '.dbg-summary.dbg-summary-pass { background: #dcfce7; color: #14532d; }',
    '.dbg-summary.dbg-summary-fail { background: #fee2e2; color: #7f1d1d; }',
    '.dbg-summary.dbg-summary-running { background: #fef3c7; color: #78350f; }',
    '.dbg-result {',
    '  padding: 8px 14px; border-bottom: 1px solid var(--border);',
    '  font-size: 0.76rem; display: grid;',
    '  grid-template-columns: 26px 1fr;',
    '  align-items: start; gap: 4px 10px;',
    '}',
    '.dbg-result:last-child { border-bottom: none; }',
    '.dbg-row-status { font-size: 1rem; line-height: 1; padding-top: 1px; }',
    '.dbg-row-status.s-pass { color: #166534; }',
    '.dbg-row-status.s-fail { color: #b91c1c; }',
    '.dbg-row-status.s-running { color: #92400e; }',
    '.dbg-row-label { font-weight: 700; }',
    '.dbg-row-detail {',
    '  grid-column: 2; font-size: 0.7rem; color: var(--muted);',
    '  line-height: 1.5; margin-top: 2px;',
    '}',
    '.dbg-row-detail .ok  { color: #166534; font-weight: 700; }',
    '.dbg-row-detail .ko  { color: #b91c1c; font-weight: 700; }',
    '.dbg-row-detail code {',
    '  font-size: 0.68rem; background: #f3f4f6;',
    '  padding: 1px 4px; border-radius: 3px;',
    '}'
  ].join('\n');

  function injectStyles() {
    var s = document.createElement('style');
    s.textContent = DEBUG_CSS;
    document.head.appendChild(s);
  }

  // Estat global d'execució
  var state = {
    running: false,
    rows: {}    // goalId → DOM row
  };

  function setButtonsEnabled(enabled) {
    document.querySelectorAll('.debug-btn').forEach(function(b) {
      b.disabled = !enabled;
    });
  }

  /**
   * Crea (o reutilitza) una fila de resultats en estat "running".
   */
  function ensureRow(goalId, arxiu, label) {
    if (state.rows[goalId]) return state.rows[goalId];

    var resultsEl = document.getElementById('dbg-results');
    var row = document.createElement('div');
    row.className = 'dbg-result';
    row.innerHTML =
      '<span class="dbg-row-status s-running" data-status>⏳</span>' +
      '<span class="dbg-row-label" data-label>' +
        escapeHTML(label) + ' <code>' + escapeHTML(goalId) + '</code></span>' +
      '<span class="dbg-row-detail" data-detail>' +
        'Carregant <code>' + escapeHTML(arxiu) + '</code>…' +
      '</span>';
    resultsEl.appendChild(row);
    state.rows[goalId] = row;
    return row;
  }

  /**
   * Actualitza una fila amb el resultat final.
   */
  function updateRow(row, result) {
    var statusEl = row.querySelector('[data-status]');
    var detailEl = row.querySelector('[data-detail]');

    if (result.error) {
      statusEl.textContent = '!';
      statusEl.className = 'dbg-row-status s-fail';
      detailEl.innerHTML = '<span class="ko">Error:</span> ' + escapeHTML(result.error);
      return;
    }

    var passed = result.passed;
    statusEl.textContent = passed ? '✓' : '✗';
    statusEl.className = 'dbg-row-status ' + (passed ? 's-pass' : 's-fail');

    if (result.demos) {
      detailEl.innerHTML = passed
        ? result.applets + ' applets, ' + result.objectes + ' objectes amb nom: ' +
          '<span class="ok">tots hi són i estan definits</span>'
        : result.problemes.map(function(p) {
            return '<span class="ko">✗</span> ' + escapeHTML(p);
          }).join('<br>');
      return;
    }

    var corr = result.correctResult || {};
    var wrng = result.wrongResult || {};

    // Mostra comandes que han fallat (evalCommand → false): ajuda
    // a diagnosticar problemes de sintaxi de GeoGebra.
    function failedNote(r) {
      if (!r.failedCommands || r.failedCommands.length === 0) return '';
      return '<br><span class="ko">⚠ Comandes que GeoGebra ha rebutjat:</span> <code>' +
             r.failedCommands.map(escapeHTML).join('</code>, <code>') + '</code>';
    }

    detailEl.innerHTML =
      'Solució correcta → badge: <code>' + escapeHTML(corr.text || '?') + '</code> ' +
        '<span class="' + (result.correctPassed ? 'ok' : 'ko') + '">' +
        (result.correctPassed ? '✓' : '✗ s\'esperava ✓ Correcte') + '</span>' +
        failedNote(corr) + '<br>' +
      'Solució incorrecta → badge: <code>' + escapeHTML(wrng.text || '?') + '</code> ' +
        '<span class="' + (result.wrongPassed ? 'ok' : 'ko') + '">' +
        (result.wrongPassed ? '✓' : '✗ s\'esperava ✗ Incorrecte') + '</span>' +
        failedNote(wrng);
  }

  /**
   * Actualitza el resum superior segons quants tests han passat.
   */
  function updateSummary(state2) {
    var sum = document.getElementById('dbg-summary');
    if (!sum) return;
    if (state2.running) {
      sum.className = 'dbg-summary dbg-summary-running';
      sum.textContent = '⏳ Test en curs… (' + state2.done + '/' + state2.total + ')';
      return;
    }
    if (state2.fail === 0) {
      sum.className = 'dbg-summary dbg-summary-pass';
      sum.textContent = '✓ Tots passen (' + state2.pass + '/' + state2.total + ')';
    } else {
      sum.className = 'dbg-summary dbg-summary-fail';
      sum.textContent = '✗ ' + state2.fail + ' fallades / ' + state2.total +
                        ' tests (' + state2.pass + ' OK)';
    }
  }

  function escapeHTML(s) {
    s = String(s);
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * Executa una llista de tests seqüencialment.
   * tasks: array de { arxiu, goalId, label }
   */
  function runTestList(tasks) {
    if (state.running) return;
    state.running = true;
    setButtonsEnabled(false);

    var st = { total: tasks.length, done: 0, pass: 0, fail: 0, running: true };

    // Reset àrea de resultats
    var resultsEl = document.getElementById('dbg-results');
    resultsEl.innerHTML = '<div class="dbg-summary dbg-summary-running" id="dbg-summary">⏳ Inicialitzant…</div>';
    state.rows = {};

    // Crea les files en estat "running" abans de començar
    tasks.forEach(function(t) { ensureRow(t.goalId, t.arxiu, t.label); });
    updateSummary(st);

    // Cadena de Promises seqüencial
    var p = Promise.resolve();
    tasks.forEach(function(t) {
      p = p.then(function() {
        var row = state.rows[t.goalId];
        var detailEl = row.querySelector('[data-detail]');
        detailEl.innerHTML = 'Carregant l\'applet GeoGebra de <code>' +
                             escapeHTML(t.arxiu) + '</code>…';
        var run = t.demos ? comprovaDemos(t.arxiu) : runTestForFile(t.arxiu, t.goalId);
        return run.then(function(result) {
          updateRow(row, result);
          st.done++;
          if (result.passed) st.pass++; else st.fail++;
          updateSummary(st);
        });
      });
    });

    p.then(function() {
      st.running = false;
      updateSummary(st);
      state.running = false;
      setButtonsEnabled(true);
    });
  }

  /**
   * Construeix la llista de tasks a partir de CAPITOLS_DATA / REPTES_DATA.
   */
  function tasksForAllCapitols() {
    return CAPITOLS_DATA
      .filter(function(c) { return c.goalId && TEST_SOLUTIONS[c.goalId]; })
      .map(function(c) {
        return { arxiu: c.arxiu, goalId: c.goalId,
                 label: 'Cap ' + c.num + ' — ' + c.titol };
      });
  }
  function tasksForAllDemos() {
    return CAPITOLS_DATA.map(function(c) {
      return { arxiu: c.arxiu, goalId: 'demos-cap-' + c.num, demos: true,
               label: 'Cap ' + c.num + ' — demostracions' };
    });
  }
  function tasksForAllReptes() {
    return REPTES_DATA
      .filter(function(r) { return r.goalId && TEST_SOLUTIONS[r.goalId]; })
      .map(function(r) {
        return { arxiu: r.arxiu, goalId: r.goalId,
                 label: 'Repte ' + r.id.toUpperCase() + ' — ' + r.titol };
      });
  }


  // ══════════════════════════════════════════════════════════
  // 6. RENDER del panell
  // ══════════════════════════════════════════════════════════

  function renderDebugPanel() {
    injectStyles();

    // Substitueix el hero i la llista normal del curs
    var hero = document.querySelector('.curs-index-hero');
    if (hero) {
      hero.innerHTML =
        '<h1>🧪 Mode Debug</h1>' +
        '<p>Test automàtic de tots els exercicis amb botó <strong>✓ Comprova</strong>.</p>';
    }

    var listEl = document.getElementById('capitols-list');
    if (listEl) listEl.innerHTML = '';

    // Avís si servim per file://: Chrome no permet accedir al
    // contingut d'iframes file:// → els tests no funcionaran.
    var fileProtocolWarning = '';
    if (location.protocol === 'file:') {
      fileProtocolWarning =
        '<div style="background:#fef3c7;border:1px solid #f59e0b;' +
        'border-radius:6px;padding:10px 14px;margin-bottom:14px;' +
        'font-size:0.78rem;color:#78350f;">' +
        '⚠ <strong>Atenció:</strong> estàs servint la pàgina amb el protocol ' +
        '<code>file://</code>. Alguns navegadors (Chrome) bloquegen l\'accés ' +
        'entre iframes file:// i els tests poden fallar amb error de seguretat. ' +
        'Si això passa, serveix el projecte amb un servidor HTTP local, per exemple:<br>' +
        '<code>python3 -m http.server</code> i obre ' +
        '<code>http://localhost:8000/curs/index.html?debug=1</code>' +
        '</div>';
    }

    // Panell
    var panel = document.createElement('div');
    panel.className = 'debug-panel';

    var capButtons = CAPITOLS_DATA
      .filter(function(c) { return c.goalId && TEST_SOLUTIONS[c.goalId]; })
      .map(function(c) {
        return '<button class="debug-btn" data-test-arxiu="' +
               escapeHTML(c.arxiu) + '" data-test-goal="' +
               escapeHTML(c.goalId) + '" data-test-label="Cap ' + c.num +
               ' — ' + escapeHTML(c.titol) +
               '">Cap ' + c.num + ' (' + escapeHTML(c.arxiu) + ')</button>';
      }).join('');

    var repButtons = REPTES_DATA
      .filter(function(r) { return r.goalId && TEST_SOLUTIONS[r.goalId]; })
      .map(function(r) {
        return '<button class="debug-btn" data-test-arxiu="' +
               escapeHTML(r.arxiu) + '" data-test-goal="' +
               escapeHTML(r.goalId) + '" data-test-label="Repte ' + r.id.toUpperCase() +
               ' — ' + escapeHTML(r.titol) +
               '">Repte ' + r.id.toUpperCase() + ' (' + escapeHTML(r.arxiu) + ')</button>';
      }).join('');

    panel.innerHTML =
      '<h2>🧪 Mode Debug — Validació automàtica del botó "Comprova"</h2>' +
      '<p class="debug-intro">' +
        'Per a cada exercici amb botó <strong>✓ Comprova</strong>, el sistema simula:<br>' +
        '&nbsp;&nbsp;1) una <strong>solució correcta</strong> → s\'espera el badge "<strong>✓ Correcte</strong>"<br>' +
        '&nbsp;&nbsp;2) una <strong>solució incorrecta</strong> → s\'espera el badge "<strong>✗ Incorrecte</strong>"<br>' +
        'Un test passa només si les dues simulacions donen el resultat esperat. ' +
        'El capítol 0 no té el botó: es mira si queden marcats els sis passos. ' +
        'Cada test carrega la pàgina dos cops en iframes ocults (un per cada simulació) ' +
        'i triga uns 10–20 segons.<br>' +
        'Les <strong>demostracions</strong> carreguen cada capítol un cop i miren que GeoGebra ' +
        'no hagi rebutjat cap ordre i que cada objecte amb nom existeixi i estigui definit.<br>' +
        'GitHub passa totes aquestes proves cada setmana (tools/prova-e2e.js).' +
      '</p>' +

      fileProtocolWarning +

      '<div class="debug-actions">' +
        '<button class="debug-btn debug-btn-primary" id="dbg-all">' +
          '▶ Tots (capítols, reptes i demostracions)</button>' +
        '<button class="debug-btn" id="dbg-all-cap">▶ Tots els capítols</button>' +
        '<button class="debug-btn" id="dbg-all-rep">▶ Tots els reptes</button>' +
        '<button class="debug-btn" id="dbg-demos">▶ Demostracions dels capítols</button>' +
      '</div>' +

      '<div class="debug-individual">' +
        '<details>' +
          '<summary>Test d\'un sol capítol</summary>' +
          '<div class="dbg-grid">' + capButtons + '</div>' +
        '</details>' +
        '<details>' +
          '<summary>Test d\'un sol repte</summary>' +
          '<div class="dbg-grid">' + repButtons + '</div>' +
        '</details>' +
      '</div>' +

      '<div class="debug-results" id="dbg-results"></div>';

    // Insereix el panell després del hero
    (listEl ? listEl.parentNode : document.body).insertBefore(panel,
      listEl || null);

    // ── Handlers ────────────────────────────────────────────

    document.getElementById('dbg-all').addEventListener('click', function() {
      runTestList(tasksForAllCapitols().concat(tasksForAllReptes(), tasksForAllDemos()));
    });
    document.getElementById('dbg-demos').addEventListener('click', function() {
      runTestList(tasksForAllDemos());
    });
    document.getElementById('dbg-all-cap').addEventListener('click', function() {
      runTestList(tasksForAllCapitols());
    });
    document.getElementById('dbg-all-rep').addEventListener('click', function() {
      runTestList(tasksForAllReptes());
    });

    panel.querySelectorAll('[data-test-arxiu]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var arxiu = btn.getAttribute('data-test-arxiu');
        var goal  = btn.getAttribute('data-test-goal');
        var label = btn.getAttribute('data-test-label');
        runTestList([{ arxiu: arxiu, goalId: goal, label: label }]);
      });
    });
  }


  // ── Inicialització ────────────────────────────────────────

  function init() {
    // Esperem que CAPITOLS_DATA i REPTES_DATA estiguin disponibles
    // (definits a capitols.js, carregat abans).
    if (typeof CAPITOLS_DATA === 'undefined' || typeof REPTES_DATA === 'undefined') {
      // Reintentem en uns ms
      setTimeout(init, 50);
      return;
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', renderDebugPanel);
    } else {
      renderDebugPanel();
    }
  }

  init();

})();
