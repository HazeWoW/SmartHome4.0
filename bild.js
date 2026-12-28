'use strict';
/* SmartHome 4.0 – Zeichnung (Puppenhaus), Welt 440 x 440 */
const WELT = { w: 514, get o() { return S.hat.dach ? -178 : 0; }, get u() { return S.hat.keller ? 524 : 436; }, get h() { return this.u - this.o; } }; // o = oberer, u = unterer Rand; rechts Platz für Tonnen
const TUEREN = [['schlaf', 'flur', 0, 206], ['flur', 'bad', 0, 292], ['wohn', 'kueche', 1, 292], ['arbeit', 'dflur', -1, 206], ['dflur', 'hobby', -1, 292]];
const tueren = () => TUEREN.filter(t => t[2] >= 0 || S.hat.dach);
const deckeY = r => r === 'keller' ? 414 : BODEN[RAUM[r].f] - 170;
const raumH = r => r === 'keller' ? 100 : 170;
const sicht = () => RAEUME.filter(r => (r !== 'keller' || S.hat.keller) && (!RAUM[r].dach || S.hat.dach));
const blinkt = r => S.lampe[r].blink && S.t * 3 % 2 < 1;
const lampeV = r => S.lampe[r].blink ? (blinkt(r) ? 100 : 0) : S.lampe[r].v;
const figOrt = () => ortVon(S.f);
function ortVon(f) { if (f.tr == null) return { x: f.x, y: BODEN[f.fl] }; const o = f.tb || 0; return { x: TREPPE.u + 6 + (TREPPE.o - TREPPE.u - 6) * f.tr, y: BODEN[o + 1] + (BODEN[o] - BODEN[o + 1]) * f.tr }; }
let cv, cx, lay, lx, DPR = 1, SC = 1;
function bildInit(c) { cv = c; cx = c.getContext('2d'); lay = document.createElement('canvas'); lx = lay.getContext('2d'); bildGroesse(); }
function bildGroesse() {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  DPR = Math.min(3, window.devicePixelRatio || 1); cv.width = lay.width = Math.round(w * DPR); cv.height = lay.height = Math.round(h * DPR);
  const b = Math.min(w / WELT.w, h / WELT.h); cv._h = WELT.h; cv._b = { sc: b, ox: (w - WELT.w * b) / 2, oy: h - WELT.u * b }; blick();
}
/* Ansicht: z = Vergrößerung, x/y = Mitte in Weltpunkten */
const ansicht = { z: 1, x: 257, y: 200 };
function blick() {
  const w = cv.clientWidth, h = cv.clientHeight, a = ansicht, halt = (m, v, lo, hi) => hi - lo <= 2 * v ? (lo + hi) / 2 : clamp(m, lo + v, hi - v);
  a.z = clamp(a.z, 1, 5); SC = cv._b.sc * a.z; if (a.z === 1) { cv._ox = cv._b.ox; cv._oy = cv._b.oy; return; }
  a.x = halt(a.x, w / 2 / SC, 0, WELT.w + (S.hat.dach ? 44 : 0)); a.y = halt(a.y, h / 2 / SC, WELT.o, WELT.u); cv._ox = w / 2 - a.x * SC; cv._oy = h / 2 - a.y * SC;
}
function etage(f) { // null = ganzes Haus
  if (f == null) ansicht.z = 1; else { const s = Math.max(cv._b.sc * 1.02, (cv.clientWidth - 52) / 480); ansicht.z = s / cv._b.sc; ansicht.x = cv.clientWidth / 2 / s + 1; ansicht.y = BODEN[f] - (f === 2 ? 50 : 85); } blick();
}
const weltPunkt = (px, py) => ({ x: (px - cv._ox) / SC, y: (py - cv._oy) / SC });
function rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } }
function kreis(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function linie(c, pts, w, col) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };

function himmel(c, T, w0, w1, y0) {
  const g = c.createLinearGradient(0, y0, 0, 420), d = T < .5 ? T * 2 : 1, tag = Math.max(0, T * 2 - 1);
  const oben = T < .5 ? mix('#141a33', '#54607f', d) : mix('#54607f', '#8fc3d6', tag), unten = T < .5 ? mix('#2a2d4a', '#e39a6b', d) : mix('#e39a6b', '#f3e6cc', tag);
  g.addColorStop(0, oben); g.addColorStop(1, unten); c.fillStyle = g; c.fillRect(w0, y0, w1 - w0, 540 - y0); const mx = S.hat.dach ? w1 - 26 : 436, my = S.hat.dach ? y0 + 34 : Math.max(y0 + 22, 16);
  if (T < .5) { c.globalAlpha = 1 - T * 2; for (let i = 0; i < 46; i++) { const x = w0 + (i * 97.3 % (w1 - w0)), y = y0 + (i * 53.7 % (260 - y0)); kreis(c, x, y, i % 5 ? .7 : 1.3, '#fff6dc'); } kreis(c, mx, my, 9, '#f6ecca'); kreis(c, mx - 4, my - 2, 8, oben); c.globalAlpha = 1; }
  c.fillStyle = mix('#1f2a33', '#9db58c', T); c.beginPath(); c.moveTo(w0, 440); c.lineTo(w0, 330); c.quadraticCurveTo(80, 270, 210, 325); c.quadraticCurveTo(350, 265, w1, 320); c.lineTo(w1, 440); c.fill();
  c.fillStyle = mix('#1a221f', '#6f8c62', T); c.fillRect(w0, 404, w1 - w0, 140);
  if (S.hat.keller) { c.fillStyle = mix('#241c19', '#7a5a43', T); c.fillRect(w0, 418, w1 - w0, 130); c.fillStyle = mix('#1c1614', '#644834', T); for (let i = 0; i < 60; i++) { const x = w0 + (i * 71.7 % (w1 - w0)); c.beginPath(); c.ellipse(x, 426 + i * 37.3 % 96, 4 + i % 3 * 2, 2.4, 0, 0, 7); c.fill(); } }
}
function fenster(c, r, T) {
  const R = RAUM[r], b = BODEN[R.f], [a, e] = R.win, y = b - 138, h = 62, w = e - a;
  rr(c, a - 4, y - 4, w + 8, h + 8, 3, '#f4ead8'); 
  c.save(); c.beginPath(); c.rect(a, y, w, h); c.clip();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, T < .5 ? mix('#18203c', '#6d7393', T * 2) : mix('#6d7393', '#9fd0de', T * 2 - 1)); g.addColorStop(1, T < .5 ? mix('#30345a', '#eeab7c', T * 2) : mix('#eeab7c', '#f7edd6', T * 2 - 1)); c.fillStyle = g; c.fillRect(a, y, w, h);
  c.fillStyle = mix('#1d2a2d', '#7fa06f', T); c.beginPath(); c.ellipse(a + w * .3, y + h + 6, w * .6, 20, 0, 0, 7); c.ellipse(a + w * .9, y + h + 4, w * .4, 15, 0, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#f4ead8'; c.fillRect(a + w / 2 - 1.2, y, 2.4, h);
  if (S.fen[r].auf) { c.beginPath(); c.moveTo(a, y); c.lineTo(a - 11, y - 5); c.lineTo(a - 11, y + h + 5); c.lineTo(a, y + h); c.closePath(); c.fillStyle = 'rgba(200,226,230,.5)'; c.fill(); linie(c, [[a, y], [a - 11, y - 5], [a - 11, y + h + 5], [a, y + h]], 2, '#f4ead8'); for (let i = 0; i < 3; i++) { const q = (S.t * 9 + i * 13) % 34; linie(c, [[a + 6 + q, y + 14 + i * 14], [a + 13 + q, y + 12 + i * 14]], 1.2, 'rgba(255,255,255,.6)'); } }
  if (S.hat['fmotor_' + r]) { rr(c, a - 8, y + h - 14, 7, 13, 2, '#4a5257'); kreis(c, a - 4.5, y + h - 10, 1.2, S.fen[r].auf ? '#7fc07a' : '#8d9aa0'); linie(c, [[a - 4.5, y + h - 2], [S.fen[r].auf ? a - 10 : a + 5, y + h + 2]], 1.6, '#8d9aa0'); }
  const p = S.rollo[r].p; c.fillStyle = '#c9b79b'; rr(c, a - 4, y - 8, w + 8, 7, 2, S.hat['rollo_' + r] ? '#6f7f78' : '#b59f82');
  if (p > 0) { const H = h * p; c.fillStyle = '#d8c6a6'; c.fillRect(a - 1, y - 1, w + 2, H + 1); c.strokeStyle = 'rgba(110,85,60,.35)'; c.lineWidth = .8; for (let k = 5; k < H; k += 5) { c.beginPath(); c.moveTo(a - 1, y + k); c.lineTo(e + 1, y + k); c.stroke(); } rr(c, a - 1, y + H - 2, w + 2, 3, 1, '#a88d6b'); }
  rr(c, a - 7, y + h + 4, w + 14, 4, 2, '#e6d6bb');
}
function lampe(c, r) {
  const R = RAUM[r], k = r === 'keller', y = deckeY(r) - (k ? 10 : 0), v = lampeV(r), x = R.lampe;
  linie(c, [[x, y], [x, y + 20]], 1.2, '#4c3f38');
  c.beginPath(); c.moveTo(x - 6, y + 20); c.lineTo(x + 6, y + 20); c.quadraticCurveTo(x + 13, y + 24, x + 14, y + 32); c.lineTo(x - 14, y + 32); c.quadraticCurveTo(x - 13, y + 24, x - 6, y + 20); c.fillStyle = S.hat['lampe_' + r] ? '#a9502f' : '#7b6a5c'; c.fill();
  kreis(c, x, y + 33, 4, v ? '#fff3c9' : '#b9ab98');
}
function schalterUndMelder(c, r) {
  const R = RAUM[r], b = BODEN[R.f];
  rr(c, R.sw - 3.5, b - 64, 7, 9, 1.5, '#fbf5e8'); rr(c, R.sw - 1.5, b - 62, 3, 5, 1, S.lampe[r].v ? '#e0a040' : '#c4b8a2');
  if (S.hat['luft_' + r]) { const q = S.luftQ[r]; rr(c, R.sw - 3.5, b - 79, 7, 11, 1.8, '#f7f2e6'); kreis(c, R.sw, b - 73.5, 2, S.luftS[r] ? '#e4572e' : q > S.cfg.luftAb * .6 ? '#e6b85c' : '#7fc07a'); }
  if (S.hat['luefter_' + r]) { const [x, y] = { arbeit: [181, -74], hobby: [394, -78], keller: [182, 440] }[r], w = S.lueft[r].an ? S.t * 22 : .4; rr(c, x - 11, y - 11, 22, 22, 3, '#d9d5cb'); kreis(c, x, y, 9, '#3d4448'); for (let i = 0; i < 4; i++) { const k = w + i * Math.PI / 2; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 8, k, k + .75); c.closePath(); c.fillStyle = '#a9b4b8'; c.fill(); } kreis(c, x, y, 2, '#6c7478'); if (S.lueft[r].an) for (let i = 0; i < 3; i++) { const z = (S.t * 7 + i * 7) % 21; linie(c, [[x - 32 + z, y + 4 + i * 5], [x - 26 + z, y + 3 + i * 4]], 1, 'rgba(255,255,255,.45)'); } }
  if (S.hat['melder_' + r]) { const o = deckeY(r) + 5, x = r === 'schlaf' || r === 'hobby' || r === 'wohn' || r === 'keller' ? R.x0 + 9 : R.x1 - 9, hell = S.t - S.beweg[r] < .6; rr(c, x - 5, o, 10, 8, 3, '#f7f2e6'); kreis(c, x, o + 6, 2.2, hell ? '#e4572e' : '#6c6a66'); }
}
function raumWand(c, r, farbe, unten) {
  const R = RAUM[r], b = BODEN[R.f], w = R.x1 - R.x0; const g = c.createLinearGradient(0, b - 170, 0, b); g.addColorStop(0, farbe); g.addColorStop(1, unten); c.fillStyle = g; c.fillRect(R.x0, b - 170, w, 170);
  c.fillStyle = 'rgba(255,250,235,.55)'; c.fillRect(R.x0, b - 7, w, 3); 
}
function dielen(c, x0, x1, y) { c.fillStyle = '#a5714a'; c.fillRect(x0, y - 4, x1 - x0, 6); c.fillStyle = 'rgba(70,40,20,.35)'; for (let x = x0 + 18; x < x1; x += 27) c.fillRect(x, y - 4, 1, 6); }
function schatten(c, x, y, w) { c.fillStyle = 'rgba(50,30,20,.18)'; c.beginPath(); c.ellipse(x, y, w, 3, 0, 0, 7); c.fill(); }

function heizkoerper(c, r, x, y, w, h) { const v = heizt(r); if (v > .05) { c.fillStyle = 'rgba(255,120,50,' + .16 * v + ')'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * .75, h * .9, 0, 0, 7); c.fill(); } rr(c, x, y, w, h, 2, '#f3ecdf'); c.fillStyle = v > .05 ? '#e39a6b' : '#cfc4b0'; for (let i = 3; i < w - 2; i += 4) c.fillRect(x + i, y + 2, 1.4, h - 4); kreis(c, x + w + 1.5, y + 3, 2.4, S.hat['therm_' + r] ? '#4b5156' : '#d8cdb9'); }
function moebelSchlaf(c, T) {
  c.save(); const b = 226; raumWand(c, 'schlaf', '#b7c2a2', '#a4b18e'); fenster(c, 'schlaf', T);
  // Bild
  rr(c, 160, b - 124, 26, 32, 2, '#8a5f3e'); rr(c, 162.5, b - 121.5, 21, 27, 1, '#f0e2c6'); kreis(c, 173, b - 112, 5, '#d08a4e'); c.fillStyle = '#7f9a78'; c.beginPath(); c.ellipse(173, b - 97, 9, 6, 0, Math.PI, 0); c.fill();
  dielen(c, 16, 206, b);
  heizkoerper(c, 'schlaf', 157, b - 33, 34, 24);
  // Schrank
  rr(c, 20, b - 98, 34, 95, 3, '#8f5f3d'); rr(c, 22, b - 95, 14.5, 88, 2, '#b07a50'); rr(c, 38, b - 95, 14, 88, 2, '#b07a50'); kreis(c, 34, b - 50, 1.3, '#f0dcb0'); kreis(c, 40.5, b - 50, 1.3, '#f0dcb0');
  // Bett
  if (S.hat.dach) { rr(c, 60, b - 58, 6, 40, 3, '#6f472e'); rr(c, 64, b - 41, 77, 14, 4, '#e6dcc9'); rr(c, 68, b - 47, 20, 9, 4, '#f3ead9'); bettVon(c, S.p2, -12); }
  schatten(c, 98, b - 1, 42); rr(c, 58, b - 46, 6, 44, 3, '#7e5236'); rr(c, 60, b - 20, 78, 13, 3, '#9a6744'); rr(c, 62, b - 29, 75, 12, 4, '#f3ead9'); rr(c, 66, b - 35, 20, 9, 4, '#fffaf0'); c.fillStyle = '#7e5236'; c.fillRect(62, b - 8, 4, 7); c.fillRect(132, b - 8, 4, 7);
  if (!tut('schlafen') || S.p2 && !als(erste(), schlaeft)) decke(c, false);
  // Wäschekorb
  const kf = S.H.korb / 100; if (kf > .04) { for (let i = 0; i < 1 + kf * 5; i++) kreis(c, 141 + i % 3 * 2.6, b - 16 - Math.floor(i / 3) * 4, 3.4, ['#b8573a', '#e9dcc4', '#54788a', '#d9a441'][i % 4]); } c.beginPath(); c.moveTo(136.5, b - 16); c.lineTo(150.5, b - 16); c.lineTo(149, b - 3); c.lineTo(138, b - 3); c.closePath(); c.fillStyle = '#d9b98a'; c.fill();
  if (S.hat.dach) { c.restore(); return; }
  schreibtisch(c, b); c.restore();
}
function schreibtisch(c, b) {
  schatten(c, 170, b - 1, 24); rr(c, 150, b - 38, 48, 4, 1.5, '#8a5a3a'); c.fillStyle = '#6f472e'; c.fillRect(153, b - 34, 3, 32); c.fillRect(192, b - 34, 3, 32); rr(c, 180, b - 52, 3, 14, 1, '#44484c'); 
  const an = tut('arbeiten'); rr(c, 178, b - 66, 4, 24, 1.5, '#2e3236'); if (an) { c.fillStyle = 'rgba(170,215,230,.75)'; c.fillRect(176.6, b - 64, 1.6, 20); } rr(c, 187, b - 45, 7, 7, 1.5, '#b8573a');
}
function bettVon(c, p, dy) { // hintere Bettseite
  c.save(); c.translate(2, dy); if (p && als(p, schlaeft)) { als(p, () => liegend(c)); decke(c, true, '#54788a'); } else decke(c, false, '#54788a'); c.restore();
}
function moebelFlur(c) {
  const b = 226; raumWand(c, 'flur', '#e3cda6', '#d6ba8c'); dielen(c, 214, 292, b); c.save(); c.translate(34, 0);
  c.fillStyle = '#5d463a'; c.fillRect(200, b - 4, 26, 6); linie(c, [[199, b - 3], [199, b - 32], [224, b - 32]], 2.2, '#6f472e'); for (let x = 205; x < 224; x += 6) linie(c, [[x, b - 31], [x, b - 3]], 1, '#8a5a3a');
  c.restore();
  // Garderobe, Bild, Läufer (mit Treppe ins Dachgeschoss rückt beides nach rechts)
  const dg = S.hat.dach; if (dg) treppe(c, b); c.save(); c.translate(dg ? 50 : 0, dg ? 12 : 0);
  rr(c, 218, b - 100, 15, 3, 1, '#7e5236'); [[220, '#b8573a', 30], [226, '#54788a', 34]].forEach(([x, f, h]) => { rr(c, x - 2, b - 97, 8, h, 3, f); }); c.restore(); c.save(); c.translate(dg ? 6 : 0, dg ? -4 : 0); rr(c, 264, b - 118, 18, 22, 1.5, '#8a5f3e'); rr(c, 266, b - 116, 14, 18, 1, '#f0e2c6'); c.fillStyle = '#54788a'; c.beginPath(); c.moveTo(266, b - 98); c.lineTo(272, b - 109); c.lineTo(280, b - 98); c.fill(); c.restore(); rr(c, 264, b - 4, 26, 3, 1, '#b8573a');
}
function decke(c, voll, farbe) {
  const b = 226, h = voll ? 17 : 11; c.beginPath(); c.moveTo(voll ? 80 : 88, b - 16); c.lineTo(voll ? 80 : 88, b - 27); c.quadraticCurveTo(voll ? 90 : 100, b - 25 - h, 112, b - 26 - h * .6); c.quadraticCurveTo(132, b - 36, 139, b - 28); c.lineTo(139, b - 14); c.closePath(); c.fillStyle = farbe || '#c4694a'; c.fill();
  linie(c, [[voll ? 82 : 90, b - 19], [138, b - 18]], 2, 'rgba(255,235,210,.35)');
}
function moebelBad(c, T) {
  const b = 226; raumWand(c, 'bad', '#e9dcc6', '#dccbb0'); c.save(); c.translate(42, 0); c.fillStyle = '#7fa39b'; c.fillRect(258, b - 62, 166, 58); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .8; for (let x = 258; x < 424; x += 12) { c.beginPath(); c.moveTo(x, b - 62); c.lineTo(x, b - 4); c.stroke(); } for (let y = b - 62; y < b; y += 12) { c.beginPath(); c.moveTo(258, y); c.lineTo(424, y); c.stroke(); }
  c.fillStyle = '#d3c3a6'; c.fillRect(258, b - 64, 166, 3); c.translate(-42, 0); fenster(c, 'bad', T); c.translate(42, 0); heizkoerper(c, 'bad', 312.5, b - 100, 8, 46); c.fillStyle = '#c9bba4'; c.fillRect(258, b - 4, 166, 6);
  // Waschbecken + Spiegel
  c.beginPath(); c.ellipse(296, b - 86, 14, 18, 0, 0, 7); c.fillStyle = '#a5714a'; c.fill(); c.beginPath(); c.ellipse(296, b - 86, 11.5, 15.5, 0, 0, 7); c.fillStyle = '#cfe0df'; c.fill(); linie(c, [[290, b - 80], [299, b - 95]], 1.6, 'rgba(255,255,255,.7)');
  rr(c, 282, b - 34, 30, 31, 2, '#b07a50'); rr(c, 280, b - 40, 34, 8, 4, '#fbf7ee'); linie(c, [[297, b - 40], [297, b - 47], [302, b - 47]], 2, '#a9a49b'); rr(c, 284, b - 47, 4, 7, 1, '#d08a4e');
  // Klo
  schatten(c, 342, b - 1, 14); rr(c, 347, b - 44, 9, 28, 3, '#fbf7ee'); c.beginPath(); c.moveTo(328, b - 22); c.lineTo(354, b - 22); c.quadraticCurveTo(352, b - 10, 346, b - 3); c.lineTo(335, b - 3); c.quadraticCurveTo(329, b - 12, 328, b - 22); c.fillStyle = '#f3ecdf'; c.fill(); rr(c, 326, b - 25, 28, 4, 2, '#e2d6c2');
  rr(c, 317, b - 40, 6, 6, 3, '#fff'); 
  // Dusche
  c.fillStyle = 'rgba(200,226,224,.35)'; c.fillRect(372, b - 118, 50, 114); rr(c, 370, b - 7, 53, 6, 2, '#fbf7ee'); linie(c, [[418, b - 30], [418, b - 112], [404, b - 112]], 2, '#a9a49b'); rr(c, 396, b - 113, 14, 4, 2, '#8d8a84'); c.restore();
}
function duschglas(c) {
  c.save(); c.translate(42, 0);
  const b = 226, an = tut('dusche'); if (an) { c.strokeStyle = 'rgba(210,238,245,.8)'; c.lineWidth = 1; for (let i = 0; i < 12; i++) { const x = 390 + i * 2.2, y = b - 106 + ((S.t * 60 + i * 23) % 90); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 9); c.stroke(); } }
  c.fillStyle = an ? 'rgba(235,245,243,.5)' : 'rgba(225,240,238,.16)'; c.fillRect(372, b - 118, 50, 112); linie(c, [[372, b - 118], [372, b - 4]], 2, '#b9b4aa'); linie(c, [[380, b - 104], [390, b - 70]], 1.4, 'rgba(255,255,255,.5)');
  if (an) for (let i = 0; i < 5; i++) kreis(c, 382 + i * 9, b - 122 - (S.t * 5 + i * 7) % 22, 6, 'rgba(255,255,255,.16)');
  c.restore();
}
function moebelWohn(c, T) {
  const b = 406; raumWand(c, 'wohn', '#dba887', '#cf9673'); fenster(c, 'wohn', T); dielen(c, 16, 292, b);
  heizkoerper(c, 'wohn', 190, b - 33, 24, 25); rr(c, 189, b - 80, 27, 3, 1, '#7e5236');
  if (S.hat.musik) { const l = S.musik.v > 0, w = l ? Math.sin(S.t * 20) * .5 : 0; rr(c, 190, b - 94, 25, 14, 2.5, '#33383c'); kreis(c, 196, b - 87, 4 + w, '#5c6469'); kreis(c, 209, b - 87, 4 + w, '#5c6469'); kreis(c, 202.5, b - 87, 1.2, l ? '#7fc07a' : '#888'); }
  else { [['#b8573a', 11], ['#7f9a78', 13], ['#54788a', 10], ['#d9a441', 12]].forEach(([f, h], i) => rr(c, 192 + i * 5, b - 80 - h, 4, h, .6, f)); }
  c.fillStyle = '#7f9a78'; rr(c, 60, b - 4, 110, 4, 2, '#8da384');
  // Pflanze
  c.save(); c.translate(72, b); [[-14, -52], [-7, -62], [3, -66], [11, -56], [16, -46], [-17, -38]].forEach(([x, y], i) => { linie(c, [[0, -18], [x * .5, y * .7]], 1.4, '#5c7a52'); c.beginPath(); c.ellipse(x * .8, y, 5, 10, x / 22, 0, 7); c.fillStyle = i % 2 ? '#6d9062' : '#557a4e'; c.fill(); }); c.beginPath(); c.moveTo(-10, -19); c.lineTo(10, -19); c.lineTo(7, -3); c.lineTo(-7, -3); c.closePath(); c.fillStyle = '#b8573a'; c.fill(); rr(c, -11, -22, 22, 5, 2, '#c96a48'); c.restore();
  // TV-Bank
  rr(c, 19, b - 24, 36, 21, 2, '#8a5a3a'); rr(c, 21, b - 21, 15, 15, 1.5, '#a8744d'); rr(c, 38, b - 21, 15, 15, 1.5, '#a8744d'); rr(c, 42, b - 63, 5, 36, 1.5, '#2b2e31'); c.fillStyle = '#2b2e31'; c.fillRect(38, b - 27, 11, 3);
  if (S.tv.an) { c.fillStyle = ['#a6d3e6', '#e6c5a6', '#b7a6e6'][Math.floor(S.t / 2) % 3]; c.fillRect(46.4, b - 61, 1.8, 32); }
  // Sofa
  schatten(c, 122, b - 1, 40); rr(c, 90, b - 48, 62, 32, 8, '#c79a4b'); rr(c, 86, b - 26, 70, 16, 5, '#d8ad5c'); rr(c, 82, b - 36, 11, 29, 5, '#bd8f42'); rr(c, 149, b - 36, 11, 29, 5, '#bd8f42'); rr(c, 96, b - 42, 15, 15, 4, '#7f9a78'); c.fillStyle = '#6f472e'; c.fillRect(88, b - 7, 4, 5); c.fillRect(150, b - 7, 4, 5);
  // Haustür, Gitarre an der Wand
  rr(c, 158, b - 88, 27, 85, 2, '#7e5236'); rr(c, 160.500, b - 85.500, 22, 82, 1.5, '#7f9a78'); rr(c, 164, b - 80, 15, 24, 2, '#cfe0df'); rr(c, 164, b - 48, 15, 34, 1.5, '#728c6c'); kreis(c, 164, b - 43, 1.6, '#f0dcb0');
  if (S.hat.klingel) { rr(c, 188, b - 62, 5, 9, 1.5, '#33383c'); kreis(c, 190.5, b - 56, 1.4, '#8fd0ec'); }
  if (!tut('gitarre')) gitarre(c, 38, b - 96, -.1);
  if (S.hat.laut) { rr(c, 22, b - 33, 9, 10, 3, '#4b5156'); kreis(c, 26.500, b - 28, 2.6, '#8fb9cc'); }
  if (S.hat.keller) { rr(c, 236, b - 4, 28, 4, 1, '#6f472e'); c.fillStyle = '#d9b98a'; c.fillRect(247, b - 3, 6, 1.4); }
  treppe(c, b);
}
function treppe(c, b) {
  c.save(); c.translate(34, 0); const n = 9; for (let i = 0; i < n; i++) { const x = 188 + i * 5, y = b - 4 - i * 19.4; c.fillStyle = '#7e5236'; c.fillRect(x, y - 3, 13, 3); c.fillStyle = 'rgba(90,55,35,.28)'; c.fillRect(x + 1, y, 11, i ? 16 : 3); }
  linie(c, [[186, b - 34], [229, b - 170]], 2, '#6f472e'); c.restore();
}
function gitarre(c, x, y, rot) { c.save(); c.translate(x, y); c.rotate(rot); kreis(c, 0, 0, 8, '#a8622f'); kreis(c, 0, -10, 6, '#a8622f'); kreis(c, 0, -5, 2.6, '#4a2a18'); c.fillStyle = '#5b3825'; c.fillRect(-1.5, -40, 3, 34); c.fillRect(-3, -45, 6, 7); c.restore(); }
function moebelKueche(c, T) {
  const b = 406; raumWand(c, 'kueche', '#efdfc1', '#e4d0ab'); c.save(); c.translate(42, 0); c.fillStyle = '#c9d2bb'; c.fillRect(312, b - 66, 112, 24); c.translate(-42, 0); fenster(c, 'kueche', T); c.translate(42, 0); heizkoerper(c, 'kueche', 278, b - 33, 28, 25); c.fillStyle = '#c08a62'; c.fillRect(258, b - 4, 166, 6); c.fillStyle = 'rgba(90,50,30,.25)'; for (let x = 270; x < 424; x += 18) c.fillRect(x, b - 4, 1, 6);
  // Bistrotisch
  schatten(c, 294, b - 1, 14); rr(c, 286, b - 32, 26, 3, 1.5, '#8a5a3a'); c.fillStyle = '#6f472e'; c.fillRect(298, b - 30, 2.5, 26); rr(c, 292, b - 5, 14, 2.5, 1, '#6f472e'); rr(c, 273, b - 20, 16, 3, 1.5, '#b8573a'); c.fillStyle = '#6f472e'; c.fillRect(275, b - 17, 2, 14); c.fillRect(285, b - 17, 2, 14);
  if (S.p2) { rr(c, 312, b - 20, 14, 3, 1.5, '#b8573a'); c.fillStyle = '#6f472e'; c.fillRect(314, b - 17, 2, 14); c.fillRect(322, b - 17, 2, 14); }
  const id = tut('kochen') || tut('fruehstueck') ? 'kochen' : tut('kaffeekochen') ? 'kaffeekochen' : ''; if (tut('essen')) { rr(c, 293, b - 35, 14, 3, 1.5, '#fff8ea'); c.fillStyle = '#d08a4e'; c.beginPath(); c.ellipse(300, b - 35, 5, 3, 0, Math.PI, 0); c.fill(); } if (tut('kaffeetrinken')) tasse(c, 296, b - 39, true);
  // Zeile
  rr(c, 318, b - 38, 74, 35, 2, '#7f9a78'); for (let x = 320; x < 390; x += 24) { rr(c, x, b - 35, 21.5, 29, 1.5, '#91aa89'); kreis(c, x + 18, b - 24, 1.2, '#efe0bb'); } rr(c, 316, b - 42, 78, 5, 1.5, '#a5714a');
  // Herd
  rr(c, 334, b - 44, 24, 2.5, 1, '#2e3236'); if (id === 'kochen' || id === 'fruehstueck') { rr(c, 339, b - 53, 14, 9, 2, '#8c4a34'); c.fillStyle = '#5b5e61'; c.fillRect(353, b - 51, 7, 2); for (let i = 0; i < 3; i++) kreis(c, 343 + i * 3, b - 58 - (S.t * 8 + i * 6) % 18, 3, 'rgba(255,255,255,.35)'); }
  // Kaffeemaschine
  const K = S.kaffee; rr(c, 366, b - 66, 20, 24, 3, S.hat.kaffee ? '#34393d' : '#8d6f58'); rr(c, 368, b - 56, 12, 12, 1, '#1f2224'); kreis(c, 383, b - 61, 1.6, K.st === 'laeuft' ? '#e4a13a' : K.st === 'fertig' ? '#7fc07a' : '#777'); if (K.st !== 'leer' || id === 'kaffeekochen') tasse(c, 374, b - 49, S.t - K.t < 90, .8);
  // Kühlschrank
  rr(c, 396, b - 96, 27, 93, 4, '#c96a48'); c.fillStyle = 'rgba(80,30,15,.4)'; c.fillRect(396, b - 62, 27, 1.2); rr(c, 399, b - 84, 2, 14, 1, '#f3e3c9'); rr(c, 399, b - 56, 2, 18, 1, '#f3e3c9'); rr(c, 409, b - 88, 8, 9, .5, '#f6e9a9');
  if (S.hat.sm) { rr(c, 343, b - 36, 23, 31, 2, '#c9cdca'); rr(c, 346, b - 33, 17, 3, 1, '#7f8583'); kreis(c, 363, b - 25, 1.3, { offen: '#8a8f8d', laeuft: '#e4a13a', fertig: '#7fc07a' }[S.H.sm.st]); }
  // Geschirrstapel
  const gs = Math.ceil(S.H.geschirr / 14); for (let i = 0; i < gs; i++) rr(c, 319 + i % 2, b - 45 - i * 2.6, 13, 2, 1, i % 3 ? '#fffaf0' : '#8fb9cc'); if (S.H.geschirr > 45) tasse(c, 326, b - 52 - gs * 2.6, false, .8);
  // Regal
  rr(c, 362, b - 104, 28, 3, 1, '#8a5a3a'); rr(c, 365, b - 113, 5, 9, 1, '#b8573a'); rr(c, 372, b - 111, 5, 7, 1, '#fff5e0'); rr(c, 379, b - 114, 6, 10, 1, '#54788a'); c.restore();
}
function tasse(c, x, y, heiss, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); rr(c, -4, 0, 8, 7, 2, '#fffaf0'); c.beginPath(); c.arc(4.5, 3, 2.3, 0, 7); c.lineWidth = 1.2; c.strokeStyle = '#fffaf0'; c.stroke(); c.fillStyle = '#5b3a26'; c.fillRect(-3, .4, 6, 1.4); if (heiss) for (let i = 0; i < 2; i++) kreis(c, -1 + i * 3, -3 - (S.t * 5 + i * 4) % 9, 1.3, 'rgba(255,255,255,.55)'); c.restore(); }

function moebelKeller(c) {
  const b = 514, y = 414; c.fillStyle = '#a89c90'; c.fillRect(16, y, 450, 100); c.strokeStyle = 'rgba(80,66,56,.28)'; c.lineWidth = .8; for (let i = 0; i < 7; i++) { const yy = y + 10 + i * 13; c.beginPath(); c.moveTo(16, yy); c.lineTo(466, yy); c.stroke(); for (let x = 16 + (i % 2) * 14; x < 466; x += 28) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + 13); c.stroke(); } }
  c.fillStyle = '#85796e'; c.fillRect(16, b - 4, 450, 6);
  // Heizkessel, Regal links
  rr(c, 26, b - 74, 30, 70, 5, '#c96a48'); rr(c, 31, b - 66, 20, 10, 2, '#f1e4cf'); linie(c, [[36, b - 74], [36, y + 2]], 4, '#8b8f90'); linie(c, [[46, b - 74], [46, y + 8], [120, y + 8]], 3, '#b5763f');
  rr(c, 74, b - 72, 74, 3, 1, '#7e5236'); rr(c, 74, b - 40, 74, 3, 1, '#7e5236'); c.fillStyle = '#7e5236'; c.fillRect(74, b - 72, 3, 68); c.fillRect(145, b - 72, 3, 68); rr(c, 80, b - 56, 22, 16, 1, '#c79a6a'); rr(c, 106, b - 52, 18, 12, 1, '#b88a5a'); rr(c, 128, b - 58, 7, 18, 2, '#7f9a78'); rr(c, 137, b - 55, 6, 15, 2, '#54788a'); rr(c, 82, b - 84, 8, 12, 2, '#b8573a'); rr(c, 94, b - 82, 8, 10, 2, '#d9a441'); rr(c, 84, b - 22, 30, 18, 2, '#54788a'); rr(c, 118, b - 18, 24, 14, 2, '#b88a5a');
  c.save(); c.translate(34, 0); // Falttisch
  rr(c, 226, b - 34, 52, 4, 1.5, '#a5714a'); c.fillStyle = '#7e5236'; c.fillRect(230, b - 30, 3, 26); c.fillRect(271, b - 30, 3, 26); if (tut('falten')) for (let i = 0; i < 4; i++) rr(c, 256, b - 38 - i * 4, 17, 3.6, 1.5, ['#b8573a', '#e9dcc4', '#54788a', '#d9a441'][i]);
  c.translate(8, 0); // Maschinen
  [['wm', 304], ['tr', 340]].forEach(([g, x]) => { const G = S.H[g], an = G.st === 'laeuft', z = an && g === 'wm' && S.t - G.t > 75 ? Math.sin(S.t * 40) * 1.2 : 0; rr(c, x + z, b - 44, 32, 40, 3, S.hat[g] ? '#f1ece2' : '#d9d0c1'); rr(c, x + 3 + z, b - 41, 26, 6, 1.5, '#b7b2a8'); kreis(c, x + 25 + z, b - 38, 1.6, an ? '#e4a13a' : G.st === 'fertig' ? '#7fc07a' : G.st === 'voll' ? '#8fb9cc' : '#777'); kreis(c, x + 16 + z, b - 20, 11, '#8b8f90'); kreis(c, x + 16 + z, b - 20, 8.5, g === 'wm' && an ? '#8fb9cc' : '#3d4448'); if (G.st !== 'leer') for (let i = 0; i < 3; i++) { const a = (an ? S.t * 7 : 1) + i * 2.1; kreis(c, x + 16 + z + Math.cos(a) * 4, b - 19 + Math.sin(a) * 4, 3, ['#b8573a', '#e9dcc4', '#d9a441'][i]); } });
  linie(c, [[384, y + 26], [420, y + 26]], 1, '#e9dcc4'); rr(c, 388, y + 26, 9, 14, 1, '#b8573a'); rr(c, 401, y + 26, 7, 10, 1, '#e9dcc4'); rr(c, 411, y + 26, 5, 12, 2, '#54788a'); rr(c, 386, b - 26, 30, 22, 3, '#7f9a78');
  c.translate(-8, 0); // Kellertreppe
  for (let i = 0; i < 7; i++) { const x = 188 + i * 6, yy = b - 4 - i * 14.5; c.fillStyle = '#7e5236'; c.fillRect(x, yy - 3, 13, 3); } linie(c, [[186, b - 30], [228, y + 4]], 2, '#6f472e'); c.restore();
}
function staub(c) { // Flusen
  const n = Math.floor(Math.max(0, S.H.staub - 12) / 4); c.fillStyle = 'rgba(95,85,78,.55)'; for (let i = 0; i < n; i++) { const f = i % 2, x = 24 + (i * 83.7) % 434; if ((x > 286 && x < 306) || (!f && x > 200 && x < 220)) continue; c.beginPath(); c.ellipse(x, BODEN[f] - 5.5, 3 + i % 3, 1.8 + i % 2 * .6, 0, 0, 7); c.fill(); }
}
function roboter(c) {
  if (!S.hat.robo) return; const R = S.H.robo, faehrt = R.st === 'laeuft', o = faehrt ? roboOrt() : null;
  [1, 0].forEach(f => { let x = f ? 64 : 146, dir = 1; if (f === 0) x = 52; if (o && o.f === f) { x = o.x; dir = o.dir; } if (R.st === 'klemmt' && f) x = R.x || 120; const y = BODEN[f] - 4; rr(c, x - 9, y - 6, 18, 6, 3, '#33383c'); rr(c, x - 4, y - 8, 8, 3, 1.5, '#5c6469'); kreis(c, x + dir * 6, y - 3.500, 1.2, R.st === 'klemmt' && f ? '#e4572e' : '#7fc07a'); if (R.st === 'klemmt' && f) linie(c, [[x + 8, y - 2], [x + 14, y - 5], [x + 17, y - 1]], 3, '#d9a441'); });
}
function tonnen(c) {
  let i = 0; Object.keys(TONNEN).forEach(a => { const o = S.H.tonne[a]; if (!o.draus) return; const x = 478 + (i % 2) * 17, y = 410 - Math.floor(i / 2) * 4; i++; rr(c, x, y - 22, 14, 21, 2, '#4a4f53'); rr(c, x - 1, y - 25, 16, 4, 1.5, TONNEN[a][1]); kreis(c, x + 3, y - 1, 2, '#222'); kreis(c, x + 11, y - 1, 2, '#222'); });
}

/* ---------- Haustiere ---------- */
function tierBild(c, k, t) {
  const o = ortVon(t), geht = S.t - (t.lauf || -9) < .3, ph = geht ? Math.sin(S.t * 9) * 3 : 0; c.save(); c.translate(o.x, o.y - 4 - (t.h || 0)); c.scale(t.dir, 1);
  if (k === 'katze') {
    const f = '#4b4643', w = '#efe3d0', schw = Math.sin(S.t * 1.3) * 3;
    if (geht || t.robo || t.will) { [-6, -3, 5, 8].forEach((x, i) => linie(c, [[x, -7], [x + (i % 2 ? ph : -ph), 0]], 2.4, f)); rr(c, -9, -13, 19, 8, 4, f); linie(c, [[-8, -11], [-13, -16], [-13 + schw, -23]], 2.4, f); kreis(c, 11, -15, 5, f); c.beginPath(); c.moveTo(7, -18); c.lineTo(8, -23); c.lineTo(11, -19); c.lineTo(14, -23); c.lineTo(15, -18); c.fillStyle = f; c.fill(); kreis(c, 13.5, -13.5, 2, w); kreis(c, 12.6, -16, .9, '#e6c04a'); }
    else { c.beginPath(); c.ellipse(0, -5, 12, 5.5, 0, 0, 7); c.fillStyle = f; c.fill(); c.beginPath(); c.arc(-3, -3, 10, .2, 2.4); c.lineWidth = 2.6; c.strokeStyle = '#5b5552'; c.stroke(); kreis(c, 9, -7, 4.8, f); c.beginPath(); c.moveTo(5, -9); c.lineTo(6, -14.500); c.lineTo(9, -11); c.lineTo(12, -14.500); c.lineTo(13, -9); c.fillStyle = f; c.fill(); kreis(c, 11.5, -5.5, 1.8, w); linie(c, [[9, -7.500], [11, -7.500]], .9, '#e6c04a'); }
  } else {
    const f = '#c08a4e', g = '#8a5a32', schw = Math.sin(S.t * (geht || t.spiel > S.t ? 16 : 3)) * 3;
    if (geht || t.spiel > S.t) { [-9, -6, 6, 9].forEach((x, i) => linie(c, [[x, -10], [x + (i % 2 ? ph : -ph), 0]], 3.4, i % 2 ? g : f)); rr(c, -13, -20, 26, 12, 6, f); linie(c, [[-12, -17], [-18, -24 + schw]], 3, f); kreis(c, 15, -23, 6.5, f); rr(c, 17, -23, 8, 5, 2.5, f); kreis(c, 24.5, -21.500, 1.4, '#2b211c'); rr(c, 10, -27, 5, 10, 2.5, g); kreis(c, 17, -24.500, 1, '#2b211c'); rr(c, 9, -18, 4, 4, 1, '#b8573a'); }
    else { c.beginPath(); c.ellipse(0, -6, 17, 6.5, 0, 0, 7); c.fillStyle = f; c.fill(); linie(c, [[-15, -4], [-20, -2 + schw * .4]], 3, f); kreis(c, 15, -8, 6, f); rr(c, 17, -8, 8, 4.500, 2.2, f); kreis(c, 24.5, -7, 1.3, '#2b211c'); rr(c, 10, -11, 5, 10, 2.5, g); linie(c, [[17, -9.500], [19, -9.500]], 1, '#2b211c'); }
  }
  c.restore();
}
function napf(c, x, y, v, farbe) { if (v > 8) { c.beginPath(); c.ellipse(x, y - 5, 5, 1 + v / 45, 0, 0, 7); c.fillStyle = '#7a5236'; c.fill(); } c.beginPath(); c.moveTo(x - 7, y - 5); c.lineTo(x + 7, y - 5); c.lineTo(x + 5.5, y); c.lineTo(x - 5.5, y); c.closePath(); c.fillStyle = farbe; c.fill(); }
function tierSachen(c) {
  const T = S.tiere, b = 406;
  if (T.hund) { c.beginPath(); c.ellipse(205, b - 5, 20, 4, 0, 0, 7); c.fillStyle = '#54788a'; c.fill(); napf(c, 282, b - 4, T.hund.napf, '#b8573a'); }
  if (T.katze) napf(c, 266, b - 4, T.katze.napf, '#8fb9cc');
  if (S.hat.automat && (T.katze || T.hund)) { rr(c, 268, b - 32, 13, 22, 3, '#f1ece2'); rr(c, 270, b - 29, 9, 9, 1.5, '#7a5236'); kreis(c, 274.5, b - 15, 1.3, '#7fc07a'); }
  if (S.hat.klappe) { rr(c, 166, b - 21, 11, 13, 2, '#33383c'); rr(c, 167.5, b - 19.500, 8, 10, 1.5, '#8d9aa0'); kreis(c, 171.5, b - 22.500, 1.1, S.klappe ? '#7fc07a' : '#e4572e'); }
  if (T.papagei) { const x = 66, y = b - 150, ru = S.t < (T.papagei.ruft || 0), w = Math.sin(S.t * (ru ? 12 : 1.6)) * 1.2; linie(c, [[x, b - 170], [x, y]], 1, '#4c3f38'); c.beginPath(); c.moveTo(x - 13, y + 36); c.lineTo(x - 13, y + 13); c.arc(x, y + 13, 13, Math.PI, 0); c.lineTo(x + 13, y + 36); c.closePath(); c.fillStyle = 'rgba(255,248,230,.28)'; c.fill();
    linie(c, [[x - 11, y + 28], [x + 11, y + 28]], 1.4, '#7e5236'); rr(c, x - 4 + w, y + 13, 8, 14, 4, '#4f9a5b'); rr(c, x - 5 + w, y + 22, 4, 10, 2, '#d9483a'); kreis(c, x + 1 + w, y + 13, 4.6, '#4f9a5b'); c.beginPath(); c.moveTo(x + 5 + w, y + 11); c.lineTo(x + 9 + w, y + 14); c.lineTo(x + 5 + w, y + 16); c.fillStyle = '#e6b85c'; c.fill(); kreis(c, x + 2.5 + w, y + 12, 1, '#2b211c');
    c.strokeStyle = '#a9a49b'; c.lineWidth = .9; for (let i = -13; i <= 13; i += 5.2) { c.beginPath(); c.moveTo(x + i, y + 36); c.lineTo(x + i, y + 13 - Math.sqrt(Math.max(0, 169 - i * i))); c.stroke(); } rr(c, x - 15, y + 35, 30, 4, 1.5, '#8a5a3a'); }
  if (T.fische) { const x = 187, y = b - 134; rr(c, x - 1, y + 22, 32, 3, 1, '#7e5236'); rr(c, x, y, 30, 22, 2, '#6fb3c8'); rr(c, x + 1, y + 17, 28, 4, 1, '#d8b98a'); linie(c, [[x + 6, y + 18], [x + 5, y + 10]], 1.5, '#5c8a52'); linie(c, [[x + 24, y + 18], [x + 25, y + 7]], 1.5, '#5c8a52'); ['#e8843a', '#e6c04a', '#d9483a'].forEach((f, i) => { const q = (S.t * (2 + i * .7) + i * 13) % 40, vor = q < 20, fx = x + 5 + (vor ? q : 40 - q), fy = y + 6 + i * 4; c.beginPath(); c.ellipse(fx, fy, 2.6, 1.6, 0, 0, 7); c.fillStyle = f; c.fill(); c.beginPath(); c.moveTo(fx - (vor ? 2 : -2), fy); c.lineTo(fx - (vor ? 5 : -5), fy - 2); c.lineTo(fx - (vor ? 5 : -5), fy + 2); c.fill(); }); rr(c, x - 1, y - 3, 32, 4, 1, '#33383c'); }
  if (T.hamster) { const dg = S.hat.dach, x = dg ? 379 : 160, y = (dg ? 46 : 226) - 4, an = T.hamster.rad; rr(c, x, y - 21, 24, 21, 2, 'rgba(255,248,230,.45)'); c.beginPath(); c.arc(x + 14, y - 11, 7.5, 0, 7); c.lineWidth = 1.4; c.strokeStyle = '#b8573a'; c.stroke(); for (let i = 0; i < 3; i++) { const a = (an ? S.t * 9 : 0) + i * 2.09; linie(c, [[x + 14, y - 11], [x + 14 + Math.cos(a) * 7, y - 11 + Math.sin(a) * 7]], .8, '#b8573a'); } const hx = an ? x + 14 : x + 6, hy = an ? y - 7 : y - 5; c.beginPath(); c.ellipse(hx, hy, 4, 2.8, 0, 0, 7); c.fillStyle = '#d9a86a'; c.fill(); kreis(c, hx + 3, hy - 1, 2, '#d9a86a'); kreis(c, hx + 3.8, hy - 1.4, .6, '#2b211c'); rr(c, x + 1, y - 3, 22, 3, 1, '#e6cf9f'); c.strokeStyle = '#a9a49b'; c.lineWidth = .8; c.strokeRect(x, y - 21, 24, 21); }
}
function tierBlasen(c) { const K = S.tiere.katze, z = (x, y, e) => { rr(c, x - 9, y - 9, 19, 18, 8, 'rgba(255,250,238,.95)'); c.font = '11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3a2a25'; c.fillText(e, x + .5, y + .8); }; if (K && K.will && !K.raus && !K.ziel) { const o = ortVon(K); z(o.x + 12, o.y - 42, '🚪'); } if (S.tiere.papagei && S.t < (S.tiere.papagei.ruft || 0)) z(92, 262, '💡'); }

/* ---------- Dachgeschoss ---------- */
function giebel(c) { c.beginPath(); c.moveTo(16, 52); c.lineTo(16, 34); c.lineTo(76, -124); c.lineTo(406, -124); c.lineTo(466, 34); c.lineTo(466, 52); c.closePath(); }
function dachHaut(c, T) {
  rr(c, 340, -168, 20, 40, 2, '#7c4a38'); rr(c, 337, -171, 26, 6, 2, '#5d463a');
  c.beginPath(); c.moveTo(-4, 52); c.lineTo(66, -134); c.lineTo(84, -142); c.lineTo(398, -142); c.lineTo(416, -134); c.lineTo(486, 52); c.closePath(); c.fillStyle = mix('#54302a', '#8d4a36', T); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1.3; for (let i = 1; i < 11; i++) { const y = 52 - i * 17, q = i * 6.4; c.beginPath(); c.moveTo(-4 + q, y); c.lineTo(8 + q, y); c.moveTo(474 - q, y); c.lineTo(486 - q, y); c.stroke(); }
}
function dachfenster(c, a, y, w, h, T) {
  rr(c, a - 4, y - 4, w + 8, h + 8, 3, '#f4ead8'); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, T < .5 ? mix('#18203c', '#6d7393', T * 2) : mix('#6d7393', '#9fd0de', T * 2 - 1)); g.addColorStop(1, T < .5 ? mix('#30345a', '#eeab7c', T * 2) : mix('#eeab7c', '#f7edd6', T * 2 - 1)); c.fillStyle = g; c.fillRect(a, y, w, h);
  c.fillStyle = '#f4ead8'; c.fillRect(a + w / 2 - 1.2, y, 2.4, h); c.fillRect(a, y + h / 2 - 1, w, 2);
}
function moebelDach(c, T) {
  const b = 46; c.save(); giebel(c); c.fillStyle = '#4a3c36'; c.fill(); c.clip();
  raumWand(c, 'arbeit', '#a9bbb9', '#93a8a5'); raumWand(c, 'hobby', '#e6c598', '#d8b07c'); dielen(c, 16, 206, b); dielen(c, 300, 466, b);
  const g = c.createLinearGradient(0, b - 170, 0, b); g.addColorStop(0, '#e3cda6'); g.addColorStop(1, '#d6ba8c'); c.fillStyle = g; c.fillRect(214, b - 170, 78, 170); dielen(c, 214, 292, b);
  // Treppenloch mit Geländer
  c.fillStyle = '#5d463a'; c.fillRect(234, b - 4, 26, 6); linie(c, [[233, b - 3], [233, b - 32], [258, b - 32]], 2.2, '#6f472e'); for (let x = 239; x < 258; x += 6) linie(c, [[x, b - 31], [x, b - 3]], 1, '#8a5a3a');
  rr(c, 263, b - 116, 20, 26, 2, '#8a5f3e'); rr(c, 265, b - 114, 16, 22, 1, '#54788a'); kreis(c, 273, b - 105, 4, '#d9a441');
  // Arbeitszimmer
  dachfenster(c, 88, b - 138, 34, 46, T); c.save(); c.translate(-50, 0); schreibtisch(c, b); c.restore();
  rr(c, 164, b - 92, 32, 89, 2, '#7e5236'); [0, 1, 2, 3].forEach(i => { rr(c, 167, b - 88 + i * 21, 26, 18, 1, '#5d3d29'); ['#b8573a', '#d9a441', '#7f9a78', '#54788a', '#e9dcc4'].forEach((f, k) => rr(c, 168 + k * 4.800, b - 71 + i * 21 - 11 - (k * 3 + i * 2) % 5, 3.8, 12 + (k * 3 + i * 2) % 5, .6, f)); });
  rr(c, 128, b - 118, 26, 20, 1.5, '#8a5f3e'); rr(c, 130, b - 116, 22, 16, 1, '#f0e2c6'); linie(c, [[133, b - 104], [138, b - 109], [143, b - 106], [149, b - 113]], 1.4, '#b8573a');
  c.save(); c.translate(62, b); [[-6, -30], [0, -38], [6, -29]].forEach(([x, y]) => { linie(c, [[0, -13], [x, y]], 1.3, '#5c7a52'); c.beginPath(); c.ellipse(x, y, 3.6, 8, x / 14, 0, 7); c.fillStyle = '#6d9062'; c.fill(); }); rr(c, -7, -15, 14, 12, 2, '#d08a4e'); c.restore();
  // Hobbyraum: Eisenbahn, Staffelei
  dachfenster(c, 322, b - 138, 34, 46, T);
  schatten(c, 346, b - 1, 32); rr(c, 316, b - 32, 60, 5, 1.5, '#8a5a3a'); c.fillStyle = '#6f472e'; c.fillRect(320, b - 27, 3, 24); c.fillRect(369, b - 27, 3, 24); c.fillStyle = '#7f9a78'; c.fillRect(318, b - 34, 56, 2.4); c.beginPath(); c.moveTo(322, b - 34); c.lineTo(331, b - 45); c.lineTo(341, b - 34); c.fill();
  const faehrt = tut('basteln'), q = faehrt ? (S.t * 5) % 72 : 20, zx = 320 + (q < 36 ? q : 72 - q); linie(c, [[319, b - 35], [373, b - 35]], .8, '#4a4f53'); [0, 1, 2].forEach(i => { rr(c, zx + i * 6, b - 40, 5, 4, .8, ['#b8573a', '#54788a', '#d9a441'][i]); }); if (faehrt) for (let i = 0; i < 3; i++) kreis(c, zx + 2, b - 44 - (S.t * 6 + i * 4) % 12, 1.6, 'rgba(255,255,255,.4)');
  linie(c, [[414, b - 3], [421, b - 62]], 2, '#7e5236'); linie(c, [[431, b - 3], [422, b - 62]], 2, '#7e5236'); rr(c, 413, b - 56, 18, 26, 1, '#fff8ea'); c.fillStyle = '#54788a'; c.fillRect(415, b - 54, 14, 9); c.fillStyle = '#7f9a78'; c.beginPath(); c.ellipse(422, b - 38, 7, 6, 0, Math.PI, 0); c.fill(); kreis(c, 426, b - 50, 2, '#d9a441'); rr(c, 411, b - 30, 22, 2.5, 1, '#7e5236');
  rr(c, 440, b - 13, 9, 10, 1.5, '#d9a441'); 
  c.restore(); c.fillStyle = '#4a3c36'; c.fillRect(8, 48, 466, 8);
}

/* ---------- Figur ---------- */
function figur(c, x, y, o) { // y = Boden
  const f = S.f, d = o.dir, sitzt = o.pose === 'sitzt', ph = o.geht ? Math.sin(o.geht * 5.2) : 0, sh = o.outfit === 'tuch' ? f.haut : o.outfit === 'schlaf' ? '#8ea6b4' : f.shirt, ho = o.outfit === 'tuch' ? '#f1e7d6' : o.outfit === 'schlaf' ? '#74899a' : f.hose, bein = o.outfit === 'tuch' ? f.haut : ho;
  c.save(); c.translate(x, y); if (!o.liegt) schatten(c, 0, -1, 11); c.scale(d, 1);
  const hip = sitzt ? (o.hoehe || 24) : 25 + Math.abs(ph) * 1.2;
  if (sitzt) { linie(c, [[-1, -hip], [11, -hip + 1], [12, -4]], 6, bein); linie(c, [[1, -hip], [14, -hip + 1], [15, -4]], 6, bein); rr(c, 9, -5, 9, 4.5, 2, '#4a3a33'); }
  else { linie(c, [[-1, -hip], [-ph * 7 - 1, -5]], 6.5, bein); linie(c, [[1.5, -hip], [ph * 7 + 1.5, -5]], 6.5, bein); rr(c, -ph * 7 - 4, -5, 9, 4.5, 2, '#4a3a33'); rr(c, ph * 7 - 1.5, -5, 9, 4.5, 2, '#4a3a33'); }
  const s = -hip - 22; // Schulter
  const arm = (a, b2, col) => { linie(c, [[0, s + 4], a], 4.6, col); linie(c, [a, b2], 4, f.haut); };
  const wed = o.wedel ? Math.sin(S.t * 25) * 5 : 0;
  if (o.wedel) arm([-7, s - 3], [-9 + wed, s - 16], sh); else if (o.act === 'arbeiten') arm([7, s + 12], [14, s + 11 + Math.sin(S.t * 9)], sh); else arm([-3 - ph * 5, s + 12], [-2 - ph * 9, s + 20], sh);
  rr(c, -7.5, s, 15, 25, 6, sh); if (o.outfit === 'tuch') rr(c, -8, s + 9, 16, 22, 3, '#f1e7d6');
  // Kopf
  const ky = s - 11, L = f.haar === 'glatze' ? 0 : f.haarL, H = f.haarfarbe; 
  if (f.haar === 'lang') { rr(c, -11, ky - 8, 14, 14 + 6 + L * 22, 6, H); }
  if (f.haar === 'dutt') { kreis(c, -6, ky - 11, 4 + L * 4, H); }
  c.fillStyle = f.haut; c.fillRect(-2.5, s - 4, 6, 7); kreis(c, 0, ky, 10, f.haut);
  if (f.bart && f.bartL > .12) { c.save(); c.globalAlpha = Math.min(1, f.bartL * 1.6); const br = 10 + f.bartL * 1.6; c.beginPath(); c.arc(0, ky, br, .36, Math.PI * .8); c.quadraticCurveTo(-5, ky + 6.5, 1, ky + 6.8); c.quadraticCurveTo(5.5, ky + 7.4, br * .935, ky + br * .352); c.fillStyle = H; c.fill(); if (f.bartL > .3) linie(c, [[2.6, ky + 3.3], [8.4, ky + 3.1]], 1.3, H); c.restore(); }
  if (f.haar !== 'glatze') {
    const g = 1 + L * 4.5; c.fillStyle = H;
    if (f.haar === 'locken') { for (let i = 0; i < 8; i++) { const a = Math.PI * (.92 + i * .125); kreis(c, Math.cos(a) * 9.5 - .5, ky + Math.sin(a) * 9.5, 3.6 + L * 2.6, H); } kreis(c, -9, ky + 2, 3 + L * 2.4, H); }
    else { c.beginPath(); c.arc(-.5, ky, 10 + g * .55, Math.PI * .86, Math.PI * 1.93); c.quadraticCurveTo(5, ky - 6 + L * 3, -2, ky - 4 + L * 2); c.quadraticCurveTo(-7, ky - 2, -7.5, ky + 4); c.fill(); if (f.haar === 'kurz' && L > .35) rr(c, -11, ky - 2, 5, 6 + L * 9, 2.5, H); if (L > .5) rr(c, 1, ky - 9, 8, 3 + L * 4, 2.5, H); }
  }
  // Gesicht
  const m = f.b.laune, zu = o.augenZu || (S.t * 1.7 % 4 < .12);
  if (f.b.energie < 30) { c.fillStyle = 'rgba(90,60,110,.4)'; c.fillRect(1.6, ky + 1.6, 3.2, 1.4); c.fillRect(6.2, ky + 1.6, 2.8, 1.4); }
  if (zu) { linie(c, [[2, ky], [4.4, ky + .4]], 1.1, '#3a2a25'); linie(c, [[6.4, ky + .4], [8.4, ky]], 1.1, '#3a2a25'); } else { kreis(c, 3.2, ky, 1.35, '#33241f'); kreis(c, 7.4, ky, 1.25, '#33241f'); }
  c.beginPath(); const q = m > 60 ? 2.2 : m > 35 ? .3 : -1.8; c.moveTo(3, ky + 4.8 - q * .3); c.quadraticCurveTo(5.4, ky + 4.8 + q, 7.8, ky + 4.6 - q * .3); c.lineWidth = 1.1; c.strokeStyle = '#6b332a'; c.stroke(); kreis(c, 1.8, ky + 3.4, 1.5, 'rgba(220,100,70,.22)');
  // vorderer Arm / Requisiten
  if (o.wedel) arm([7, s - 3], [10 - wed, s - 16], sh);
  else if (o.act === 'lesen') { arm([5, s + 11], [11, s + 9], sh); c.save(); c.translate(13, s + 6); c.rotate(-.35); rr(c, -1, -6, 3, 13, 1, '#8a3f2a'); rr(c, 2, -5.5, 6, 12, 1, '#fff6e2'); c.restore(); }
  else if (o.act === 'gitarre') { gitarre(c, 4, s + 17, 1.15); arm([5, s + 11], [5, s + 16 + Math.sin(S.t * 14) * 2], sh); }
  else if (o.act === 'arbeiten') arm([6, s + 12], [15, s + 11 - Math.sin(S.t * 9)], sh);
  else if (o.act === 'essen' || o.act === 'kaffeetrinken') { const k = Math.sin(S.t * 2.2) > .2; arm([6, s + 11], k ? [8, s - 2] : [12, s + 11], sh); }
  else if (['zaehne', 'rasieren', 'haare'].includes(o.act)) { arm([7, s + 7], [8, s - 5 + Math.sin(S.t * 12) * 1.5], sh); }
  else if (['kochen', 'fruehstueck', 'kaffeekochen', 'spuelen', 'einraeumen', 'ausraeumen', 'waschladen', 'umladen', 'falten', 'schauen', 'befreien', 'basteln', 'malen'].includes(o.act)) arm([6, s + 10], [12 + Math.sin(S.t * 6) * 2, s + 11], sh);
  else if (o.act === 'pflanzen') { arm([6, s + 10], [11, s + 9], sh); rr(c, 9, s + 4, 9, 7, 2, '#54788a'); linie(c, [[17, s + 6], [22, s + 2]], 2, '#54788a'); }
  else if (o.act === 'aufraeumen') { const k = Math.sin(S.t * 3) * 2; arm([6, s + 10], [12, s + 11 + k], sh); rr(c, 8, s + 2 + k, 15, 11, 1.5, '#c79a6a'); rr(c, 8, s + 1 + k, 15, 3, 1, '#a8784c'); kreis(c, 13, s + 1 + k, 2.6, '#7f9a78'); rr(c, 17, s - 3 + k, 3, 5, .6, '#b8573a'); }
  else if (o.act === 'saugen') { arm([6, s + 11], [11 + Math.sin(S.t * 5) * 3, s + 14], sh); linie(c, [[11 + Math.sin(S.t * 5) * 3, s + 6], [14 + Math.sin(S.t * 5) * 6, -3]], 1.8, '#a5714a'); rr(c, 9 + Math.sin(S.t * 5) * 6, -5, 11, 4, 1, '#d8ad5c'); }
  else if (o.act === 'sport') { const k = Math.sin(S.t * 6); arm([8, s + 8], [9, s + 4 - k * 11], sh); rr(c, 3, s + 1 - k * 11, 13, 3, 1, '#44484c'); rr(c, 1.5, s - 2 - k * 11, 4, 9, 1.5, '#2e3236'); rr(c, 13.5, s - 2 - k * 11, 4, 9, 1.5, '#2e3236'); }
  else if (!sitzt) arm([3 + ph * 5, s + 12], [4 + ph * 9, s + 20], sh); else arm([5, s + 12], [10, s + 17], sh);
  c.restore();
  if (f.b.hygiene < 22 && !o.liegt) { c.strokeStyle = 'rgba(120,140,60,.8)'; c.lineWidth = 1.4; for (let i = -1; i < 2; i++) { const xx = x + i * 9, yy = y - 68 - (S.t * 3 + i) % 5; c.beginPath(); c.moveTo(xx, yy); c.quadraticCurveTo(xx + 3, yy - 3, xx, yy - 6); c.quadraticCurveTo(xx - 3, yy - 9, xx, yy - 12); c.stroke(); } }
}
function liegend(c) { c.save(); c.translate(77, 226 - 31); c.rotate(-Math.PI / 2); c.translate(0, 57); figur(c, 0, 0, { dir: 1, pose: 'steht', liegt: 1, outfit: 'schlaf', augenZu: 1 }); c.restore(); }
function zeichneFigur(c) {
  if (draussen()) return; const f = S.f, id = aktId(), A = id && AKT[id], o = figOrt(), x = o.x, y = o.y; let dir = f.dir;
  if (id === 'schlafen') { if (!zweite()) { liegend(c); decke(c, true); } return; }
  if (A) dir = ({ arbeiten: 1, tv: -1, klo: -1, zaehne: 1, kochen: 1, umziehen: -1, dusche: 1, essen: 1, kaffeetrinken: 1, pflanzen: 1, basteln: 1, malen: 1 })[id] || 1;
  if ((id === 'essen' || id === 'kaffeetrinken') && x > 345) dir = -1;
  const pose = A && A.pose === 'sitzt' ? 'sitzt' : 'steht', hoehe = { klo: 25, lesen: 27, tv: 27, gitarre: 27, arbeiten: 22, essen: 21, kaffeetrinken: 21 }[id];
  if (id === 'arbeiten') { rr(c, x - 9, y - 21, 17, 4, 2, '#b8573a'); rr(c, x - 11, y - 42, 4, 24, 2, '#b8573a'); c.fillStyle = '#5a4a42'; c.fillRect(x - 1, y - 17, 2.5, 13); rr(c, x - 8, y - 5, 16, 3, 1.5, '#5a4a42'); }
  figur(c, x, y - 2, { dir, pose, hoehe, geht: f.plan[0] && f.plan[0].k === 'geh' ? S.t : 0, outfit: id === 'dusche' ? 'tuch' : f.outfit, act: id || (f.plan[0] && f.plan[0].k === 'kurbel' ? 'kochen' : ''), wedel: f.wedel });
}
const BLASE = { klo: '🚽', schlafen: '💤', dusche: '🚿', lesen: '📖', tv: '📺', gitarre: '🎵', sport: '💪', arbeiten: '💻', kochen: '🍲', essen: '🍽️', kaffeetrinken: '☕', haare: '✂️', rasieren: '🪒', aufraeumen: '📦', pflanzen: '💧', malen: '🎨', basteln: '🚂', arbeit: '💼', waschladen: '🧺', umladen: '🧺', falten: '👕', schauen: '👀', spuelen: '🧽', einraeumen: '🍽️', ausraeumen: '🍽️', saugen: '🧹', befreien: '🧦' };
function blase(c) {
  if (draussen()) return; const f = S.f, s = f.plan[0]; let e = '';
  if (f.wedel) e = '❗'; else if (s && s.k === 'anstehen') e = '⏰'; else if (s && s.k === 'schalt') e = '💡'; else if (s && (s.k === 'kurbel' || s.k === 'fenster')) e = '🪟'; else if (s && s.k === 'dreh') e = '🌡️'; else if (f.b.blase < 18 && aktId() !== 'klo') e = '🚽'; else if (f.b.satt < 15) e = '🍔'; else if (!schlaeft() && S.temp[raumVon()] < 16) e = '🥶'; else if (!schlaeft() && S.temp[raumVon()] > 27.5) e = '🥵'; else e = BLASE[aktId()] || '';
  if (!e) return; let { x, y } = figOrt(); y -= 84; if (aktId() === 'schlafen') { x = zweite() ? 122 : 92; y = zweite() ? 158 : 168; }
  x += 15; rr(c, x - 9, y - 9, 19, 18, 8, 'rgba(255,250,238,.95)'); c.beginPath(); c.moveTo(x - 7, y + 6); c.lineTo(x - 11, y + 12); c.lineTo(x - 1, y + 8); c.fillStyle = 'rgba(255,250,238,.95)'; c.fill(); c.font = '11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3a2a25'; c.fillText(e, x + .5, y + .8);
}

function grade(c) { // Temperaturanzeige am Thermostat
  c.font = '700 9px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
  WARM.forEach(r => { if (!S.hat['therm_' + r]) return; const T = S.temp[r], x = r === 'schlaf' ? 182 : r === 'wohn' ? 226 : 448, y = deckeY(r) + (r === 'schlaf' || r === 'wohn' ? 12 : 26); rr(c, x - 15, y - 7, 30, 14, 5, 'rgba(35,38,42,.82)'); c.fillStyle = T < 17 ? '#9fcbe0' : T > 25 ? '#ec8068' : '#f1ebe0'; c.fillText(T.toFixed(1).replace('.', ',') + '°', x, y + .5); });
}
function noten(c) { if (!S.musik.v) return; c.font = (S.musik.v >= 90 ? 15 : 11) + 'px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff3c9'; sicht().forEach((r, k) => { if (!hoerbar(r)) return; const R = RAUM[r]; for (let i = 0; i < 2; i++) { const q = (S.t * 7 + i * 23 + k * 9) % 46; c.globalAlpha = 1 - q / 46; c.fillText(i ? '♫' : '♪', R.x1 - 26 - i * 14, BODEN[R.f] - 92 - q); } }); c.globalAlpha = 1; }

/* ---------- Licht ---------- */
function lichtSchicht() {
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, lay.width, lay.height); lx.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * cv._ox, DPR * cv._oy);
  sicht().forEach(r => [RAUM[r].f].forEach(zf => {
    const R = RAUM[r], y = r === 'keller' ? deckeY(r) : BODEN[zf] - 170, H = raumH(r) + 6, w = R.x1 - R.x0, d = (1 - tagImRaum(r)) * (istFlur(r) && tageslicht() > .4 ? .72 : 1), v = lampeV(r); lx.save(); if (zf < 0) { giebel(lx); lx.clip(); } lx.beginPath(); lx.rect(R.x0, y, w, H); lx.clip();
    lx.globalCompositeOperation = 'source-over'; lx.fillStyle = 'rgba(17,20,46,' + (.8 * d) + ')'; lx.fillRect(R.x0, y, w, H);
    lx.globalCompositeOperation = 'destination-out'; const loch = (x, yy, rad, a) => { const g = lx.createRadialGradient(x, yy, 2, x, yy, rad); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(.55, 'rgba(0,0,0,' + a * .82 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); lx.fillStyle = g; lx.fillRect(R.x0, y, w, H); };
    if (v) loch(R.lampe, y + 40, v >= 100 ? 290 : v >= 40 ? 215 : 135, v >= 100 ? 1 : v >= 40 ? .85 : .6);
    if (r === 'wohn' && S.tv.an) loch(52, y + 124, 110, .55); if (r === 'wohn' && S.tiere.fische) loch(202, y + 48, 46, .6); if (r === AKT.arbeiten.raum && tut('arbeiten')) loch(r === 'schlaf' ? 174 : 124, y + 116, 60, .5);
    lx.restore();
  }));
  tueren().forEach(([a, b, i, tx]) => { const d = 1 - Math.max(helligkeit(a), helligkeit(b)) * .9; lx.fillStyle = 'rgba(17,20,46,' + .8 * d + ')'; lx.fillRect(tx, BODEN[i] - 86, 8, 88); });
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(lay, 0, 0); cx.restore();
  sicht().forEach(r => { const v = lampeV(r); if (v) [RAUM[r].f].forEach(zf => {
    const R = RAUM[r], y = r === 'keller' ? deckeY(r) : BODEN[zf] - 170; const d = 1 - tagImRaum(r) * .8, k = v >= 100 ? 1 : v >= 40 ? .7 : .45;
    cx.save(); if (zf < 0) { giebel(cx); cx.clip(); } cx.beginPath(); cx.rect(R.x0, y, R.x1 - R.x0, raumH(r) + 2); cx.clip(); const g = cx.createRadialGradient(R.lampe, y + 34, 2, R.lampe, y + 40, 150 * k + 30); g.addColorStop(0, 'rgba(255,214,130,' + .5 * k * d + ')'); g.addColorStop(.25, 'rgba(255,190,100,' + .2 * k * d + ')'); g.addColorStop(1, 'rgba(255,170,80,0)'); cx.fillStyle = g; cx.fillRect(R.x0, y, R.x1 - R.x0, raumH(r) + 2); cx.restore();
  }); });
}
function zeichne() {
  if (cv._h !== WELT.h) bildGroesse();
  if (!cv.width) return; const T = tageslicht(), c = cx; c.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * cv._ox, DPR * cv._oy);
  const B = cv._b, w0 = -B.ox / B.sc, w1 = WELT.w + B.ox / B.sc, y0 = -B.oy / B.sc; himmel(c, T, w0, w1, y0);
  // Haus
  c.fillStyle = 'rgba(20,15,10,.25)'; c.beginPath(); c.ellipse(241, 414, 245, 7, 0, 0, 7); c.fill();
  if (S.hat.dach) dachHaut(c, T); else {
  rr(c, 378, 14, 20, 34, 2, '#7c4a38'); rr(c, 375, 11, 26, 6, 2, '#5d463a');
  c.beginPath(); c.moveTo(0, 52); c.lineTo(34, 24); c.lineTo(448, 24); c.lineTo(482, 52); c.closePath(); c.fillStyle = mix('#54302a', '#8d4a36', T); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 3; i++) c.fillRect(30 - i * 11 + 4, 31 + i * 7, 414 + i * 22, 1.3); }
  rr(c, 8, 48, 466, S.hat.keller ? 474 : 364, 4, mix('#4a3c36', '#6d5549', T)); 
  if (S.hat.dach) moebelDach(c, T);
  moebelSchlaf(c, T); moebelFlur(c); moebelBad(c, T); moebelWohn(c, T); moebelKueche(c, T); if (S.hat.keller) moebelKeller(c); staub(c); sicht().forEach(r => { lampe(c, r); schalterUndMelder(c, r); });
  tueren().forEach(([, , f, tx]) => { const b = BODEN[f]; c.fillStyle = f ? '#e4c39e' : '#cbbf9f'; c.fillRect(tx, b - 86, 8, 82); c.fillStyle = f ? '#c08a62' : '#a5714a'; c.fillRect(tx, b - 4, 8, 6); c.fillStyle = '#8a5a3a'; c.fillRect(tx - 2, b - 89, 12, 3); });
  tierSachen(c); roboter(c); tonnen(c); ['hund', 'katze'].forEach(k => { const t = S.tiere[k]; if (t && !t.raus && t.h > 0 && !(k === 'katze' && t.h === 27)) tierBild(c, k, t); }); jeder(() => zeichneFigur(c)); ['hund', 'katze'].forEach(k => { const t = S.tiere[k]; if (t && !t.raus && (!t.h || k === 'katze' && t.h === 27)) tierBild(c, k, t); }); duschglas(c);
  lichtSchicht(); grade(c); noten(c); jeder(() => blase(c)); tierBlasen(c);
}
