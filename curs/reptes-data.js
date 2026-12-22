// Fitxer generat: no l'editis a mà.
// Surt de tools/temes.json i de tools/pages/repte-*.json amb «node tools/generate-pages.js».

// Reptes: una graella de temes × 3 nivells ('a' Fàcil, 'b' Mitjà, 'c' Difícil), en l'ordre
// de la navegació. Una casella sense repte no hi surt.

var TEMES_DATA = [
  { num: 1, titol: 'El triangle' },
  { num: 2, titol: 'El quadrat' },
  { num: 3, titol: 'La circumferència' },
  { num: 4, titol: 'Polígons regulars' },
  { num: 5, titol: 'Mediatriu i circumcentre' },
  { num: 6, titol: 'Bisectriu i incentre' },
  { num: 7, titol: 'Perpendiculars i paral·leles' },
  { num: 8, titol: 'Transformacions' },
  { num: 9, titol: 'Funcions i corbes' },
  { num: 10, titol: 'Lliscadors i lloc geomètric' },
];

var REPTES_DATA = [
  { id: '1a', tema: 1, nivell: 'a', titol: 'Triangle equilàter', arxiu: 'repte-1a.html', goalId: 'repte-1a', dificultat: 'facil' },
  { id: '1b', tema: 1, nivell: 'b', titol: 'Triangle 3-4-5', arxiu: 'repte-1b.html', goalId: 'repte-1b', dificultat: 'mitja' },
  { id: '1c', tema: 1, nivell: 'c', titol: 'Triangle medial', arxiu: 'repte-1c.html', goalId: 'repte-1c', dificultat: 'dificil' },
  { id: '2a', tema: 2, nivell: 'a', titol: 'Quadrat a l\'origen', arxiu: 'repte-2a.html', goalId: 'repte-2a', dificultat: 'facil' },
  { id: '2b', tema: 2, nivell: 'b', titol: 'Quadrat per vèrtexs oposats', arxiu: 'repte-2b.html', goalId: 'repte-2b', dificultat: 'mitja' },
  { id: '2c', tema: 2, nivell: 'c', titol: 'Duplicació del quadrat', arxiu: 'repte-2c.html', goalId: 'repte-2c', dificultat: 'dificil' },
  { id: '3a', tema: 3, nivell: 'a', titol: 'Circumferències concèntriques', arxiu: 'repte-3a.html', goalId: 'repte-3a', dificultat: 'facil' },
  { id: '3b', tema: 3, nivell: 'b', titol: 'Circumferència per dos punts', arxiu: 'repte-3b.html', goalId: 'repte-3b', dificultat: 'mitja' },
  { id: '3c', tema: 3, nivell: 'c', titol: 'Circumferència circumscrita', arxiu: 'repte-3c.html', goalId: 'repte-3c', dificultat: 'dificil' },
  { id: '4a', tema: 4, nivell: 'a', titol: 'Pentàgon regular', arxiu: 'repte-4a.html', goalId: 'repte-4a', dificultat: 'facil' },
  { id: '4b', tema: 4, nivell: 'b', titol: 'Hexàgon inscrit', arxiu: 'repte-4b.html', goalId: 'repte-4b', dificultat: 'mitja' },
  { id: '4c', tema: 4, nivell: 'c', titol: 'Octàgon dins d\'un quadrat', arxiu: 'repte-4c.html', goalId: 'repte-4c', dificultat: 'dificil' },
  { id: '5a', tema: 5, nivell: 'a', titol: 'Mediatriu d\'un segment', arxiu: 'repte-5a.html', goalId: 'repte-5a', dificultat: 'facil' },
  { id: '5b', tema: 5, nivell: 'b', titol: 'El circumcentre', arxiu: 'repte-5b.html', goalId: 'repte-5b', dificultat: 'mitja' },
  { id: '5c', tema: 5, nivell: 'c', titol: 'Tales i la hipotenusa', arxiu: 'repte-5c.html', goalId: 'repte-5c', dificultat: 'dificil' },
  { id: '6a', tema: 6, nivell: 'a', titol: 'Bisectriu d\'un angle', arxiu: 'repte-6a.html', goalId: 'repte-6a', dificultat: 'facil' },
  { id: '6b', tema: 6, nivell: 'b', titol: 'L\'incentre', arxiu: 'repte-6b.html', goalId: 'repte-6b', dificultat: 'mitja' },
  { id: '6c', tema: 6, nivell: 'c', titol: 'Circumferència inscrita', arxiu: 'repte-6c.html', goalId: 'repte-6c', dificultat: 'dificil' },
  { id: '7a', tema: 7, nivell: 'a', titol: 'Perpendicular i peu', arxiu: 'repte-7a.html', goalId: 'repte-7a', dificultat: 'facil' },
  { id: '7b', tema: 7, nivell: 'b', titol: 'Paral·leles a distància 2', arxiu: 'repte-7b.html', goalId: 'repte-7b', dificultat: 'mitja' },
  { id: '7c', tema: 7, nivell: 'c', titol: 'L\'ortocentre', arxiu: 'repte-7c.html', goalId: 'repte-7c', dificultat: 'dificil' },
  { id: '8a', tema: 8, nivell: 'a', titol: 'Translació d\'un triangle', arxiu: 'repte-8a.html', goalId: 'repte-8a', dificultat: 'facil' },
  { id: '8b', tema: 8, nivell: 'b', titol: 'Rotació de 60°', arxiu: 'repte-8b.html', goalId: 'repte-8b', dificultat: 'mitja' },
  { id: '8c', tema: 8, nivell: 'c', titol: 'Reflexió amb lliscament', arxiu: 'repte-8c.html', goalId: 'repte-8c', dificultat: 'dificil' },
  { id: '9a', tema: 9, nivell: 'a', titol: 'Arrels de la paràbola', arxiu: 'repte-9a.html', goalId: 'repte-9a', dificultat: 'facil' },
  { id: '9b', tema: 9, nivell: 'b', titol: 'Paràbola i recta', arxiu: 'repte-9b.html', goalId: 'repte-9b', dificultat: 'mitja' },
  { id: '9c', tema: 9, nivell: 'c', titol: 'Sinus i cosinus', arxiu: 'repte-9c.html', goalId: 'repte-9c', dificultat: 'dificil' },
  { id: '10a', tema: 10, nivell: 'a', titol: 'Polígon dinàmic', arxiu: 'repte-10a.html', goalId: 'repte-10a', dificultat: 'facil' },
  { id: '10b', tema: 10, nivell: 'b', titol: 'Lloc del punt mig', arxiu: 'repte-10b.html', goalId: 'repte-10b', dificultat: 'mitja' },
  { id: '10c', tema: 10, nivell: 'c', titol: 'L\'el·lipse com a lloc geomètric', arxiu: 'repte-10c.html', goalId: 'repte-10c', dificultat: 'dificil' },
];
