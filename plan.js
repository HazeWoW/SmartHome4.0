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
const gegen = a => a.typ === 'lampe' && a.v ? { typ: 'lampe', r: a.r, v: 0 } : a.typ === 'tv' && a.z ? { typ: 'tv', z: 0 } : a.typ === 'musik' && a.v ? { typ: 'musik', v: 0, ort: a.ort } : (a.typ === 'fmotor' || a.typ === 'luefter') && a.z ? { typ: a.typ, r: a.r, z: 0 } : null;
const planAktionen = () => S.plaene.filter(P => P.an).flatMap(P => P.k.filter(n => n.t === 'out').flatMap(n => [...alleDann({ dann: [n.a] }), ...(n.f !== 'nichts' && gegen(n.a) ? [gegen(n.a)] : [])]));
function planThemen(P, n) { // alle Eingänge, die zu diesem Ausgang führen
  const { zu } = planOrdnung(P), da = {}, t = []; const g = q => { if (da[q.id]) return; da[q.id] = 1; if (q.b) { if (q.b.typ === 'fertig' || q.b.typ === 'watt') t.push(q.b.g); if (q.b.typ === 'muell') t.push('muell'); if (q.b.typ === 'fenster' && (q.t === 'ist' || q.b.z)) t.push('fenster'); if (q.b.typ === 'luft' && (q.t === 'ist' || q.b.z)) t.push('luft'); } zu[q.id].forEach(l => l.forEach(g)); }; g(n); return [...new Set(t)];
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
    const O = planOrdnung(P), faellt = [];
    for (const n of O.liste) {
      n.s = n.s || {}; const vor = !!n.s.o, o = !!planWert(n, O.zu[n.id].map(l => l.map(q => !!(q.s && q.s.o))), dt); n.s.o = o;
      if (n.t !== 'out' || o === vor || !P.an) continue;
      if (o) {
        n.s.tr = (n.s.tr || []).filter(t => S.t - t < 3); n.s.tr.push(S.t);
        if (n.s.tr.length >= 5) { n.s.tr = []; P.an = false; P.sicherung = 1; log('panne', 'Schaltplan „' + P.name + '“: Sicherung ausgelöst, Plan ist aus'); panne('rueckkopplung'); break; }
        if (n.nach) S.warte.push({ t: S.t + n.nach, pl: 1, id: P.id, nid: n.id }); else planAusfuehren(P, n, n.a);
      } else if (n.f !== 'nichts' && gegen(n.a)) {
        S.warte = S.warte.filter(x => !(x.pl && x.id === P.id && x.nid === n.id)); faellt.push(n);
      }
    }
    // Erst am Ende ausschalten: Hält ein anderer Ausgang dasselbe Gerät an, gilt dessen Wert
    faellt.forEach(n => { if (!P.an) return; const k = geraetKey(n.a), noch = P.k.filter(q => q.t === 'out' && q !== n && q.s && q.s.o && gegen(q.a) && geraetKey(q.a) === k && !(q.nach && S.warte.some(x => x.pl && x.id === P.id && x.nid === q.id))); const a = noch.length ? noch[noch.length - 1].a : gegen(n.a); if (!(a.typ === 'lampe' && S.lampe[a.r].v === a.v)) planAusfuehren(P, n, a); });
    if (P.an) planLampen(P);
    if (P.an && P.k.some(n => n.t === 'merker' && n.s && n.s.o && S.t - (n.s.seit || S.t) > 1440) && P.k.some(n => n.t === 'out' && n.a.typ === 'lampe' && n.a.v && n.s.o && S.lampe[n.a.r].v) && !(S.t - (P.ewig || -9999) < 2880)) { P.ewig = S.t; panne('ewig'); }
  });
}
function planLampen(P) { // vergessene Lampen: nach Änderungen sofort, von Hand angemachte, wenn niemand mehr da ist
  if (!P.abgleich && Math.floor(S.t) === P.lt) return; P.lt = Math.floor(S.t); const ab = P.abgleich; P.abgleich = 0;
  const r = {}; P.k.forEach(n => { if (n.t === 'out' && n.a.typ === 'lampe') { const q = r[n.a.r] = r[n.a.r] || {}; if (!n.a.v || n.f !== 'nichts') q.aus = 1; if (n.a.v && n.s && n.s.o) q.an = 1; } });
  Object.keys(r).forEach(k => { const L = S.lampe[k]; if (!L.v || !r[k].aus || r[k].an) return; const da = imRaum(k).length > 0, leer = !da && S.t - S.beweg[k] >= 10;
    if (leer && (L.by === 'hand' || ab) || (ab && L.by === 'auto' && !da)) { log('regel', 'Schaltplan „' + P.name + '“ → vergessene Lampe ' + RAUM[k].name + ' aus'); const alt = chef; chef = 'plan'; try { setLampe(k, 0, 'auto'); } finally { chef = alt; } } });
}
function planLoslassen(P) { // beim Ausschalten oder Löschen: gehaltene Geräte mit ausmachen
  P.k.forEach(n => { if (n.t === 'out' && n.s && n.s.o && n.f !== 'nichts' && gegen(n.a)) { const g = gegen(n.a); if (g.typ === 'lampe') setLampe(g.r, 0, 'app'); else if (g.typ === 'tv') setTv(0, 'app'); else if (g.typ === 'fmotor') setFenster(g.r, 0, 'app'); else if (g.typ === 'luefter') setLuefter(g.r, 0, 'app'); else setMusik(0, g.ort, 'app'); } });
}
function planSchalten(P, an) {
  if (!an && P.an) planLoslassen(P); P.abgleich = 1;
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
const alsZustand = w => w.typ === 'bew' ? { typ: 'bewegung', r: w.r } : w.typ === 'tv' && w.z ? { typ: 'tv' } : w.typ === 'fenster' && w.z ? { typ: 'fenster', r: w.r } : w.typ === 'temp' ? { typ: 'temp', r: w.r, vgl: w.vgl, grad: w.grad } : w.typ === 'dunkel' ? { typ: 'dunkel' } : w.typ === 'betritt' ? { typ: 'jemand', r: w.r } : w.typ === 'napf' ? { typ: 'napf', tier: w.tier } : w.typ === 'luft' && w.z ? { typ: 'luft', r: w.r } : null;
function planAusRegel(R, mitAus) {
  const P = planNeu(regelName(R).slice(0, 40)), kopie = o => JSON.parse(JSON.stringify(o)); let q = planKnoten(P, mitAus ? { t: 'ist', b: alsZustand(R.wenn) } : { t: 'wenn', b: kopie(R.wenn) }), erg = null;
  R.und.forEach((b0, i) => { const b = kopie(b0), nicht = b.nicht, op = b.op === 'ODER' ? 'oder' : 'und'; delete b.nicht; delete b.op; let n = planKnoten(P, { t: 'ist', b }); if (nicht) { const g = planKnoten(P, { t: 'nicht' }); planLinie(P, n, g); n = g; }
    if (!i) erg = n; else { const g = planKnoten(P, { t: op }); planLinie(P, erg, g); planLinie(P, n, g); erg = g; } });
  if (erg) { const g = planKnoten(P, { t: 'und' }); planLinie(P, q, g); planLinie(P, erg, g); q = g; }
  let nach = 0; if (mitAus && S.hat.g_aus) { const g = planKnoten(P, { t: 'aus', m: 10 }); planLinie(P, q, g); q = g; } R.dann.forEach(a => { if (a.typ === 'warten') { nach += a.m; return; } planLinie(P, q, planKnoten(P, { t: 'out', a: kopie(a), f: mitAus ? 'aus' : 'nichts', nach })); });
  return planOrdnen(P);
}
function planBeispiel() {
  const r = ['flur', 'bad', 'kueche', 'wohn', 'schlaf', 'keller'].find(r => S.hat['lampe_' + r] && S.hat['melder_' + r]); if (!r) return null;
  const P = planNeu('Beispiel: Licht mit Nachlauf ' + RAUM[r].name), a = planKnoten(P, { t: 'ist', b: { typ: 'bewegung', r } }), g = planKnoten(P, { t: 'aus', m: 5 }), o = planKnoten(P, { t: 'out', a: { typ: 'lampe', r, v: 40 }, f: 'aus', nach: 0 });
  planLinie(P, a, g); planLinie(P, g, o); return planOrdnen(P);
}

/* ---------- Klartext: Was macht der Plan? ---------- */
const ART = { wm: 'die Waschmaschine', tr: 'der Trockner', sm: 'die Spülmaschine', robo: 'der Saugroboter' };
const ARTG = { wm: 'der Waschmaschine', tr: 'des Trockners', sm: 'der Spülmaschine' };
const minWort = m => m < 60 ? m + (m === 1 ? ' Minute' : ' Minuten') : m === 60 ? '1 Stunde' : m / 60 + ' Stunden';
function satzZustand(b, neg) {
  const r = b.r && RAUM[b.r];
  switch (b.typ) {
    case 'dunkel': return neg ? 'es draußen hell ist' : 'es draußen dunkel ist';
    case 'zwischen': return 'es ' + (neg ? 'nicht ' : '') + 'zwischen ' + uhr(b.a) + ' und ' + uhr(b.b) + ' Uhr ist';
    case 'werktag': return neg ? 'Wochenende ist' : 'Montag bis Freitag ist';
    case 'bewegung': return r.im + (neg ? ' seit 5 Minuten keine Bewegung war' : ' in den letzten 5 Minuten Bewegung war');
    case 'lampean': return 'die Lampe ' + r.name + (neg ? ' aus ist' : ' an ist');
    case 'rollozu': return 'das Rollo ' + r.name + (neg ? ' nicht ganz unten ist' : ' unten ist');
    case 'wach': return neg ? 'jemand schläft' : 'niemand schläft';
    case 'napf': return napfVon(b.tier) + (neg ? ' nicht leer ist' : ' leer ist');
    case 'tierraus': return tierName(b.tier) + (neg ? ' drinnen ist' : ' draußen ist');
    case 'jemand': return (neg ? 'niemand ' : 'jemand ') + r.im + ' ist';
    case 'zuhaus': return persName(b.p) + (neg ? ' nicht' : '') + ' zu Hause ist';
    case 'alleschl': return neg ? 'noch jemand wach ist' : 'alle schlafen';
    case 'daheim': return neg ? 'niemand zu Hause ist' : 'jemand zu Hause ist';
    case 'voll': return ART[b.g] + (neg ? ' nicht' : '') + ' beladen ist';
    case 'muell': return neg ? 'morgen keine Müllabfuhr ist' : 'morgen Müllabfuhr ist';
    case 'temp': return 'es ' + r.im + ' ' + (b.vgl === 'u' ? (neg ? 'mindestens ' : 'unter ') : (neg ? 'höchstens ' : 'über ')) + b.grad + ' °C hat';
    case 'luft': return 'die Luft ' + r.im + (neg ? ' gut ist' : ' verbraucht ist');
    case 'fenster': return 'das Fenster ' + r.name + (neg ? ' zu ist' : ' offen ist');
    case 'tv': return neg ? 'der Fernseher aus ist' : 'der Fernseher läuft';
    case 'musik': return neg ? 'keine Musik läuft' : 'Musik läuft';
  } return '?';
}
function satzEreignis(w) {
  const r = w.r && RAUM[w.r];
  switch (w.typ) {
    case 'bew': return r.im + ' Bewegung erkannt wird';
    case 'ruhe': return r.im + ' genau ' + w.m + ' Minuten keine Bewegung war';
    case 'zeit': return 'es ' + uhr(w.t) + ' Uhr wird';
    case 'dunkel': return 'es draußen dunkel wird';
    case 'hell': return 'es draußen hell wird';
    case 'wecker': return 'der Wecker klingelt';
    case 'beladen': return ART[w.g] + ' beladen wird';
    case 'fertig': return ART[w.g] + ' fertig wird';
    case 'watt': return 'der Verbrauch ' + ARTG[w.g] + ' unter ' + w.w + ' Watt fällt';
    case 'muell': return 'es 18 Uhr wird und morgen Müllabfuhr ist';
    case 'temp': return 'es ' + r.im + (w.vgl === 'u' ? ' unter ' + w.grad + ' °C fällt' : ' über ' + w.grad + ' °C steigt');
    case 'luft': return 'die Luft ' + r.im + (w.z ? ' schlecht wird' : ' wieder gut wird');
    case 'fenster': return 'das Fenster ' + r.name + (w.z ? ' aufgeht' : ' zugeht');
    case 'tv': return 'der Fernseher ' + (w.z ? 'angeht' : 'ausgeht');
    case 'szene': return 'die Szene ' + szName(w.s) + ' startet';
    case 'napf': return napfVon(w.tier) + ' leer wird';
    case 'kommt': return persName(w.p) + ' heimkommt';
    case 'geht': return persName(w.p) + ' aus dem Haus geht';
    case 'betritt': return 'jemand den leeren Raum ' + r.name + ' betritt';
    case 'leer': return 'der Raum ' + r.name + ' leer wird';
  } return '?';
}
function planSatz(P, n, neg, eltern, weg = {}) { // Nebensatz zu einem Baustein
  const O = planOrdnung(P); if (weg[n.id]) return 'die Schleife selbst Signal hat'; const w = Object.assign({}, weg, { [n.id]: 1 });
  if (n.t === 'ist') return satzZustand(n.b, neg);
  if (n.t === 'wenn') return neg ? 'nicht gerade das Ereignis „' + wennText(n.b) + '“ kommt' : satzEreignis(n.b);
  const zu = O.zu[n.id], leer = 'noch nichts verbunden ist';
  const reihe = (l, op, ng) => { if (!l.length) return leer; if (l.length === 1) return planSatz(P, l[0], ng, eltern, w); const t = [...new Set(l.map(q => planSatz(P, q, ng, op, w)))].join(op === 'und' ? ' und ' : ' oder '); return eltern && eltern !== op ? '(' + t + ')' : t; };
  const oder = l => reihe(l, 'oder', false), dass = l => 'dass ' + (l.length ? (l.length === 1 ? planSatz(P, l[0], false, null, w) : l.map(q => planSatz(P, q, false, 'oder', w)).join(' oder ')) : leer);
  switch (n.t) {
    case 'out': case 'oder': return neg ? reihe(zu[0], 'und', true) : oder(zu[0]);
    case 'und': return neg ? reihe(zu[0], 'oder', true) : reihe(zu[0], 'und', false);
    case 'nicht': case 'nor': return neg ? oder(zu[0]) : reihe(zu[0], 'und', true);
    case 'nand': return neg ? reihe(zu[0], 'und', false) : reihe(zu[0], 'oder', true);
    case 'xor': return (neg ? 'nicht ' : '') + 'genau eins davon stimmt: ' + (zu[0].map(q => planSatz(P, q, false, 'xor', w)).join(' / ') || leer);
    case 'ein': return (neg ? 'noch nicht ' : '') + 'seit ' + minWort(n.m) + ' gilt, ' + dass(zu[0]);
    case 'aus': return neg ? 'seit ' + minWort(n.m) + ' nicht mehr gilt, ' + dass(zu[0]) : 'gilt oder bis vor ' + minWort(n.m) + ' galt, ' + dass(zu[0]);
    case 'impuls': return (neg ? 'nicht ' : '') + 'gerade neu dazukommt, ' + dass(zu[0]);
    case 'merker': return 'der Merker ' + (neg ? 'aus' : 'an') + ' ist (an, sobald ' + oder2(P, zu[0], w, leer) + '; aus, sobald ' + oder2(P, zu[1], w, leer) + ')';
    case 'zaehler': return (neg ? 'noch nicht ' : '') + n.n + '-mal vorkam, ' + dass(zu[0]) + (zu[1].length ? ' (zurück auf 0, sobald ' + oder2(P, zu[1], w, leer) + ')' : '');
    case 'hyst': return 'es ' + RAUM[n.r].im + (neg ? ' warm genug ist' : ' zu kalt ist') + ' (an unter ' + n.an + ' °C, aus über ' + n.aus + ' °C)';
  } return '?';
}
const oder2 = (P, l, w, leer) => l.length ? l.map(q => planSatz(P, q, false, 'oder', w)).join(' oder ') : leer;
function satzAktion(P, n) {
  const a = n.a, r = a.r && RAUM[a.r].name;
  switch (a.typ) {
    case 'lampe': return 'geht die Lampe ' + r + (a.v ? ' auf ' + a.v + ' %' : ' aus');
    case 'rollo': return 'fährt das Rollo ' + r + (a.z === 1 ? ' runter' : a.z === 0 ? ' hoch' : ' auf halb');
    case 'fmotor': return 'geht das Fenster ' + r + (a.z ? ' auf' : ' zu');
    case 'luefter': return 'geht der Lüfter ' + r + (a.z ? ' an' : ' aus');
    case 'kaffee': return 'wird Kaffee gebrüht';
    case 'start': return 'startet ' + ART[a.g];
    case 'sagen': { const t = planThemen(P, n); return 'kommt eine Durchsage' + (t.length ? ' (' + t.map(x => x === 'muell' ? 'Müllabfuhr' : x === 'fenster' ? 'Fenster offen' : x === 'luft' ? 'bitte lüften' : GER[x] + ' fertig').join(', ') + ')' : ' ohne Thema'); }
    case 'blink': return 'blinkt die Lampe ' + r;
    case 'heiz': return 'geht die Heizung ' + r + ' auf ' + a.grad + ' °C';
    case 'tv': return 'geht der Fernseher ' + (a.z ? 'an' : 'aus');
    case 'musik': return a.v ? 'spielt Musik (' + LAUT.find(l => l[0] === a.v)[1] + ', ' + ORTE.find(o => o[0] === a.ort)[1] + ')' : 'geht die Musik aus';
    case 'szene': return 'startet die Szene ' + szName(a.s);
    case 'futter': return 'füllt der Futterautomat ' + (a.tier === 'alle' ? 'alle Näpfe' : 'den Napf von ' + tierName(a.tier));
    case 'klappe': return 'wird die Katzenklappe ' + (a.z ? 'entriegelt' : 'verriegelt');
  } return '?';
}
function planAusgangSatz(P, n) { // ganzer Satz für einen Ausgang
  const ein = planOrdnung(P).zu[n.id][0]; if (!ein.length) return 'Noch nichts verbunden: ' + dannText(n.a) + ' passiert nie.';
  const nl = ein.length === 1 && ein[0].t === 'aus' ? ein[0] : null, g = gegen(n.a), fe = n.a.typ === 'fmotor', er = n.a.typ === 'tv' || n.a.typ === 'luefter' ? 'er' : fe ? 'es' : 'sie', Er = er === 'er' ? 'Er' : fe ? 'Es' : 'Sie', an = fe ? 'offen' : 'an', aus = fe ? 'zu' : 'aus';
  const quelle2 = nl && g ? planOrdnung(P).zu[nl.id][0] : null, wenn = quelle2 ? (quelle2.length ? quelle2.map(q => planSatz(P, q, false, quelle2.length > 1 ? 'oder' : null)).join(' oder ') : 'noch nichts verbunden ist') : planSatz(P, n, false, null);
  let t = 'Wenn ' + wenn + ', ' + satzAktion(P, n).replace(/^(\S+)/, n.nach ? '$1 nach ' + minWort(n.nach) : '$1') + '.';
  if (g) {
    const andere = P.k.some(q => q !== n && q.t === 'out' && geraetKey(q.a) === geraetKey(n.a) && !gegen(q.a));
    if (n.f === 'nichts') t += andere ? ' ' + (fe ? 'Geschlossen' : 'Ausgeschaltet') + ' wird ' + er + ' über einen anderen Ausgang.' : ' ' + Er + ' bleibt danach ' + an + '.';
    else t += nl ? ' Danach bleibt ' + er + ' noch ' + minWort(nl.m) + ' ' + an + ' und geht dann ' + aus + '.' : ' Stimmt das nicht mehr, geht ' + er + ' wieder ' + aus + '.';
  }
  return t;
}
const geraetKey = a => ['lampe', 'fmotor', 'luefter'].includes(a.typ) ? a.typ + a.r : a.typ;

/* ---------- Hinweise auf typische Fehler ---------- */
function planImmer(P, n) { // -1 nie, 1 immer, 0 kommt drauf an
  const O = planOrdnung(P), frei = {}, blatt = q => ['ist', 'wenn', 'merker', 'zaehler', 'hyst'].includes(q.t), key = q => q.b ? q.t + JSON.stringify(q.b) : 'k' + q.id, da = {}, reihe = [];
  let schleife = false; const g = (q, w) => { if (w[q.id]) { schleife = true; return; } if (da[q.id]) return; da[q.id] = 1; if (blatt(q)) { frei[key(q)] = q; return; } O.zu[q.id].forEach(l => l.forEach(z => g(z, Object.assign({}, w, { [q.id]: 1 })))); reihe.push(q); }; g(n, {});
  const K = Object.keys(frei); if (schleife || !K.length || K.length > 10 || reihe.some(q => !O.zu[q.id][0].length)) return 0; let an = 0, ges = 0;
  for (let m = 0; m < 1 << K.length; m++) {
    const v = {}; let ev = 0; K.forEach((k, i) => { v[k] = !!(m >> i & 1); if (frei[k].t === 'wenn' && v[k]) ev++; }); if (ev > 1) continue; ges++;
    const s = {}; const wert = q => blatt(q) ? v[key(q)] : s[q.id];
    reihe.forEach(q => { const e = O.zu[q.id][0].map(wert), x = e.some(Boolean), alle = e.every(Boolean); s[q.id] = q.t === 'und' ? alle : q.t === 'nand' ? !alle : q.t === 'nicht' || q.t === 'nor' ? !x : q.t === 'xor' ? e.filter(Boolean).length === 1 : x; }); if (s[n.id]) an++;
  }
  return an === 0 ? -1 : an === ges ? 1 : 0;
}
function planHerkunft(P, O, n, tief) { // Fingerabdruck von allem, was vor einem Baustein liegt
  if (tief > 40) return '…'; const w = Object.assign({}, n, { id: 0, x: 0, y: 0, s: 0, a: 0, still: 0 }); return JSON.stringify([w, (O.zu[n.id] || []).map(z => z.map(q => planHerkunft(P, O, q, (tief || 0) + 1)).sort())]);
}
function planDoppelt(P, O, n, q) { // sagt q dasselbe wie n?
  if (JSON.stringify(q.a) !== JSON.stringify(n.a)) return false; if (RAUM[n.a.r]) return true;
  if (n.a.typ === 'sagen') { const a = planThemen(P, n), b = planThemen(P, q); return a.length > 0 && JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort()); }
  const f = k => JSON.stringify(O.zu[k.id].map(z => z.map(x => planHerkunft(P, O, x, 0)).sort())); return O.zu[q.id][0].length > 0 && f(n) === f(q);
}
function planHinweise(P, alle) { // alle = auch die ausgeblendeten
  const O = planOrdnung(P), H = [], dazu = (n, t) => H.push({ id: n.id, t }), outs = P.k.filter(n => n.t === 'out');
  const oben = n => { const da = {}, l = []; const g = q => { if (da[q.id]) return; da[q.id] = 1; l.push(q); O.zu[q.id].forEach(z => z.forEach(g)); }; g(n); return l; };
  P.k.forEach(n => {
    const zu = O.zu[n.id]; if (!zu.length) return; const name = n.t === 'out' ? '„' + dannText(n.a) + '“' : LOGIK[n.t].name, ev = zu[0].filter(q => q.t === 'wenn');
    if (!zu[0].length) return dazu(n, name + ' ist noch nicht verbunden.');
    if (n.t === 'merker' && !zu[1].length) dazu(n, 'Der Merker hat nichts an R und geht deshalb nie wieder aus.');
    if (n.t === 'und' && ev.length > 1) dazu(n, 'Hier müssen zwei Ereignisse in derselben Minute kommen. Das passiert fast nie. Nimm mindestens für eins davon einen Zustand.');
    if (n.t === 'nicht' && zu[0].length > 1) dazu(n, 'Dieses NICHT hat mehrere Linien und geht nur an, wenn alle davon aus sind.');
    if ((n.t === 'nicht' || n.t === 'nor' || n.t === 'nand') && ev.length) dazu(n, 'Ein Ereignis dauert nur eine Minute. Umgedreht ist das Signal fast immer an. Nimm lieber einen Zustand.');
  });
  const alleAkt = [...S.regeln.filter(R => R.an).flatMap(R => alleDann(R)), ...S.plaene.filter(q => q.an || q === P).flatMap(q => q.k.filter(n => n.t === 'out').flatMap(n => [...alleDann({ dann: [n.a] }), ...(n.f !== 'nichts' && gegen(n.a) ? [gegen(n.a)] : [])]))];
  outs.forEach((n, i) => {
    if (!O.zu[n.id][0].length) return; const l = oben(n), im = planImmer(P, n), a = n.a, gleich = outs.findIndex(q => q === n || planDoppelt(P, O, n, q));
    if (im < 0 && !H.some(h => l.some(q => q.id === h.id))) dazu(n, '„' + dannText(a) + '“ kann nie passieren, die Bedingungen schließen sich aus.');
    if (im > 0) dazu(n, '„' + dannText(a) + '“ ist immer an, egal was passiert.');
    if (gleich < i) dazu(n, '„' + dannText(a) + (RAUM[a.r] ? '“ kommt mehrfach vor. Absicht oder falscher Raum?' : a.typ === 'sagen' ? '“ gibt es zweimal zum selben Thema, eine davon reicht.' : '“ ist doppelt, einer davon reicht.'));
    if (a.typ === 'lampe' && a.v) {
      if (n.f === 'nichts' && !alleAkt.some(q => q.typ === 'lampe' && q.r === a.r && !q.v)) dazu(n, 'Die Lampe ' + RAUM[a.r].name + ' geht an, aber keine Regel macht sie wieder aus.');
      const mot = l.filter(q => q.b && (q.b.typ === 'bew' || q.b.typ === 'bewegung'));
      if (n.f !== 'nichts' && mot.some(q => q.t === 'wenn')) dazu(mot.find(q => q.t === 'wenn'), 'Für Licht passt der Zustand „Gerade Bewegung“ besser. Das Ereignis meldet sich nicht, solange sich jemand ohne Pause bewegt.');
      if (mot.length && !mot.some(q => q.b.r === a.r)) dazu(n, 'Bewegung ' + RAUM[mot[0].b.r].im + ' schaltet die Lampe ' + RAUM[a.r].name + '. Ist der Raum richtig?');
    }
    if ((a.typ === 'fmotor' || a.typ === 'luefter') && a.z && n.f === 'nichts' && !alleAkt.some(q => q.typ === a.typ && q.r === a.r && !q.z)) dazu(n, a.typ === 'fmotor' ? 'Das Fenster ' + RAUM[a.r].name + ' geht auf, aber keine Regel macht es wieder zu.' : 'Der Lüfter ' + RAUM[a.r].name + ' geht an, aber keine Regel macht ihn wieder aus.');
    if (a.typ === 'heiz' && a.r === 'schlaf' && a.grad >= 20 && !alleAkt.some(q => q.typ === 'heiz' && q.r === 'schlaf' && q.grad < 20 && q.grad > 10)) dazu(n, 'Die Heizung im Schlafzimmer wird nachts nicht heruntergestellt. Zum Schlafen reichen 17 °C.');
    if (a.typ === 'sagen' && !planThemen(P, n).length) dazu(n, 'Diese Durchsage hat kein Thema. ' + S.f.name + ' weiß dann nicht, worum es geht.');
  });
  const da = {}, still = h => { const n = P.k.find(q => q.id === h.id); return !!(n && n.still && n.still.includes(h.t)); }; return H.filter(h => { if (!alle && still(h)) return false; const k = h.id + h.t; if (da[k]) return false; return da[k] = 1; });
}
