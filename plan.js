'use strict';
/* SmartHome 4.0 – Schaltplan: Logik.
   Plan: { id, name, an, k: [Knoten], l: [Linien {a: von, b: nach, p: Eingang}] }
   Knoten: t = 'wenn' (Ereignis, b), 'ist' (Zustand, b), 'out' (Ausgang, a, f, nach) oder ein LOGIK-Schlüssel; s = Laufzeitwerte, s.o = Signal */
const istLogik = n => !!LOGIK[n.t];
const planPorts = n => n.t === 'out' ? [''] : LOGIK[n.t] ? LOGIK[n.t].p : [];
const planCache = new WeakMap();
const planGeaendert = P => planCache.delete(P);
function planOrdnung(P) { // Reihenfolge entlang der Linien; Schleifen nutzen den Wert vom letzten Takt
  let C = planCache.get(P); if (C) return C;
  const nach = {}, zu = {}; P.k.forEach(n => { nach[n.id] = n; zu[n.id] = planPorts(n).map(() => []); });
  P.l.forEach(l => { if (nach[l.a] && zu[l.b] && zu[l.b][l.p]) zu[l.b][l.p].push(nach[l.a]); });
  const liste = [], da = {}; const geh2 = n => { if (da[n.id]) return; da[n.id] = 1; zu[n.id].forEach(q => q.forEach(geh2)); liste.push(n); }; P.k.forEach(geh2);
  C = { nach, zu, liste }; planCache.set(P, C); return C;
}
function planGueltig(P) {
  return P && Array.isArray(P.k) && Array.isArray(P.l) && P.k.every(n => n && n.id && isFinite(n.x) && isFinite(n.y) && (n.t === 'wenn' ? n.b && WENN[n.b.typ] : n.t === 'ist' ? n.b && UND[n.b.typ] : n.t === 'out' ? n.a && DANN[n.a.typ] : LOGIK[n.t]));
}
const alleWenn = () => [...S.regeln.filter(R => R.an).map(R => R.wenn), ...S.plaene.flatMap(P => P.k.filter(n => n.t === 'wenn').map(n => n.b))];
function planEreignis(passt) { S.plaene.forEach(P => P.k.forEach(n => { if (n.t === 'wenn' && passt(n.b)) (n.s = n.s || {}).bis = S.t + 1; })); }
const gegen = a => a.typ === 'lampe' && a.v ? { typ: 'lampe', r: a.r, v: 0 } : a.typ === 'tv' && a.z ? { typ: 'tv', z: 0 } : a.typ === 'musik' && a.v ? { typ: 'musik', v: 0, ort: a.ort } : null;
const planAktionen = () => S.plaene.filter(P => P.an).flatMap(P => P.k.filter(n => n.t === 'out').flatMap(n => [...alleDann({ dann: [n.a] }), ...(n.f !== 'nichts' && gegen(n.a) ? [gegen(n.a)] : [])]));
function planThemen(P, n) { // alle Eingänge, die zu diesem Ausgang führen
  const { zu } = planOrdnung(P), da = {}, t = []; const g = q => { if (da[q.id]) return; da[q.id] = 1; if (q.b) { if (q.b.typ === 'fertig' || q.b.typ === 'watt') t.push(q.b.g); if (q.b.typ === 'muell') t.push('muell'); if (q.b.typ === 'fenster' && (q.t === 'ist' || q.b.z)) t.push('fenster'); } zu[q.id].forEach(l => l.forEach(g)); }; g(n); return [...new Set(t)];
}
const planMeldet = th => S.plaene.some(P => P.an && P.k.some(n => n.t === 'out' && alleDann({ dann: [n.a] }).some(a => a.typ === 'sagen' || a.typ === 'blink') && planThemen(P, n).includes(th)));
const planHeiztBeiFenster = r => S.plaene.some(P => P.an && P.k.some(n => n.b && n.b.typ === 'fenster' && n.b.r === r) && P.k.some(n => n.t === 'out' && n.a.typ === 'heiz' && n.a.r === r));

function planWert(n, e, dt) { // e = je Eingang eine Liste von Signalen
  const s = n.s, eins = e[0] || [], x = eins.some(Boolean), zahl = eins.filter(Boolean).length; let o;
  switch (n.t) {
    case 'wenn': return S.t < (s.bis || 0);
    case 'ist': return bedWahr(n.b);
    case 'out': return x;
    case 'und': return eins.length > 0 && zahl === eins.length;
    case 'oder': return x;
    case 'nicht': return !x;
    case 'nand': return !(eins.length > 0 && zahl === eins.length);
    case 'nor': return !x;
    case 'xor': return zahl === 1;
    case 'ein': s.e = x ? (s.e || 0) + dt : 0; return s.e >= n.m;
    case 'aus': if (x) s.bis = S.t + n.m; return x || S.t < (s.bis || 0);
    case 'impuls': if (x && !s.x) s.bis = S.t + 1; s.x = x; return S.t < (s.bis || 0);
    case 'merker': { const r = e[1].some(Boolean); if (r) { if (s.o) ziel('merker1'); o = false; } else o = x || !!s.o; if (o && !s.o) s.seit = S.t; return o; }
    case 'zaehler': if (e[1].some(Boolean)) s.c = 0; else if (x && !s.x) s.c = (s.c || 0) + 1; s.x = x; return (s.c || 0) >= n.n;
    case 'hyst': { const T = S.temp[n.r]; return T < n.an ? true : T > n.aus ? false : !!s.o; }
  } return false;
}
function planAusfuehren(P, n, a) {
  P.n = (P.n || 0) + 1; log('regel', 'Schaltplan „' + P.name + '“ → ' + dannText(a)); const alt = chef; chef = 'plan';
  try { aktionen({ dann: [a] }, 0, 'auto', planThemen(P, n)); } finally { chef = alt; }
}
function planSpaet(x) { const P = S.plaene.find(p => p.id === x.id), n = P && P.k.find(k => k.id === x.nid); if (P && P.an && n && n.t === 'out') planAusfuehren(P, n, n.a); }
function planTakt(dt) {
  S.plaene.forEach(P => {
    const O = planOrdnung(P);
    for (const n of O.liste) {
      n.s = n.s || {}; const vor = !!n.s.o, o = !!planWert(n, O.zu[n.id].map(l => l.map(q => !!(q.s && q.s.o))), dt); n.s.o = o;
      if (n.t !== 'out' || o === vor || !P.an) continue;
      if (o) {
        n.s.tr = (n.s.tr || []).filter(t => S.t - t < 3); n.s.tr.push(S.t);
        if (n.s.tr.length >= 5) { n.s.tr = []; P.an = false; P.sicherung = 1; log('panne', 'Schaltplan „' + P.name + '“: Sicherung ausgelöst, Plan ist aus'); panne('rueckkopplung'); break; }
        if (n.nach) S.warte.push({ t: S.t + n.nach, pl: 1, id: P.id, nid: n.id }); else planAusfuehren(P, n, n.a);
      } else if (n.f !== 'nichts' && gegen(n.a)) { S.warte = S.warte.filter(x => !(x.pl && x.id === P.id && x.nid === n.id)); planAusfuehren(P, n, gegen(n.a)); }
    }
    if (P.an && P.k.some(n => n.t === 'merker' && n.s && n.s.o && S.t - (n.s.seit || S.t) > 1440) && P.k.some(n => n.t === 'out' && n.a.typ === 'lampe' && n.a.v && n.s.o && S.lampe[n.a.r].v) && !(S.t - (P.ewig || -9999) < 2880)) { P.ewig = S.t; panne('ewig'); }
  });
}
function planSchalten(P, an) {
  P.an = an; if (an) { P.sicherung = 0; P.k.forEach(n => { if (n.t === 'out' && n.s) { n.s.o = false; n.s.tr = []; } }); if (P.k.some(n => n.t === 'out') && P.l.length) ziel('plan1'); if (P.k.filter(istLogik).filter(n => P.l.some(l => l.a === n.id || l.b === n.id)).length >= 5) ziel('plan5'); }
}

/* ---------- Anlegen, Ordnen, Umwandeln ---------- */
const PB = n => istLogik(n) ? 126 : 158, PH = 58;
function planOrdnen(P) { // Spalten nach Tiefe
  const { zu } = planOrdnung(P), T = {}, lauf = {}; const tiefeVon = n => { if (T[n.id] != null) return T[n.id]; if (lauf[n.id]) return 0; lauf[n.id] = 1; let t = 0; zu[n.id].forEach(l => l.forEach(q => t = Math.max(t, tiefeVon(q) + 1))); return T[n.id] = t; };
  P.k.forEach(tiefeVon); const max = Math.max(1, ...P.k.filter(n => n.t !== 'out').map(n => T[n.id] + 1)); P.k.forEach(n => { if (n.t === 'out') T[n.id] = max; });
  const breite = []; for (let i = 0; i <= max; i++) breite[i] = Math.max(0, ...P.k.filter(n => T[n.id] === i).map(PB)); let x = 0;
  for (let i = 0; i <= max; i++) { const sp = P.k.filter(n => T[n.id] === i); sp.forEach(n => { const q = zu[n.id].flat().filter(z => T[z.id] < i); n._y = q.length ? q.reduce((s, z) => s + z.y, 0) / q.length : n.y; }); sp.sort((a, b) => a._y - b._y); let u = -1e9; sp.forEach((n, j) => { const w = i === 0 ? j * 78 : Math.max(n._y, u + 78); n.x = x; n.y = Math.round(w / 10) * 10; u = n.y; delete n._y; }); if (sp.length) x += breite[i] + 90; }
  return P;
}
function planNeu(name) { return { id: S.pid++, name, an: false, nid: 1, k: [], l: [] }; }
function planKnoten(P, o) { const n = Object.assign({ id: P.nid++, x: 0, y: P.k.length * 78 }, o); P.k.push(n); planGeaendert(P); return n; }
function planLinie(P, a, b, p = 0) { if (a.id === undefined || P.l.some(l => l.a === a.id && l.b === b.id && l.p === p)) return false; P.l.push({ a: a.id, b: b.id, p }); planGeaendert(P); return true; }
function planAusRegel(R) {
  const P = planNeu(regelName(R).slice(0, 40)), kopie = o => JSON.parse(JSON.stringify(o)); let q = planKnoten(P, { t: 'wenn', b: kopie(R.wenn) }), erg = null;
  R.und.forEach((b0, i) => { const b = kopie(b0), nicht = b.nicht, op = b.op === 'ODER' ? 'oder' : 'und'; delete b.nicht; delete b.op; let n = planKnoten(P, { t: 'ist', b }); if (nicht) { const g = planKnoten(P, { t: 'nicht' }); planLinie(P, n, g); n = g; }
    if (!i) erg = n; else { const g = planKnoten(P, { t: op }); planLinie(P, erg, g); planLinie(P, n, g); erg = g; } });
  if (erg) { const g = planKnoten(P, { t: 'und' }); planLinie(P, q, g); planLinie(P, erg, g); q = g; }
  let nach = 0; R.dann.forEach(a => { if (a.typ === 'warten') { nach += a.m; return; } planLinie(P, q, planKnoten(P, { t: 'out', a: kopie(a), f: 'nichts', nach })); });
  return planOrdnen(P);
}
function planBeispiel() {
  const r = ['flur', 'bad', 'kueche', 'wohn', 'schlaf', 'keller'].find(r => S.hat['lampe_' + r] && S.hat['melder_' + r]); if (!r) return null;
  const P = planNeu('Beispiel: Licht mit Nachlauf ' + RAUM[r].name), a = planKnoten(P, { t: 'ist', b: { typ: 'bewegung', r } }), g = planKnoten(P, { t: 'aus', m: 5 }), o = planKnoten(P, { t: 'out', a: { typ: 'lampe', r, v: 40 }, f: 'aus', nach: 0 });
  planLinie(P, a, g); planLinie(P, g, o); return planOrdnen(P);
}
