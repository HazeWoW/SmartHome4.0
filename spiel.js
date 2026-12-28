'use strict';
/* SmartHome 4.0 – Spiellogik (Zeit in Spielminuten) */
const SKEY = 'smarthome40_v1';
let S = null;
const hooks = { panne() {}, plus() {}, ziel() {}, tag() {}, stopp() {}, sage() {} };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uhr = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const tagNr = () => Math.floor(S.t / 1440) + 1;
const tagMin = () => S.t % 1440;
const wochentag = () => (tagNr() - 1) % 7;
const werktag = () => wochentag() < 5;

function neuerTag() {
  return { hand: 0, gespart: 0, min: 0, frei: 0, pannen: 0, punkte: 0, morgenHand: 0, mittag: 0, abend: 0, k1: 0, k2: 0, haus: 0, tee: 0, tonne: 0, aufg: 0, hl: [], rc: {} };
}
function neuW() { // Wohnen: Klima, Fenster, Medien, Szenen
  const temp = {}, heiz = {}, fen = {}; WARM.forEach(r => { temp[r] = 20; heiz[r] = { soll: 22, by: 'hand' }; fen[r] = { auf: 0, t: 0, zu: 0 }; });
  const luftQ = {}, luftS = {}, lueft = {}; LUFTRAUM.forEach(r => { luftQ[r] = 15; luftS[r] = 0; }); LUEFTER.forEach(r => lueft[r] = { an: 0, by: 'hand', t: 0, gut: 0 });
  return { luftQ, luftS, lueft, temp, heiz, fen, tv: { an: 0, by: 'hand', t: 0, leer: 0 }, musik: { v: 0, ort: 'folgt', by: 'hand' }, szenen: [], sid: 1, luft: 0, film: 0, plaene: [], pid: 1 };
}
function neuH(ab) { // Haushalt
  const tonne = {}; Object.keys(TONNEN).forEach(a => tonne[a] = { v: 10, draus: 0 });
  return { ab, korb: 8, geschirr: 0, staub: 4, wm: { st: 'leer', t: 0 }, tr: { st: 'leer', t: 0 }, sm: { st: 'offen', t: 0, fuell: 0 }, robo: { st: 'dock', t: 0 }, tonne, weiss: {}, schau: {}, w: {}, frisch: 0, serie: 0 };
}
function person(o, alt, fort) { return Object.assign(o, alt || {}, { fl: 0, tr: null, dir: 1, haarL: .15, bartL: .1, outfit: 'schlaf', plan: [], b: { energie: 80, satt: 70, hygiene: 80, blase: 80, laune: 70 }, geht: 0, wedel: 0, dunkel: 0, nachts: false }, fort); }
function neuerPartner() { return person({ name: S.f.name === 'Alex' ? 'Robin' : 'Alex', haar: 'lang', haarfarbe: HAARFARBEN[4], haut: HAUT[0], shirt: SHIRTS[3], hose: HOSEN[1], bart: false }, null, { fl: 1, x: TUER, outfit: 'tag', haarL: .5 }); }
function neu(alt) {
  const lampe = {}, rollo = {}, beweg = {};
  RAEUME.forEach(r => { lampe[r] = { v: 0, by: 'hand', cr: 1, nutz: 0, tg: [] }; rollo[r] = { p: 1, z: 1, by: 'hand' }; beweg[r] = -999; if (RAUM[r].dach) rollo[r].p = rollo[r].z = 0; });
  const cfg = Object.assign({}, CFG_STD, alt ? alt.cfg : {});
  return {
    v: 1, t: cfg.wecker - 12, punkte: cfg.startPunkte, cfg,
    f: Object.assign({ name: 'Kim', haar: 'kurz', haarfarbe: HAARFARBEN[1], haut: HAUT[1], shirt: SHIRTS[0], hose: HOSEN[0], bart: true }, alt ? alt.f : {}, {
      x: AKT.schlafen.x, fl: 0, tr: null, dir: 1, haarL: .15, bartL: .1, outfit: 'schlaf',
      plan: [{ k: 'akt', id: 'schlafen', rest: 9999 }], b: { energie: 94, satt: 45, hygiene: 48, blase: 40, laune: 60 }, geht: 0, wedel: 0, dunkel: 0
    }),
    hat: { lampe_bad: 1, melder_bad: 1, platz: 2, bed: 1 }, kauf: 0,
    lampe, rollo, beweg, kaffee: { st: 'leer', t: 0, by: 'hand' },
    regeln: [], rid: 1, log: [], album: {}, ziele: {}, tag: neuerTag(), verlauf: [], sumGespart: 0, hell: null, intro: 0, neu11: 1, warte: [],
    H: neuH(cfg.wecker + 3 * 1440), umbau: 12, neu12: 1, neu13: 1, neu14: 1, neu142: 1, neu143: 1, neu144: 1, handG: [], lueftTage: 0, p2: null, tiere: {}, klappe: 1, futterTage: 0, ...neuW()
  };
}

/* ---------- Licht & Welt ---------- */
function sonne() { // Tageslänge ändert sich langsam: 60 Spieltage = 1 Jahr, Start im Herbst
  const s = Math.sin((tagNr() / 60) * 2 * Math.PI);
  return { auf: 435 + 60 * s, unter: 1110 - 100 * s };
}
function tageslicht(m = tagMin()) {
  const s = sonne();
  return clamp(Math.min((m - s.auf + 25) / 50, (s.unter + 25 - m) / 50), 0, 1);
}
const lampenLicht = v => v >= 100 ? 1 : v >= 40 ? .62 : v > 0 ? .32 : 0;
const tagImRaum = (r, p = S.rollo[r].p) => tageslicht() * (istFlur(r) ? .22 : (1 - .93 * p) * (r === 'keller' ? .5 : 1));
const helligkeit = r => r === 'aussen' ? 1 : Math.max(tagImRaum(r), lampenLicht(S.lampe[r].v));
const tierDa = id => !!S.tiere[id];
const draussenDunkel = () => tageslicht() < .4;
const raumBei = (fl, x) => fl === -1 ? (x < 210 ? 'arbeit' : x < 296 ? 'dflur' : 'hobby') : fl === 2 ? 'keller' : fl === 1 ? (x < 296 ? 'wohn' : 'kueche') : x < 210 ? 'schlaf' : x < 296 ? 'flur' : 'bad';
const draussen = () => !!(S.f.plan[0] && S.f.plan[0].k === 'raus');
const raumVon = () => draussen() ? 'aussen' : raumOrt(S.f);
function raumOrt(f) {
  if (f.tr != null) { const o = f.tb || 0; return f.tr < .5 ? raumBei(o + 1, TREPPE.u) : raumBei(o, TREPPE.o); } // tb = obere Etage der Treppe
  if (f.fl === 2) return 'keller';
  return raumBei(f.fl, f.x);
}
const aktuell = () => (S.f.plan[0] && S.f.plan[0].k === 'akt') ? S.f.plan[0] : null;
const aktId = () => { const a = aktuell(); return a ? a.id : null; };
const schlaeft = () => aktId() === 'schlafen';

/* ---------- Mehrere Personen: S.f ist die Person, die gerade dran ist. als() wechselt kurz ---------- */
let haupt = null;
const erste = () => haupt || S.f;
const leute = () => S.p2 ? [erste(), S.p2] : [erste()];
function als(p, fn) { if (p === S.f) return fn(p); const f = S.f, h = haupt; haupt = erste(); S.f = p; try { return fn(p); } finally { S.f = f; haupt = h; } }
const jeder = fn => leute().map(p => als(p, fn));
const wer = pr => leute().filter(p => als(p, pr));
const zweite = () => !!S.p2 && S.f === S.p2; // ist gerade der Partner dran?
const andere = () => S.p2 ? leute().find(p => p !== S.f) : null;
const beimAnderen = pr => { const a = andere(); return !!a && !!als(a, pr); };
const tut = id => wer(() => aktId() === id).length > 0;
const imRaum = r => wer(() => raumVon() === r);
const wachIn = r => wer(() => raumVon() === r && !schlaeft());
const jemandDaheim = () => wer(() => !draussen()).length > 0;
const jemandSchlaeft = () => tut('schlafen');
const stoert = r => r === 'schlaf' && beimAnderen(schlaeft); // im Schlafzimmer leise und dunkel bleiben
const aufwecken = (id, e) => wer(schlaeft).forEach((p, i, l) => als(p, () => { if (i === 0 ? (l.ok = panne(id)) : l.ok) p.b.energie = clamp(p.b.energie - e, 0, 100); }));
const proTag = () => zweite() ? (S.tag.p2 = S.tag.p2 || {}) : S.tag; // was jede Person für sich tut
const weckzeit = () => zweite() ? S.cfg.wecker2 : S.cfg.wecker, bettzeit = () => zweite() ? S.cfg.bett2 : S.cfg.bett;
const persName = p => p === 2 ? (S.p2 ? S.p2.name : 'Partner') : p === 1 ? erste().name : 'jemand';
function helfer() { const da = wer(() => !draussen()); return da.find(p => !als(p, schlaeft)) || da[0] || erste(); } // wer bei Aufträgen losläuft
function platz(id) { const A = AKT[id], a = andere(), s = a && a.plan.find(q => q.k === 'akt'); return s && AKT[s.id].raum === A.raum && A.raum !== 'bad' && Math.abs((s.px || AKT[s.id].x) - A.x) < 14 ? A.x + (A.v || -20) : A.x; }

/* ---------- Punkte, Protokoll, Pannen ---------- */
function log(art, txt) { S.log.unshift({ t: S.t, a: art, x: txt }); if (S.log.length > 1000) S.log.length = 1000; }
function plus(p, txt) { p *= S.cfg.punkteFaktor; S.punkte += p; S.tag.punkte += p; if (txt) hooks.plus(p, txt); }
function gespart(min, p, txt) {
  S.tag.gespart++; S.sumGespart++; S.tag.min += min;
  S.f.b.laune = clamp(S.f.b.laune + .8, 0, 100);
  plus(p, txt); ziel('spar1'); if (S.tag.gespart >= 10) ziel('spar10');
}
function handgriff(txt, licht) {
  S.tag.hand++; S.f.b.laune = clamp(S.f.b.laune - 1, 0, 100);
  const m = tagMin(); if (licht && m >= 300 && m < 600) S.tag.morgenHand++;
  const x = (S.p2 ? S.f.name + ': ' : '') + txt; log('hand', x); S.tag.hl.unshift({ t: S.t, x });
}
function ziel(id) {
  if (S.ziele[id]) return; const z = ZIELE.find(z => z[0] === id); if (!z) return;
  S.ziele[id] = S.t || 1; plus(z[2]); log('ziel', 'Ziel erreicht: ' + z[1]); hooks.ziel(z);
}
const mitName = s => s.replace(/\{n\}/g, S.f.name);
function panne(id) {
  const a = S.album[id] || (S.album[id] = { n: 0, t: -9999 });
  if (S.t - a.t < 360) return false;
  const neuEntdeckt = a.n === 0; a.n++; a.t = S.t;
  S.tag.pannen++; S.f.b.laune = clamp(S.f.b.laune - 7, 0, 100);
  log('panne', 'Panne: ' + PANNEN[id][1]);
  if (neuEntdeckt) plus(10);
  if (Object.keys(S.album).length >= 5) ziel('pannen5');
  hooks.panne(id, neuEntdeckt); return true;
}

/* ---------- Geräte schalten ---------- */
function setLampe(r, v, by) {
  const L = S.lampe[r], alt = L.v; if (alt === v) return;
  if (by === 'auto') { if (!alt !== !v && L.wer && L.wer !== chef && S.t - L.wt < 2) panne('zweichefs'); L.wer = chef; L.wt = S.t; }
  const vorher = helligkeit(r), tagL = tagImRaum(r), LQ = letzteQ[r], tierQ = TIERE[quelle] ? quelle : chef === 'plan' && LQ && TIERE[LQ.q] && S.t - LQ.t < 1.5 ? LQ.q : null;
  L.v = v; L.by = by;
  if (by !== 'auto') { L.cr = 1; if (!v) L.nutz = 0; return; }
  if (!alt !== !v && chef !== 'plan') { L.tg = L.tg.filter(t => S.t - t < 10); L.tg.push(S.t); if (L.tg.length >= 5) { L.tg = []; panne('disco'); } }
  if (v > 0) {
    if (!alt) L.cr = 0;
    const m = tagMin();
    const getroffen = jeder(f => {
      const hier = raumVon() === r;
      if (schlaeft() && r === 'schlaf') { if (!wachIn(r).length) L.nutz = 0; if (v >= 40 && panne(tierQ && !wachIn(r).length ? 'tierlicht' : wachIn(r).length ? 'partnerlicht' : 'nachtlicht')) f.b.energie = clamp(f.b.energie - 6, 0, 100); return true; }
      if (hier && v >= 100 && (m >= 1410 || m < 330)) { if (f.nachts && panne('flutlicht')) f.b.energie = clamp(f.b.energie - 5, 0, 100); return true; }
      if (hier && aktId() === 'tv' && v >= 100 && tageslicht() < .4) { panne('finale'); return true; }
      if (r === 'wohn' && !alt && f.heimT && S.t - f.heimT < 3 && draussenDunkel()) ziel('willk');
      return false;
    }).some(Boolean);
    if (getroffen) return;
    if (tierQ && v >= 40 && !alt && !imRaum(r).length && tagL < .3) return void panne(tierQ === 'hamster' ? 'hamsterrad' : 'tierlicht');
    if (tagImRaum(r, Math.max(S.rollo[r].p, S.rollo[r].z)) >= .6 && !alt) panne('festlicht'); // fährt das Rollo gerade runter, zählt es schon als unten
    else if (quelle === 'robo' && !istFlur(r) && !imRaum(r).length && !alt && tagL < .3) panne('geisterlicht');
  } else {
    if (L.nutz && !wachIn(r).length) { gespart(1, 2, 'Licht aus'); ziel('aus1'); }
    L.nutz = 0;
    jeder(() => {
      const a = aktuell(); if (!a || raumVon() !== r || !(AKT[a.id].licht > helligkeit(r) && vorher >= AKT[a.id].licht)) return;
      const o = andere(); if (o && o.wegT && S.t - o.wegT < 3 && als(o, draussen)) return panne('allesaus');
      if (beimAnderen(schlaeft) && AKT[a.id].raum !== 'bad') return panne('feierabend');
      const p = { klo: 'klo_dunkel', dusche: 'dusche_dunkel', lesen: 'lesedunkel', arbeiten: 'lesedunkel', kochen: 'kochdunkel', fruehstueck: 'kochdunkel' }[a.id];
      if (p) panne(p);
    });
  }
}
function setRollo(r, z, by) {
  const R = S.rollo[r]; if (R.z === z) return;
  const hoch = z < R.z; R.z = z; R.by = by; if (by !== 'auto') return;
  jeder(() => { const id = aktId(), hier = raumVon() === r;
  if (hoch && z < .5) {
    if (r === 'schlaf' && id === 'umziehen') panne('umziehen');
    if (r === 'bad' && id === 'dusche') panne('duschrollo');
    if (r === 'schlaf' && id === 'schlafen' && tageslicht() > .3) {
      const w = weckzeit() + (werktag() ? 0 : 90);
      if (tagMin() < w - 20 && panne('frueh')) S.f.b.energie = clamp(S.f.b.energie - 6, 0, 100);
    }
  } else if (!hoch && z === 1 && hier && !schlaeft() && id !== 'dusche' && tageslicht() > .7) panne('hoehle'); });
}
function kaffeeBruehen(by) {
  const K = S.kaffee, m = tagMin();
  if (by === 'auto' && (m >= 1320 || m < 270)) panne('mitternacht');
  if (K.st === 'fertig') { if (S.t - K.t > 240 || K.n) K.st = 'leer'; else { if (by === 'auto') panne('ueberlauf'); return; } }
  if (K.st === 'leer') { K.st = 'laeuft'; K.t = S.t; K.by = by; K.n = 0; }
}

/* ---------- Regeln ---------- */
const hatRaum = (praefix, r) => !!S.hat[praefix + '_' + r];
const raeumeMit = p => RAEUME.filter(r => hatRaum(p, r));
const gerMit = d => d.ger.filter(g => d.mess ? S.hat.mess && S.hat[g === 'sm' ? 'sm' : 'keller'] : S.hat[g]);
const tierWahl = art => Object.keys(TIERE).filter(k => S.tiere[k] && (art !== 'raus' || k === 'katze' || k === 'hund'));
const tierName = k => S.tiere[k] ? S.tiere[k].name : TIERE[k] ? TIERE[k][2] : '?';
const napfVon = t => t === 'alle' ? 'ein Napf' : 'der Napf von ' + tierName(t);
const verfuegbar = d => d.ger ? gerMit(d).length > 0 : d.raum ? raeumeMit(d.raum).length > 0 : d.hat ? !!S.hat[d.hat] && (!d.hat2 || !!S.hat[d.hat2]) : true;
const szene = id => S.szenen.find(z => z.id === id);
const szName = id => { const z = szene(id); return '„' + (z ? z.name : '?') + '“'; };
function wennText(w) {
  const r = w.r && RAUM[w.r];
  switch (w.typ) {
    case 'bew': return 'Bewegung ' + r.im;
    case 'ruhe': return w.m + ' Min keine Bewegung ' + r.im;
    case 'zeit': return 'es ' + uhr(w.t) + ' Uhr ist';
    case 'dunkel': return 'es draußen dunkel wird';
    case 'hell': return 'es draußen hell wird';
    case 'wecker': return 'der Wecker klingelt';
    case 'beladen': return GER[w.g] + ' ist beladen';
    case 'fertig': return GER[w.g] + ' ist fertig';
    case 'watt': return GER[w.g] + ' unter ' + w.w + ' Watt';
    case 'muell': return 'morgen Müllabfuhr ist';
    case 'temp': return 'es ' + r.im + ' ' + (w.vgl === 'u' ? 'unter ' : 'über ') + w.grad + ' °C hat';
    case 'fenster': return 'Fenster ' + r.name + (w.z ? ' geht auf' : ' geht zu');
    case 'luft': return 'Luft ' + r.im + (w.z ? ' schlecht wird' : ' wieder gut ist');
    case 'tv': return 'Fernseher geht ' + (w.z ? 'an' : 'aus');
    case 'szene': return 'Szene ' + szName(w.s) + ' startet';
    case 'napf': return napfVon(w.tier) + ' leer wird';
    case 'kommt': return persName(w.p) + ' heimkommt';
    case 'geht': return persName(w.p) + ' aus dem Haus geht';
    case 'betritt': return r.name + ' betreten wird';
    case 'leer': return r.name + ' leer wird';
  } return '?';
}
function undText(b) {
  const n = b.nicht ? 'NICHT ' : '', r = b.r && RAUM[b.r];
  switch (b.typ) {
    case 'dunkel': return n + 'draußen dunkel';
    case 'zwischen': return n + uhr(b.a) + '–' + uhr(b.b) + ' Uhr';
    case 'werktag': return n + 'Mo–Fr';
    case 'bewegung': return n + 'gerade Bewegung ' + r.im;
    case 'lampean': return n + 'Lampe ' + r.name + ' an';
    case 'wach': return n + 'niemand schläft';
    case 'daheim': return n + 'jemand zu Hause';
    case 'napf': return n + napfVon(b.tier) + ' leer';
    case 'tierraus': return n + tierName(b.tier) + ' draußen';
    case 'jemand': return n + 'jemand ' + r.im;
    case 'zuhaus': return n + persName(b.p) + ' zu Hause';
    case 'alleschl': return n + 'alle schlafen';
    case 'voll': return n + GER[b.g] + ' beladen';
    case 'muell': return n + 'morgen Müllabfuhr';
    case 'temp': return n + r.name + (b.vgl === 'u' ? ' unter ' : ' über ') + b.grad + ' °C';
    case 'fenster': return n + 'Fenster ' + r.name + ' offen';
    case 'luft': return n + 'Luft ' + r.name + ' verbraucht';
    case 'tv': return n + 'Fernseher läuft';
    case 'musik': return n + 'Musik läuft';
    case 'rollozu': return n + 'Rollo ' + r.name + ' unten';
  } return '?';
}
function dannText(a) {
  const r = a.r && RAUM[a.r].name;
  if (a.typ === 'lampe') return 'Lampe ' + r + (a.v ? ' ' + a.v + ' %' : ' aus');
  if (a.typ === 'rollo') return 'Rollo ' + r + (a.z === 1 ? ' runter' : a.z === 0 ? ' hoch' : ' halb');
  if (a.typ === 'fmotor') return 'Fenster ' + r + (a.z ? ' auf' : ' zu');
  if (a.typ === 'luefter') return 'Lüfter ' + r + (a.z ? ' an' : ' aus');
  if (a.typ === 'start') return GER[a.g] + ' starten';
  if (a.typ === 'sagen') return 'Durchsage';
  if (a.typ === 'blink') return 'Lampe ' + r + ' blinkt';
  if (a.typ === 'warten') return a.m + ' Min warten';
  if (a.typ === 'heiz') return 'Heizung ' + r + ' ' + a.grad + ' °C';
  if (a.typ === 'tv') return 'Fernseher ' + (a.z ? 'an' : 'aus');
  if (a.typ === 'musik') return a.v ? 'Musik ' + LAUT.find(l => l[0] === a.v)[1] + ', ' + ORTE.find(o => o[0] === a.ort)[1] : 'Musik aus';
  if (a.typ === 'szene') return 'Szene ' + szName(a.s);
  if (a.typ === 'futter') return a.tier === 'alle' ? 'Alle Tiere füttern' : tierName(a.tier) + ' füttern';
  if (a.typ === 'klappe') return 'Katzenklappe ' + (a.z ? 'entriegeln' : 'verriegeln');
  return 'Kaffee brühen';
}
const regelName = R => R.name || dannText(R.dann[0]) + ' bei „' + wennText(R.wenn) + '“';
function bedWahr(b) {
  const m = tagMin(); let w = false;
  switch (b.typ) {
    case 'dunkel': w = draussenDunkel(); break;
    case 'zwischen': w = b.a <= b.b ? (m >= b.a && m < b.b) : (m >= b.a || m < b.b); break;
    case 'werktag': w = werktag(); break;
    case 'bewegung': w = S.t - S.beweg[b.r] <= 5; break;
    case 'lampean': w = S.lampe[b.r].v > 0; break;
    case 'wach': w = !jemandSchlaeft(); break;
    case 'daheim': w = jemandDaheim(); break;
    case 'napf': w = tierWahl().some(k => (b.tier === 'alle' || b.tier === k) && S.tiere[k].napf < LEER); break;
    case 'tierraus': w = !!(S.tiere[b.tier] && S.tiere[b.tier].raus); break;
    case 'jemand': w = imRaum(b.r).length > 0; break;
    case 'zuhaus': { const p = b.p === 2 ? S.p2 : erste(); w = !!p && !als(p, draussen); break; }
    case 'alleschl': w = jemandDaheim() && wer(() => !draussen() && !schlaeft()).length === 0; break;
    case 'voll': w = b.g === 'sm' ? S.H.sm.st === 'offen' && S.H.sm.fuell >= 60 : S.H[b.g].st === 'voll'; break;
    case 'muell': w = morgenArten().length > 0; break;
    case 'temp': w = b.vgl === 'u' ? S.temp[b.r] < b.grad : S.temp[b.r] > b.grad; break;
    case 'fenster': w = !!S.fen[b.r].auf; break;
    case 'luft': w = !!S.luftS[b.r]; break;
    case 'tv': w = !!S.tv.an; break;
    case 'musik': w = S.musik.v > 0; break;
    case 'rollozu': w = S.rollo[b.r].z === 1; break;
  }
  return b.nicht ? !w : w;
}
function undErgebnis(R) { // von links nach rechts ausgewertet
  let ok = true; const falsch = [];
  R.und.forEach((b, i) => { const w = bedWahr(b); if (!w) falsch.push(undText(b)); ok = i === 0 ? w : b.op === 'ODER' ? ok || w : ok && w; });
  return { ok, falsch };
}
let chef = 'regel'; // Karte oder Schaltplan
let quelle = 'figur'; // wer hat die Bewegung ausgelöst?
let tiefe = 0; // wie viele Szenen gerade ineinander stecken
function szeneStart(id, by, th) {
  const Z = szene(id); if (!Z) return;
  if (tiefe >= 4) { log('block', 'Szene ' + szName(id) + ' gebremst: Szenen starten sich gegenseitig'); return; }
  tiefe++; log('regel', 'Szene ' + szName(id) + ' gestartet');
  try { aktionen(Z, 0, by, th); ereignis(w => w.typ === 'szene' && w.s === id); } finally { tiefe--; }
}
function aktionen(R, ab = 0, by = 'auto', th = themen(R)) {
  for (let i = ab; i < R.dann.length; i++) {
    const a = R.dann[i];
    if (a.typ === 'warten') { S.warte.push({ t: S.t + a.m, id: R.id, sz: !R.wenn, ab: i + 1, by, th, tief: tiefe }); return; }
    if (a.typ === 'start') startGeraet(a.g, by);
    else if (a.typ === 'heiz') setHeiz(a.r, a.grad, by);
    else if (a.typ === 'fmotor') setFenster(a.r, a.z ? 1 : 0, by);
    else if (a.typ === 'luefter') setLuefter(a.r, a.z ? 1 : 0, by);
    else if (a.typ === 'tv') setTv(a.z, by);
    else if (a.typ === 'musik') setMusik(a.v, a.ort, by);
    else if (a.typ === 'szene') szeneStart(a.s, by, th);
    else if (a.typ === 'futter') automat(a.tier, by);
    else if (a.typ === 'klappe') setKlappe(a.z);
    else if (a.typ === 'sagen') durchsage(th);
    else if (a.typ === 'blink') { S.lampe[a.r].blink = { bis: S.t + 10, th }; }
    else if (a.typ === 'lampe') setLampe(a.r, a.v, by);
    else if (a.typ === 'rollo') setRollo(a.r, a.z, by);
    else kaffeeBruehen(by);
  }
}
function ereignis(passt) {
  planEreignis(passt);
  S.regeln.forEach(R => {
    if (!R.an || !passt(R.wenn)) return;
    const e = undErgebnis(R);
    if (e.ok) { R.n = (R.n || 0) + 1; log('regel', regelName(R) + ' → ' + R.dann.map(dannText).join(', ')); aktionen(R); }
    else log('block', regelName(R) + ' – nicht ausgeführt, denn nicht erfüllt: ' + e.falsch.join(', '));
  });
}
function alleDann(R, tief = 0) { return R.dann.flatMap(a => a.typ === 'szene' && tief < 4 ? (szene(a.s) ? alleDann(szene(a.s), tief + 1) : []) : [a]); }
const vertraut = pr => S.regeln.some(R => R.an && alleDann(R).some(pr)) || planAktionen().some(pr);
const lampeAuto = (r, an) => vertraut(a => a.typ === 'lampe' && a.r === r && (an ? a.v > 0 : a.v === 0));

/* ---------- Figur: Schritte ---------- */
const vorne = (...s) => S.f.plan.unshift(...s);
const geh = (r, x) => ({ k: 'geh', fl: RAUM[r].f, x });
const mach = (id, o) => Object.assign({ k: 'mach', id }, o || {});
function aufbau(s) { // „mach“ in Einzelschritte zerlegen
  const A = AKT[s.id], r = A.raum, hier = raumVon(), p = [];
  if (hier !== r) p.push({ k: 'verlassen', r: hier }, geh(r, RAUM[r].sw));
  if (s.id === 'schlafen') p.push({ k: 'rollo', r, z: 1 });
  else if (s.id === 'dusche') p.push({ k: 'rollo', r, z: 1 });
  else if (r !== 'bad' && RAUM[r].win && s.id !== 'umziehen' && !(S.f.nachts)) p.push({ k: 'rollo', r });
  const px = platz(s.id);
  if (A.licht) p.push({ k: 'licht', r, need: A.licht, w: 0 });
  if (RAUM[r].heiz && !S.f.nachts) p.push({ k: 'heizung', r, id: s.id });
  if (s.id === 'tv') p.push(geh(r, px), { k: 'tvknopf', z: 1 });
  p.push(geh(r, px));
  if (s.id === 'schlafen') p.push({ k: 'bettlicht' });
  p.push({ k: 'akt', id: s.id, px, rest: s.dur || (A.dur * (A.dur > 900 ? 1 : .85 + Math.random() * .35)), cmd: s.cmd });
  if (s.id === 'dusche') p.push({ k: 'rollo', r, z: 'tag' }, { k: 'lueften', r });
  if (s.id === 'tv') p.push({ k: 'tvknopf', z: 0 });
  return p;
}
function kaffeeplan() { return [{ k: 'kaffee' }]; }
function befehl(id) {
  if (draussen()) return false;
  if (id === 'tonne' || id === 'hof') { const g = muellGrund(id); if (g) return g; S.f.plan = []; S.f.nachts = false; S.f.plan.push(...(id === 'tonne' ? rausPlan('tonne', { art: morgenArten().filter(a => !S.H.tonne[a].draus), rest: 8 }) : rausPlan('hof', { rest: 90 }))); return true; }
  if (id === 'gassi') { const g = gassiGrund(); if (g) return g; S.f.plan = [...(S.f.outfit === 'tag' ? [] : [mach('umziehen')]), ...rausPlan('gassi', { rest: S.cfg.gassi })]; S.f.nachts = false; return true; }
  if (id === 'fenster' && !WARM.some(r => S.fen[r].auf)) return false;
  const f = S.f; f.plan = []; f.nachts = false; f.dunkel = 0;
  if (id === 'kaffee') f.plan.push(...kaffeeplan());
  else if (id === 'fenster') f.plan.push(...fensterPlan(true));
  else if (id === 'kochen') f.plan.push(mach('kochen', { cmd: 1 }), mach('essen'));
  else if (id === 'dusche') f.plan.push(mach('dusche', { cmd: 1 }), mach('umziehen'));
  else if (id === 'waesche' || id === 'abwasch') { const p = id === 'waesche' ? waeschePlan(true) : abwaschPlan(true); if (!p) { naechstes(); return false; } f.plan.push(...p); }
  else f.plan.push(mach(id, { cmd: 1 }));
}
function handSchalten(r, v) { const f = S.f; if (draussen()) return; if (schlaeft()) f.nachts = false; f.plan = [{ k: 'geh', fl: RAUM[r].f, x: RAUM[r].sw }, { k: 'schalt', r, v, rest: 1 }]; }
function handRollo(r, z) { if (draussen()) return; f0(); S.f.plan = [geh(r, (RAUM[r].win[0] + RAUM[r].win[1]) / 2), { k: 'kurbel', r, z, rest: 4 }]; }
function f0() { S.f.nachts = false; }

function naechstes() {
  const f = S.f, b = f.b, m = tagMin(), T = S.tag, E = proTag(), P = f.plan, buero = zweite() && werktag(); f.nachts = false;
  if (b.blase < 32) return P.push(mach('klo'));
  if (buero && m >= S.cfg.los2 - 10 && m < S.cfg.heim2 - 60 && f.outfit === 'tag') return P.push(...rausPlan('arbeit', { rest: S.cfg.heim2 - m + Math.random() * 20 }));
  if (((m >= bettzeit() || m < 270) && b.energie < 92) || b.energie < 8) {
    const fp = fensterPlan(true); if (fp) return P.push(...fp);
    P.push(mach('zaehne')); if (b.blase < 85) P.push(mach('klo'));
    f.outfit = 'schlaf'; return P.push(mach('schlafen'));
  }
  if (b.satt < 28 || (m > 720 && m < 850 && !E.mittag && b.satt < 78) || (m > 1110 && m < 1260 && !E.abend && b.satt < 78)) {
    if (beimAnderen(() => S.f.plan.some(s => s.id === 'kochen')) && b.satt > 15) return P.push(mach('lesen', { dur: 8 })); // gleich gibt es Essen
    if (m < 1000) E.mittag = 1; else E.abend = 1; if (S.p2 && S.t - (S.topf || -999) < 60) { S.topf = -999; return P.push(mach('essen')); } // es ist noch etwas im Topf
    return P.push(mach('kochen'), mach('essen'));
  }
  if (b.hygiene < 25) return P.push(mach('dusche'), mach('umziehen'));
  if (f.outfit !== 'tag' && m > 300 && m < bettzeit() - 60) return P.push(mach('umziehen'));
  const tp = tierPflicht(m); if (tp) return P.push(...tp);
  if (m > 850 && m < 960 && !E.k2) { E.k2 = 1; return P.push(...kaffeeplan()); }
  const fz = fensterPlan(false); if (fz) return P.push(...fz);
  const lz = lueftPlan(); if (lz) return P.push(...lz);
  const buerozeit = !zweite() && werktag() && m >= 540 && m < 960, hp = hausarbeit(m, T, buerozeit); if (hp && !beimAnderen(() => S.f.plan.some(s => hp.some(q => (q.id && q.id === s.id) || (q.k === 'raus' && s.k === 'raus'))))) return P.push(...hp);
  if (!zweite() && werktag() && m >= 540 && m < 960) return P.push(mach('arbeiten', { dur: Math.min(55, Math.max(10, 965 - m)) }));
  if (m >= 960 && !T.haus) { T.haus = 1; return P.push(mach('aufraeumen', T.robo ? { dur: 15 } : {})); }
  if (f.bart && f.bartL > .95) return P.push(mach('rasieren'));
  if (f.haar !== 'glatze' && f.haarL > .97) return P.push(mach('haare'));
  let frei = ['lesen', 'tv', 'gitarre', 'lesen', 'pflanzen'];
  if (b.energie > 40 && m < 1200) frei.push('sport');
  if (S.hat.dach) frei.push('malen', 'basteln');
  if (tierNah()) frei.push('kuscheln', 'kuscheln');
  if (m > 1140) frei = ['lesen', 'tv', 'tv', 'gitarre', 'lesen'];
  if (S.hat.dach && m > 1140) frei.push('malen', 'basteln');
  if (m > 1140 && tierNah()) frei.push('kuscheln');
  if (S.tv.an) frei = ['tv']; else frei = frei.filter(x => x !== f.letzt); f.letzt = frei[Math.floor(Math.random() * frei.length)];
  P.push(mach(f.letzt));
}
function aufwachen() {
  const f = S.f; f.nachts = false; f.plan = [mach('klo')]; if (!stoert('schlaf')) f.plan.unshift({ k: 'rollo', r: 'schlaf' });
  if (f.b.hygiene < 78) f.plan.push(mach('dusche'));
  f.plan.push(mach('umziehen'), { k: 'lueften', r: 'schlaf' }, ...kaffeeplan(), mach('fruehstueck'), mach('essen')); S.tag.k1 = 1;
  if (!zweite() && S.cfg.auswertung && S.verlauf.length && !S.verlauf[0].gezeigt) { S.verlauf[0].gezeigt = 1; hooks.tag(S.verlauf[0]); }
}

let bewegt = false; // sieht der Melder in diesem Schritt Bewegung?
function gehe(s, dt) {
  const f = S.f; let v = 58 * dt; f.geht += dt; bewegt = true;
  if (f.tr != null) {
    const oben = f.tb || 0, zielTr = s.fl <= oben ? 1 : 0; f.dir = zielTr ? 1 : -1;
    f.tr += (zielTr ? 1 : -1) * dt / 2.4;
    if (f.tr >= 1 && zielTr) { f.tr = null; f.fl = oben; f.x = TREPPE.o; betreten(raumBei(oben, f.x)); }
    else if (f.tr <= 0 && !zielTr) { f.tr = null; f.fl = oben + 1; f.x = TREPPE.u; betreten(raumBei(oben + 1, f.x)); }
    return false;
  }
  const alt = raumVon(), runter = s.fl > f.fl, zx = f.fl === s.fl ? s.x : (runter ? TREPPE.o : TREPPE.u), d = zx - f.x;
  if (Math.abs(d) > .5) f.dir = d > 0 ? 1 : -1;
  if (Math.abs(d) <= v) { f.x = zx; if (f.fl === s.fl) return true; f.tb = runter ? f.fl : f.fl - 1; f.tr = runter ? 1 : 0; return false; }
  f.x += Math.sign(d) * v;
  const nr = raumVon(); if (nr !== alt) betreten(nr);
  return false;
}
function flurLicht() {
  const r = raumVon(); if (!istFlur(r)) return; const L = S.lampe[r]; if (L.v > 0) { L.nutz = 1; if (!L.cr && tagImRaum(r) < .28) { L.cr = 1; gespart(1, 1, 'Flurlicht'); if (S.f.nachts) ziel('nacht1'); } }
}
function betreten(r) {
  if (helligkeit(r) < .2 && Math.random() * 100 < S.cfg.zeh) S.f.zehT = S.t + .8; }

function schritt(dt) {
  const f = S.f, b = f.b;
  if (!f.plan.length) naechstes();
  const s = f.plan[0]; if (!s) return;
  const weg = () => f.plan.shift();
  switch (s.k) {
    case 'mach': weg(); if (AKT[s.id].raum === 'bad' && b.blase > 5 && beimAnderen(badBelegt)) { if (raumVon() === 'bad' || raumVon() === 'flur') vorne({ k: 'anstehen', s, t: s.t || 0 }); else vorne({ k: 'verlassen', r: raumVon() }, geh('flur', 284), { k: 'anstehen', s, t: s.t || 0 }); break; } vorne(...aufbau(s)); break;
    case 'anstehen': // vor der Badtür warten
      if (b.blase <= 5 || !beimAnderen(badBelegt)) { weg(); vorne(s.s); break; }
      s.t += dt; if (Math.random() < .3 * dt) bewegt = true;
      if (s.t > S.cfg.badGeduld && s.t - dt <= S.cfg.badGeduld) panne('badbesetzt'); break;
    case 'geh': if (gehe(s, dt)) weg(); break;
    case 'verlassen': weg();
      if (S.lampe[s.r].v > 0 && !lampeAuto(s.r, false) && !wachIn(s.r).some(p => p !== f)) vorne(geh(s.r, RAUM[s.r].sw), { k: 'schalt', r: s.r, v: 0, rest: 1 });
      break;
    case 'licht': {
      const L = S.lampe[s.r];
      if (stoert(s.r)) weg(); else if (helligkeit(s.r) >= s.need) {
        weg();
        if (L.v > 0) { L.nutz = 1; if (!L.cr && tagImRaum(s.r) < s.need) { L.cr = 1; gespart(1, 2, 'Licht an'); } }
      } else if (lampeAuto(s.r, true) && s.w < 1) { s.w += dt; bewegt = true; }
      else { weg(); vorne(geh(s.r, RAUM[s.r].sw), { k: 'schalt', r: s.r, v: 100, rest: 1 }); }
      break;
    }
    case 'schalt': bewegt = true; s.rest -= dt; if (s.rest <= 0) {
      weg(); if (S.lampe[s.r].v !== s.v) { setLampe(s.r, s.v, 'hand'); if (s.v) S.lampe[s.r].nutz = 1; handgriff('Licht ' + RAUM[s.r].name + (s.v ? ' an' : ' aus') + ' von Hand', true); }
    } break;
    case 'dreh': bewegt = true; s.rest -= dt; if (s.rest <= 0) { weg(); setHeiz(s.r, s.grad, 'hand'); handgriff('Heizung ' + RAUM[s.r].name + (s.grad > 10 ? ' aufgedreht' : ' abgedreht')); } break;
    case 'heizung': weg(); heizCheck(s.r, s.id); break;
    case 'lueften': {
      weg(); const F = S.fen[s.r]; if (F.auf || b.blase < 20 || stoert(s.r) || fensterAuto(s.r, 1)) break; const x = fensterX(s.r);
      if (raumVon() !== s.r || stoert(s.r)) break;
      vorne(geh(s.r, x), { k: 'fenster', r: s.r, z: 1, rest: 1 });
      if (S.heiz[s.r].soll > 10 && aussen() < 16 && !heizBeiFenster(s.r, 1)) { F.vor = S.heiz[s.r].soll; vorne(geh(s.r, RAUM[s.r].heiz), { k: 'dreh', r: s.r, grad: 5, rest: 1 }); }
      break;
    }
    case 'fenster': bewegt = true; s.rest -= dt; if (s.rest <= 0) { weg(); setFenster(s.r, s.z, 'hand'); if (s.z) S.tag.lHand = 1; const F = S.fen[s.r];
      if (!s.z && F.vor) { const g = F.vor; F.vor = 0; if (!heizBeiFenster(s.r, 0)) vorne(geh(s.r, RAUM[s.r].heiz), { k: 'dreh', r: s.r, grad: g, rest: 1 }); } } break;
    case 'tvknopf': weg();
      if (s.z) { if (S.tv.an) { if (S.tv.by === 'auto') gespart(1, 3, 'Fernseher läuft schon'); } else { setTv(1, 'hand'); if (!S.hat.tv) handgriff('Fernbedienung gesucht'); } }
      else if (S.tv.an && !beimAnderen(() => aktId() === 'tv') && !(S.hat.tv && vertraut(a => a.typ === 'tv' && !a.z))) setTv(0, 'hand'); break;
    case 'bettlicht': weg();
      if (S.lampe.schlaf.v > 0 && !lampeAuto('schlaf', false) && !wachIn('schlaf').some(p => p !== f)) vorne({ k: 'schalt', r: 'schlaf', v: 0, rest: 1 }); break;
    case 'rollo': {
      weg(); const R = S.rollo[s.r], tag = !draussenDunkel(), z = s.z === 'tag' || s.z == null ? (tag ? 0 : 1) : s.z;
      if (s.z === 'tag' && !tag) break;
      const passt = z === 1 ? R.z === 1 : R.z < 1, key = s.r + z;
      if (passt) { if (R.by === 'auto' && !S.tag.rc[key]) { S.tag.rc[key] = 1; gespart(4, 5, 'Rollo'); ziel('rollo1'); } }
      else {
        const m = tagMin(), so = sonne(), frisch = Math.abs(m - (z ? so.unter : so.auf)) < 50;
        if (frisch && s.z == null && vertraut(a => a.typ === 'rollo' && a.r === s.r && (z ? a.z === 1 : a.z < 1))) break;
        const w = RAUM[s.r].win; vorne(geh(s.r, (w[0] + w[1]) / 2), { k: 'kurbel', r: s.r, z, rest: 4 });
      } break;
    }
    case 'kurbel': bewegt = true; s.rest -= dt; if (s.rest <= 0) { weg(); if (S.rollo[s.r].z !== s.z) { setRollo(s.r, s.z, 'hand'); handgriff('Rollo ' + RAUM[s.r].name + (s.z ? ' runter' : ' hoch') + ' von Hand'); } } break;
    case 'kaffee': weg(); {
      const p = aufbau(mach('kaffeekochen')); p.pop(); p.push({ k: 'tasse' }); vorne(...p); } break;
    case 'tasse': {
      const K = S.kaffee;
      if (K.st === 'laeuft') { bewegt = true; break; }
      weg();
      if (K.st === 'fertig' && S.t - K.t <= 90) {
        if (K.by === 'auto') { gespart(10, 8, 'Kaffee fertig'); ziel('kaffee1'); }
        K.n = (K.n || 0) + 1; if (K.n >= leute().length) K.st = 'leer'; const px = platz('kaffeetrinken'); vorne(geh('kueche', px), { k: 'akt', id: 'kaffeetrinken', px, rest: 10 });
      } else {
        if (K.st === 'fertig' && K.by === 'auto' && !K.n) panne('kaltkaffee');
        K.st = 'leer'; const px = platz('kaffeetrinken'); vorne({ k: 'akt', id: 'kaffeekochen', rest: 10 }, geh('kueche', px), { k: 'akt', id: 'kaffeetrinken', px, rest: 10 });
      } break;
    }
    case 'akt': taetig(s, dt, weg); break;
    case 'tuer': bewegt = true; s.rest -= dt; if (s.rest <= 0) { weg(); tuerAuf(); } break;
    case 'raus': s.rest -= dt; b.blase = Math.max(b.blase, 25); b.satt = Math.max(b.satt, 12); if (s.rest <= 0) { weg(); f.fl = 1; f.x = TUER; f.tr = null; f.heimT = s.was !== 'tonne' && s.was !== 'rein' ? S.t : 0; zurueck(s); } break;
    default: weg();
  }
}
function taetig(s, dt, weg) {
  const f = S.f, b = f.b, A = AKT[s.id], r = A.raum, hell = helligkeit(r);
  f.wedel = 0;
  if (!A.still) bewegt = true;
  else if (A.still === 1 && s.id !== 'schlafen' && s.id !== 'klo' && Math.random() < .08 * dt) bewegt = true;
  if (S.lampe[r].v > 0 && s.id !== 'schlafen') S.lampe[r].nutz = 1;
  if (s.id === 'schlafen') return schlaf(s, dt);
  if (A.licht && hell < A.licht && !stoert(r)) { // plötzlich zu dunkel
    f.dunkel += dt; if (f.dunkel > .5) { f.wedel = 1; if (A.still !== 2) bewegt = true; }
    if (f.dunkel > 2.5) { f.dunkel = 0; f.wedel = 0; vorne(geh(r, RAUM[r].sw), { k: 'schalt', r, v: 100, rest: 1 }, geh(r, s.px || A.x)); }
    return;
  }
  f.dunkel = 0;
  if (b.blase < 14 && s.id !== 'klo' && s.id !== 'dusche') { weg(); vorne(mach('klo'), mach(s.id, { dur: s.rest, cmd: s.cmd })); return; }
  s.rest -= dt; const g = (k, v) => b[k] = clamp(b[k] + v * dt, 0, 100);
  if (s.id === 'tv' && !S.tv.an) { weg(); return; } // jemand hat ihn ausgeschaltet
  if (A.frei) {
    const film = s.id === 'tv' && tageslicht() < .4 && S.rollo.wohn.z === 1 && (S.lampe.wohn.v === 10 || S.lampe.wohn.v === 40), mus = s.id !== 'tv' && s.id !== 'gitarre' && S.musik.v <= 50 && hoerbar(r);
    if (film) { S.film += dt; if (S.film > 30) ziel('film'); } else if (s.id === 'tv') S.film = 0;
    if (mus && S.musik.by === 'auto' && !S.tag.rc.musik) { S.tag.rc.musik = 1; gespart(1, 5, 'Musik läuft'); }
    S.tag.frei += dt; plus(dt * .07 * (.5 + b.laune / 100) * (s.cmd ? .5 : 1) * (film ? 1.5 : mus ? 1.2 : 1)); g('laune', film || mus ? .24 : .16);
  }
  switch (s.id) {
    case 'klo': g('blase', 25); break;
    case 'dusche': g('hygiene', 9); g('laune', .5); f.outfit = 'tuch'; break;
    case 'zaehne': g('hygiene', 1.5); break;
    case 'kuscheln': g('laune', .35); lockeAn(); break;
    case 'essen': g('satt', 4.4); g('laune', .3); break;
    case 'kaffeetrinken': g('energie', .5); g('blase', -1.4); g('laune', .5); break;
    case 'arbeiten': g('laune', -.03); break;
    case 'sport': g('hygiene', -.6); g('energie', -.15); g('laune', .15); break;
    case 'kochen': g('hygiene', -.1); break;
  }
  if (s.rest > 0) return;
  weg();
  erledigt(s.id);
  if (s.id === 'umziehen') f.outfit = 'tag';
  if (s.id === 'rasieren') f.bartL = 0;
  if (s.id === 'haare') f.haarL = .12;
  const m = tagMin(); if (s.id === 'essen' && m > 1080) b.blase = clamp(b.blase - 10, 0, 100);
  if (s.id === 'kochen') S.topf = S.t;
  if (A.frei && m > 1170 && !proTag().tee && Math.random() < .5) { proTag().tee = 1; f.tee = 28; }
}
function schlaf(s, dt) {
  const f = S.f, b = f.b, m = tagMin(), L = S.lampe.schlaf;
  b.energie = clamp(b.energie + .2 * dt * (L.v >= 40 ? .3 : 1), 0, 100);
  if (Math.random() * 100 < S.cfg.drehen * dt / 60) bewegt = true;
  s.lampe = L.v > 0 ? (s.lampe || 0) + dt : 0;
  if (s.lampe > 12) { s.lampe = 0; return vorne(geh('schlaf', RAUM.schlaf.sw), { k: 'schalt', r: 'schlaf', v: 0, rest: 1 }, geh('schlaf', AKT.schlafen.x)); }
  const W = weckzeit(); if (s.ab == null) s.ab = m;
  if (m >= W && m < 1200) {
    if (s.ab >= W && s.ab < 1200) { if (b.energie >= 90) { if (m < W + 180) return aufwachen(); f.plan = []; return; } }
    else if (werktag() || b.energie >= 99 || m > W + 120) return aufwachen();
  }
  if (b.blase < 16) { f.nachts = true; f.plan = [mach('klo'), mach('schlafen')]; }
}

const letzteQ = {}; // wer hat zuletzt welchen Melder ausgelöst?
function bewegung(r, q) { if (TIERE[q] && S.hat.immun) return; letzteQ[r] = { q, t: S.t }; const alt = S.beweg[r]; S.beweg[r] = S.t; if (hatRaum('melder', r) && S.t - alt > 1) { quelle = q; ereignis(w => w.typ === 'bew' && w.r === r); quelle = 'figur'; } }

/* ---------- Klima, Fenster, Medien ---------- */
function aussen(m = tagMin()) { // Außentemperatur nach Jahres- und Tageszeit
  return S.cfg.klima - 11 * Math.sin((tagNr() / 60) * 2 * Math.PI) + 4 * Math.sin((m - 540) / 1440 * 2 * Math.PI);
}
const fensterX = r => (RAUM[r].win[0] + RAUM[r].win[1]) / 2;
const heizt = r => clamp((S.heiz[r].soll - S.temp[r]) * .8, 0, 1);
const wunschTemp = id => id === 'schlafen' ? S.cfg.tSchlaf : id === 'dusche' ? S.cfg.tBad : S.cfg.tWohn;
const hoerbar = r => S.musik.v > 0 && (S.musik.ort === 'haus' || S.musik.ort === r || (S.musik.ort === 'folgt' && imRaum(r).length > 0));
const badBelegt = () => S.f.plan.some(s => s.k === 'akt' && AKT[s.id].raum === 'bad');
const heizBeiFenster = (r, z) => planHeiztBeiFenster(r) || S.regeln.some(R => R.an && R.wenn.typ === 'fenster' && R.wenn.r === r && R.wenn.z === z && alleDann(R).some(a => a.typ === 'heiz' && a.r === r));
function setHeiz(r, grad, by) { const H = S.heiz[r]; if (H.soll === grad && by !== 'auto') return; H.soll = grad; H.by = by; }
const fensterAuto = (r, z) => !!S.hat['fmotor_' + r] && vertraut(a => a.typ === 'fmotor' && a.r === r && !!a.z === !!z); // erledigt das eine Regel?
function setLuefter(r, z, by) { const L = S.lueft[r]; if (L.an === z) return; L.an = z; L.by = by; L.t = S.t; L.gut = 0; if (z) L.von = S.luftQ[r]; else if (by === 'auto' && L.von >= 40 && S.luftQ[r] <= L.von / 2) gespart(2, 4, 'Gut gelüftet'); }
function lueftPlan() { // jemand hat gehört, dass die Luft schlecht ist
  const H = S.H; if (!H.weiss.luft) return null; H.weiss.luft = null; const r = WARM.find(r => S.luftS[r] && !S.fen[r].auf && !stoert(r) && !fensterAuto(r, 1)); if (!r) return null;
  gespart(2, 4, 'Ans Lüften erinnert'); const hier = raumVon(), p = []; if (hier !== r && hier !== 'flur') p.push({ k: 'verlassen', r: hier }); p.push(geh(r, fensterX(r)), { k: 'lueften', r }); return p;
}
function tickLuft(dt) { // 0 = frisch, 100 = zum Schneiden
  const c = S.cfg, W = S.H.wm.st, D = S.H.tr.st, plus = {}; LUFTRAUM.forEach(r => plus[r] = 0);
  jeder(() => { const r = raumVon(), id = aktId(); if (plus[r] == null || r === 'keller') return; plus[r] += id === 'schlafen' ? .15 : .1; plus[r] += { dusche: 3, kochen: 1.7, fruehstueck: .8, arbeiten: .16, malen: 1.1, basteln: .7, sport: .5 }[id] || 0; });
  plus.keller = !S.hat.keller ? 0 : .03 + (D === 'laeuft' ? .6 : 0) + (W === 'laeuft' ? .18 : 0) + (W === 'fertig' ? .22 : 0);
  LUFTRAUM.forEach(r => {
    const F = S.fen[r], L = S.lueft[r], alt = S.luftS[r]; let q = S.luftQ[r]; q += dt * (plus[r] * c.luftTempo / 100 - q * (.0012 + (F && F.auf ? .1 : 0) + (L && L.an ? .055 : 0))); S.luftQ[r] = q = clamp(q, 0, 100);
    const neuS = alt ? (q > c.luftAb * .4 ? 1 : 0) : q >= c.luftAb ? 1 : 0;
    if (neuS !== alt) { S.luftS[r] = neuS; S.schlechtSeit = Object.assign({}, S.schlechtSeit, { [r]: S.t }); if (S.hat['luft_' + r]) ereignis(w => w.typ === 'luft' && w.r === r && !!w.z === !!neuS); }
    if (L && L.an) { L.gut = q < c.luftAb * .35 ? L.gut + dt : 0; if (L.gut > 240) { L.gut = -1200; panne('dauerluefter'); } }
  });
  if ((S.hat.luft_keller || S.hat.luefter_keller) && S.luftS.keller) { if (S.H.tr.st === 'laeuft') S.H.tr.t += dt * .3; const s = (S.schlechtSeit || {}).keller || S.t; if (!S.lueft.keller.an && S.t - s > 360) { S.schlechtSeit.keller = S.t + 1080; panne('tropfstein'); } }
  jeder(f => { const r = raumVon(); if (LUEFTER.includes(r) && S.luftS[r] && (S.hat['luft_' + r] || S.hat['luefter_' + r])) f.b.laune = clamp(f.b.laune - dt * .03, 0, 100); });
  const leer = !jemandDaheim(); ['wohn', 'kueche'].forEach(r => { const F = S.fen[r]; if (F.auf && F.by === 'auto' && leer) { F.leer = (F.leer || 0) + dt; if (F.leer > 30) { F.leer = -1200; panne('offenetuer'); } } else F.leer = 0; });
}
function setFenster(r, z, by) {
  const F = S.fen[r]; if (F.auf === z) return; F.auf = z; F.pf = 0;
  if (z) { F.by = by || 'hand'; F.von = S.luftQ[r]; if (by !== 'hand') F.vor = 0;
    if (by === 'auto') { S.tag.lAuto = 1; if (r === 'bad' && aussen() < 18) wer(() => aktId() === 'dusche').forEach(p => als(p, () => { if (panne('eisdusche')) p.b.laune = clamp(p.b.laune - 4, 0, 100); })); if (r === 'schlaf' && aussen() < 10) aufwecken('nordpol', 5); } }
  else if (by === 'auto' && F.von >= 40 && S.luftQ[r] <= F.von / 2) gespart(4, 5, 'Gut gelüftet');
  if (z) { F.t = S.t; F.zu = S.t + 12 + Math.random() * 10 + (Math.random() * 100 < S.cfg.fensterVergessen ? 90 + Math.random() * 90 : 0); }
  else { if (S.H.weiss.fenster === 'm' && by === 'hand') { gespart(3, 5, 'Ans Fenster gedacht'); } if (!WARM.some(q => S.fen[q].auf)) S.H.weiss.fenster = null; if (!F.verheizt && S.hat['therm_' + r] && ++S.luft >= 3) ziel('luft3'); if (F.verheizt) S.luft = 0; F.verheizt = 0; }
  if (S.hat.kontakt) ereignis(w => w.typ === 'fenster' && w.r === r && w.z === z);
}
function fensterPlan(alle) {
  const w = S.H.weiss.fenster, r = WARM.find(r => S.fen[r].auf && !(S.fen[r].by === 'auto' && fensterAuto(r, 0)) && (alle || w || S.t >= S.fen[r].zu)); if (!r) return null;
  const hier = raumVon(), p = []; if (hier !== r && hier !== 'flur') p.push({ k: 'verlassen', r: hier }); p.push(geh(r, fensterX(r)), { k: 'fenster', r, z: 0, rest: 1 }); return p;
}
function setTv(z, by) {
  const T = S.tv; if (!!T.an === !!z) return; T.an = z ? 1 : 0; T.by = by; T.t = S.t; T.leer = 0;
  if (!z && by === 'auto') jeder(() => { if (aktId() === 'tv') panne(zweite() ? 'serie' : 'cliffhanger'); });
  if (S.hat.tv) ereignis(w => w.typ === 'tv' && w.z === (z ? 1 : 0));
}
function setMusik(v, ort, by) { const M = S.musik; M.v = v; M.ort = ort; M.by = by; M.t = S.t; }
function heizCheck(r, id) {
  const eigen = id !== 'schlafen' && id !== 'dusche' && zweite(), T = S.temp[r], w = wunschTemp(id) + (eigen ? S.cfg.tPartner : 0), H = S.heiz[r], F = S.fen[r]; if (F.auf) return;
  if (id === 'dusche' && T < 17.5 && panne('eisbad')) S.f.b.laune = clamp(S.f.b.laune - 3, 0, 100);
  const regel = vertraut(a => a.typ === 'heiz' && a.r === r), dreh = g => vorne(geh(r, RAUM[r].heiz), { k: 'dreh', r, grad: g, rest: 1 }), auf = S.hat['therm_' + r] ? w : 23;
  if (T < w - 1.8 && H.soll < w - .5) { if (!regel || T < w - 5 || (eigen && H.by === 'auto' && panne('heizstreit'))) dreh(auf); }
  else if (T > w + 3.6 && H.soll > w + 1) { if (!regel || T > w + 7) dreh(S.hat['therm_' + r] ? w : 5); }
  else if (H.by === 'auto' && aussen() < 15 && Math.abs(T - w) < 2 && !S.tag.rc['h' + r]) { S.tag.rc['h' + r] = 1; gespart(2, 5, 'Angenehm warm'); ziel('warm1'); }
}
function tickWohnen(dt) {
  const A = aussen(), hell = tageslicht();
  WARM.forEach(r => {
    const F = S.fen[r], alt = S.temp[r], k = F.auf ? 1 / 190 : 1 / 600, sonneR = hell * (1 - .85 * S.rollo[r].p) * 5 / 600;
    const neuT = alt + dt * ((A - alt) * k + heizt(r) * .058 * S.cfg.heizkraft / 100 + sonneR + 2 / 600); S.temp[r] = neuT;
    if (F.auf && S.heiz[r].soll >= 15 && heizt(r) > .3 && aussen() < 16) { F.verheizt = 1; if ((S.heiz[r].by === 'auto' || F.by === 'auto') && S.t - F.t > 8 && !F.pf) { F.pf = 1; panne('fensterheiz'); } }
    if (S.hat['therm_' + r]) ereignis(w => w.typ === 'temp' && w.r === r && (w.vgl === 'u' ? alt >= w.grad && neuT < w.grad : alt <= w.grad && neuT > w.grad));
  });
  jeder(f => { const b = f.b, sl = schlaeft(), hier = raumVon(); if (draussen()) return;
  if (S.temp[hier] != null) {
    const T = S.temp[hier];
    if (sl) { if (T > 21.5 && S.heiz.schlaf.by === 'auto' && S.heiz.schlaf.soll > 21 && A < 16) { if (panne('sauna')) b.energie = clamp(b.energie - 5, 0, 100); } }
    else if (T < 17.5 || T > 27) b.laune = clamp(b.laune - dt * .025, 0, 100);
  }
  if (!sl && S.musik.v && S.musik.v <= 50 && hoerbar(hier)) b.laune = clamp(b.laune + dt * .012, 0, 100); });
  if (S.musik.v >= 50 && S.musik.by === 'auto' && (hoerbar('schlaf') || S.musik.v >= 90)) aufwecken('schlager', 6);
  if (S.tv.an) { if (S.musik.v && hoerbar('wohn') && tut('tv')) panne('kakofonie');
    if (imRaum('wohn').length) S.tv.leer = 0; else { S.tv.leer += dt; if (S.tv.leer > 60 && S.tv.leer - dt <= 60) panne('tvleer'); } }
}

/* ---------- Haushalt ---------- */
const abholArten = tag => Object.keys(TONNEN).filter(a => S.cfg.abhol[a] === tag);
const morgenArten = () => abholArten((wochentag() + 1) % 7);
function themen(R) { // worum geht es in dieser Regel?
  const t = []; if (!R.wenn) return t;
  if ((R.wenn.typ === 'fenster' && R.wenn.z) || R.und.some(b => b.typ === 'fenster' && !b.nicht)) t.push('fenster'); if ((R.wenn.typ === 'luft' && R.wenn.z) || R.und.some(b => b.typ === 'luft' && !b.nicht)) t.push('luft'); if (R.wenn.typ === 'fertig' || R.wenn.typ === 'watt') t.push(R.wenn.g);
  if (R.wenn.typ === 'muell' || R.und.some(b => b.typ === 'muell' && !b.nicht)) t.push('muell'); return t;
}
const meldetAuto = th => planMeldet(th) || S.regeln.some(R => R.an && themen(R).includes(th) && alleDann(R).some(a => a.typ === 'sagen' || a.typ === 'blink'));
const startAuto = g => vertraut(a => a.typ === 'start' && a.g === g);
const themaText = th => th.map(x => x === 'fenster' ? 'Fenster offen: ' + (WARM.filter(r => S.fen[r].auf).map(r => RAUM[r].name).join(', ') || 'keins mehr') : x === 'luft' ? 'Bitte lüften: ' + (LUFTRAUM.filter(r => S.luftS[r]).map(r => RAUM[r].name).join(', ') || 'schon erledigt') : x === 'muell' ? 'Morgen Müllabfuhr: ' + morgenArten().map(a => TONNEN[a][0]).join(', ') : GER[x] + ' ist fertig').join('. ') || 'Achtung, eine Regel wurde ausgeführt';
function gehoert(th) { th.forEach(x => S.H.weiss[x] = 'm'); }
function durchsage(th) {
  if (!jemandDaheim()) { panne('leerhaus'); return; }
  hooks.sage(themaText(th));
  aufwecken('durchsage', 5); if (wer(() => !draussen() && !schlaeft()).length) gehoert(th);
}
const DAUER = { wm: 90, tr: 70, sm: 110, robo: 60 };
function verbrauch(g) { // Watt
  const G = S.H[g], e = S.t - G.t; if (G.st !== 'laeuft') return 1;
  if (g === 'wm') return e < 25 ? 2000 : e < 35 ? 150 : e < 41 ? 4 : e < 75 ? 200 : 500;
  if (g === 'tr') return e < 60 ? 900 : 60;
  return e < 40 ? 1800 : e < 90 ? 90 : 3;
}
function startGeraet(g, by) {
  const H = S.H, G = H[g]; const nein = t => { log('block', GER[g] + ' startet nicht: ' + t); return false; };
  if (G.st === 'laeuft') return nein('läuft schon');
  if (g === 'robo') { if (G.st === 'klemmt') return nein('klemmt noch fest'); G.st = 'laeuft'; G.t = S.t; G.by = by; G.vor = H.staub; G.socke = H.korb >= 50 && Math.random() * 100 < S.cfg.socke; return true; }
  if (g === 'sm') { if (G.st === 'fertig') return nein('noch nicht ausgeräumt'); if (G.fuell < 5) return nein('sie ist leer'); if (by === 'auto') { if (G.fuell < 35) panne('halbleer'); else gespart(2, 4, 'Spülmaschine'); } }
  else { if (G.st !== 'voll') return nein(G.st === 'fertig' ? 'noch nicht ausgeräumt' : 'nicht beladen'); if (by === 'auto') gespart(2, 4, GER[g]); }
  G.st = 'laeuft'; G.t = S.t; G.by = by; H.weiss[g] = null;
  H.schau[g] = S.t + (meldetAuto(g) ? DAUER[g] + 420 : 60 + Math.random() * 150); return true;
}
function vonHand(g) { if (startGeraet(g, 'hand')) handgriff(GER[g] + ' von Hand gestartet'); }
function beladen(g) { if (S.hat[g] && startAuto(g)) { S.H[g].seit = S.t; ereignis(w => w.typ === 'beladen' && w.g === g); } else vonHand(g); }
function waeschePlan(cmd) {
  const H = S.H, w = H.weiss, m = tagMin();
  if (!S.hat.keller) return H.korb >= (cmd ? 15 : 60) && m >= (werktag() && !cmd ? 960 : 540) && m < 1140 ? rausPlan('salon', { rest: 120 }) : null;
  if (w.tr && H.tr.st !== 'leer' && H.tr.st !== 'voll') return [mach('falten')];
  if (w.wm && H.wm.st !== 'leer' && H.wm.st !== 'voll' && H.tr.st === 'leer') return [mach('umladen')];
  for (const g of ['tr', 'wm']) {
    const G = H[g]; if ((G.st === 'laeuft' || G.st === 'fertig') && !w[g] && (cmd || S.t >= (H.schau[g] || 0))) return [mach('schauen', { g })];
    if (G.st === 'voll' && (cmd || S.t - (G.seit || 0) > 1440)) return [mach('schauen', { g })];
  }
  if (H.korb >= (cmd ? 15 : 60) && H.wm.st === 'leer' && (cmd || m < 1140)) return [mach('waschladen')];
  return null;
}
function abwaschPlan(cmd) {
  const H = S.H; if (!S.hat.sm) return H.geschirr >= (cmd ? 5 : 45) ? [mach('spuelen')] : null;
  if (H.sm.st !== 'offen') return (H.weiss.sm || (H.sm.st === 'fertig' && (cmd || H.geschirr >= 40))) ? [mach('ausraeumen')] : null;
  if (H.geschirr >= (cmd ? 5 : 30) && H.sm.fuell < 95) return [mach('einraeumen')];
  if (H.sm.fuell >= 60 && S.t - (H.sm.seit || 0) > 1440) { H.sm.seit = S.t; return [mach('einraeumen', { hand: 1 })]; }
  return null;
}
function rausPlan(was, o) {
  const p = [], hier = raumVon(); if (hier !== 'wohn') p.push({ k: 'verlassen', r: hier });
  p.push(geh('wohn', TUER), { k: 'verlassen', r: 'wohn' }, geh('wohn', TUER), Object.assign({ k: 'raus', was }, o)); return p;
}
const altDraus = a => S.H.tonne[a].draus && S.t - S.H.tonne[a].draus > 600; // steht seit gestern draußen
function hausarbeit(m, T, arbeit) {
  const H = S.H, w = H.weiss; if (S.t < H.ab) return null;
  const offen = morgenArten().filter(a => !H.tonne[a].draus);
  if (offen.length && m >= 1020 && w.muell) return rausPlan('tonne', { art: offen, rest: 8, gut: 1 });
  if (offen.length && m >= 1140 && m < 1330 && !T.tonne && !(S.hat.muell && meldetAuto('muell'))) {
    T.tonne = 1; if (Math.random() * 100 >= S.cfg.vergessen) {
      const andere = Object.keys(TONNEN).filter(a => !offen.includes(a) && !H.tonne[a].draus);
      return rausPlan('tonne', { art: Math.random() < .15 && andere.length ? [andere[0]] : offen, rest: 8 });
    }
  }
  if (arbeit) return (w.wm || w.tr) ? waeschePlan() : null;
  if (H.robo.st === 'klemmt') return [mach('befreien')];
  if (m >= 960 && Object.keys(TONNEN).some(altDraus)) return rausPlan('rein', { rest: 5 });
  if (m > 1290) return null;
  return waeschePlan() || abwaschPlan() || (H.staub >= (S.hat.robo && startAuto('robo') ? 92 : 60) ? [mach('saugen')] : null);
}
function muellGrund(id) { // warum es gerade nicht geht, sonst leer
  const m = tagMin();
  if (id === 'tonne') { const mo = morgenArten(); return !mo.length ? 'Morgen wird keine Tonne geleert' : mo.every(a => S.H.tonne[a].draus) ? 'Die Tonne steht schon draußen' : m < 720 ? 'Das geht am Tag vor der Abholung ab 12 Uhr' : ''; }
  return m < 480 || m > 1080 ? 'Der Wertstoffhof hat von 8 bis 18 Uhr offen' : Object.values(S.H.tonne).every(o => o.v < 20) ? 'Dafür ist noch zu wenig Müll da' : '';
}
function zurueck(s) { // kommt von draußen wieder rein
  const H = S.H, T = S.tag;
  if (s.was === 'hof') { Object.keys(TONNEN).forEach(a => H.tonne[a].v = 0); handgriff('Müll selbst zum Wertstoffhof gebracht'); S.f.b.laune = clamp(S.f.b.laune - 4, 0, 100); }
  if (s.was === 'salon') { H.korb = 0; handgriff('Zwei Stunden im Waschsalon'); S.f.b.laune = clamp(S.f.b.laune - 4, 0, 100); }
  if (s.was === 'tonne') { s.art.forEach(a => H.tonne[a].draus = S.t); T.aufg++; if (s.gut) gespart(3, 8, 'An die Tonne erinnert'); else handgriff('Selbst an die Tonne gedacht'); H.weiss.muell = null; }
  if (s.was === 'gassi') gassiFertig();
  if (s.was === 'rein') Object.keys(TONNEN).forEach(a => { if (altDraus(a)) H.tonne[a].draus = 0; });
}
function erledigt(id) {
  const H = S.H, W = H.wm, D = H.tr, T = S.tag, ramp = haushaltTempo(), c = S.cfg, ankunft = g => { const gut = H.weiss[g] === 'm'; H.weiss[g] = null; if (gut) { gespart(8, 6, 'Bescheid gewusst'); if (g !== 'sm') ziel('melde1'); } };
  const zuFrueh = g => { if (H[g].st !== 'laeuft') return false; if (H.weiss[g] === 'm') panne('zufrueh'); H.weiss[g] = null; H.schau[g] = S.t + 60; return true; };
  if (S.hat.keller && AKT[id].raum === 'keller') { if (D.st === 'fertig' && id !== 'falten' && !H.weiss.tr) H.weiss.tr = 's'; }
  switch (id) {
    case 'umziehen': H.korb = clamp(H.korb + c.waescheTag * .55 * ramp, 0, 100); break;
    case 'dusche': H.korb = clamp(H.korb + c.waescheTag * .45 * ramp, 0, 100); break;
    case 'sport': H.korb = clamp(H.korb + c.waescheTag * .2 * ramp, 0, 100); break;
    case 'essen': H.geschirr = clamp(H.geschirr + c.geschirrTag / 3 * ramp, 0, 100); break;
    case 'waschladen': if (W.st === 'leer') { H.korb = 0; W.st = 'voll'; T.aufg++; beladen('wm'); } break;
    case 'umladen': if (zuFrueh('wm')) break; if (W.st !== 'fertig' || D.st !== 'leer') break;
      if (S.t - W.t > 240) { panne('muff'); H.frisch = 0; H.weiss.wm = null; W.st = 'voll'; beladen('wm'); break; }
      ankunft('wm'); W.st = 'leer'; D.st = 'voll'; T.aufg++; beladen('tr'); break;
    case 'falten': if (zuFrueh('tr')) break; if (D.st !== 'fertig') break; ankunft('tr'); D.st = 'leer'; T.aufg++; if (++H.frisch >= 3) ziel('frisch3'); break;
    case 'schauen': ['tr', 'wm'].forEach(g => { const G = H[g];
      if (G.st === 'voll') vonHand(g); else if (G.st === 'laeuft') { H.schau[g] = S.t + 45 + Math.random() * 60; handgriff(GER[g] + ' läuft noch, umsonst nachgesehen'); } else if (G.st === 'fertig' && !H.weiss[g]) { H.weiss[g] = 's'; handgriff('Selbst nach der Maschine gesehen'); } }); break;
    case 'fuettern': tierWahl().forEach(k => { if (S.tiere[k].napf < 60) S.tiere[k].napf = 100; }); S.tag.fHand = 1; handgriff('Tiere von Hand gefüttert'); break;
    case 'spuelen': H.geschirr = 0; handgriff('Abwasch von Hand'); break;
    case 'einraeumen': H.sm.fuell = clamp(H.sm.fuell + H.geschirr, 0, 100); H.geschirr = 0; T.aufg++; if (H.sm.st === 'offen' && H.sm.fuell >= 60) { if (S.t - (H.sm.seit || 0) < 5) vonHand('sm'); else beladen('sm'); } break;
    case 'ausraeumen': if (zuFrueh('sm')) break; ankunft('sm'); H.sm.st = 'offen'; H.sm.fuell = 0; T.aufg++; break;
    case 'saugen': H.staub = 0; handgriff('Staub gesaugt'); break;
    case 'befreien': H.robo.st = 'dock'; handgriff('Roboter von der Socke befreit'); break;
  }
}
const haushaltTempo = () => S.t < S.H.ab ? 0 : Math.min(1, .35 + (S.t - S.H.ab) / 1440 * .1); // fängt langsam an
function roboOrt() { // Position je Etage
  const e = S.t - S.H.robo.t, f = e < 30 ? 1 : 0, p = (e * 58) % 840, x = 30 + (p < 420 ? p : 840 - p); return { f, x, dir: p < 420 ? 1 : -1, raum: raumBei(f, x) };
}
function tickHaus(dt, quer) {
  const H = S.H, c = S.cfg, tag = dt / 1440, ramp = haushaltTempo(), sl = jemandSchlaeft(), laune = v => leute().forEach(p => p.b.laune = clamp(p.b.laune - v, 0, 100));
  H.staub = clamp(H.staub + c.staubTag * ramp * tag, 0, 100);
  Object.keys(TONNEN).forEach(a => { const o = H.tonne[a], v = o.v; o.v = clamp(v + c.muellTag * ramp * tag, 0, 100); if (o.v >= 100 && v < 100) panne('ueberquillt'); if (o.v >= 100) laune(dt * .01); });
  if (H.staub > 60) laune(dt * .008); if (H.geschirr > 75) laune(dt * .008);
  ['wm', 'tr', 'sm'].forEach(g => {
    const G = H[g], alt = H.w[g] == null ? 1 : H.w[g];
    if (G.st === 'laeuft' && S.t - G.t >= DAUER[g]) { G.st = 'fertig'; G.t = S.t; if (S.hat[g]) ereignis(w => w.typ === 'fertig' && w.g === g); }
    const jetzt = verbrauch(g); H.w[g] = jetzt;
    if (S.hat.mess && jetzt < alt) ereignis(w => w.typ === 'watt' && w.g === g && alt >= w.w && jetzt < w.w);
  });
  if (sl && H.wm.st === 'laeuft' && H.wm.by === 'auto' && S.t - H.wm.t > 76 && S.t - H.wm.t < 77) aufwecken('schleuder', 6);
  const R = H.robo; if (R.st === 'laeuft') {
    const e = S.t - R.t; H.staub = clamp(H.staub - dt * (S.tiere.katze && S.tiere.katze.robo ? .42 : .85), 0, 100); bewegung(roboOrt().raum, 'robo');
    if (sl) aufwecken('robonacht', 6);
    if (R.socke && e > 14) { R.st = 'klemmt'; R.x = roboOrt().x; panne('socke'); }
    else if (e >= DAUER.robo) { R.st = 'dock'; S.tag.robo = 1; if (R.by === 'auto' && R.vor >= 15) { gespart(35, 12, 'Staub gesaugt'); ziel('robo1'); } }
  }
  RAEUME.forEach(r => { const B = S.lampe[r].blink; if (!B) return; if (S.t > B.bis) S.lampe[r].blink = null; else if (wachIn(r).length) { gehoert(B.th); S.lampe[r].blink = null; if (B.th.length) hooks.sage(themaText(B.th)); } });
  if (S.warte.length) { const da = S.warte.filter(x => x.t <= S.t); if (da.length) { S.warte = S.warte.filter(x => x.t > S.t); da.forEach(x => { if (x.pl) return planSpaet(x); const Q = (x.sz ? S.szenen : S.regeln).find(q => q.id === x.id); if (Q && (x.sz || Q.an)) { log('regel', (x.sz ? 'Szene ' + szName(Q.id) : regelName(Q)) + ' – weiter nach dem Warten'); tiefe = Math.min(4, (x.tief || 0) + (x.sz ? 1 : 0)); try { aktionen(Q, x.ab, x.by, x.th); } finally { tiefe = 0; } } }); } }
  if (S.t < H.ab) return;
  if (quer(1080) && S.hat.muell && morgenArten().length) ereignis(w => w.typ === 'muell');
  if (quer(390)) { const heute = abholArten(wochentag()); H.weiss.muell = null;
    heute.forEach(a => { const o = H.tonne[a]; if (o.draus) { o.v = 0; if (++H.serie >= 4) ziel('muell4'); log('ziel', TONNEN[a][0] + ' abgeholt'); } else { H.serie = 0; log('panne', TONNEN[a][0] + ' verpasst, Tonne stand nicht draußen'); } });
    if (heute.length && Object.keys(TONNEN).some(a => H.tonne[a].draus && !heute.includes(a))) panne('falschetonne');
  }
}

/* ---------- Haustiere ---------- */
const LEER = 15; // ab hier gilt ein Napf als leer
function neuesTier(k) { return { name: TIERE[k][1], napf: 80, x: TUER, fl: 1, tr: null, dir: 1, h: 0, ziel: null, bis: 0, raus: 0, druck: 20, will: 0, robo: 0 }; }
const zufall = p => Math.random() * 100 < p * S.cfg.unfug / 100;
const hamsterRaum = () => S.hat.dach ? 'hobby' : 'schlaf';
const tierNah = () => ['katze', 'hund'].some(k => S.tiere[k] && !S.tiere[k].raus);
const tierRaum = t => t.raus ? 'aussen' : raumOrt(t);
const katzeWartet = () => { const K = S.tiere.katze; return !!K && !!K.will && !(S.hat.klappe && S.klappe); }; // steht vor der Tür
function setKlappe(z) { S.klappe = z ? 1 : 0; }
function automat(tier, by) {
  const l = tierWahl().filter(k => tier === 'alle' || tier === k); if (!l.length) return; const hungrig = l.some(k => S.tiere[k].napf < 40);
  if (by === 'auto') { if (hungrig) { gespart(3, 4, 'Tiere satt'); S.tag.fAuto = 1; } else if (l.every(k => S.tiere[k].napf > 55)) panne('kugelrund'); }
  l.forEach(k => S.tiere[k].napf = 100);
}
const RUNDEN = [[360, 660], [960, 1170], [1230, 1420]];
const rundeJetzt = m => RUNDEN.findIndex((r, i) => m >= r[0] && m < r[1] && !S.tag['g' + i]);
const gassiGrund = () => { const D = S.tiere.hund; return !D ? 'Du hast keinen Hund' : D.raus ? tierName('hund') + ' ist gerade draußen' : ''; };
function gassiFertig() {
  const D = S.tiere.hund, i = RUNDEN.findIndex(r => tagMin() >= r[0] && tagMin() < r[1] + 60); if (i >= 0) S.tag['g' + i] = 1; if (!D) return;
  S.f.b.laune = clamp(S.f.b.laune + 4, 0, 100); plus(2, 'Gassi'); D.druck = 0; D.x = TUER; D.fl = 1; D.tr = null; D.h = 0; D.ziel = null;
  if (S.hat.klingel && zufall(25)) { D.raus = 2; D.bis = S.t + 6; } else { D.raus = 0; D.bis = S.t + 3; }
}
function tierPflicht(m) { // was die Tiere von den Menschen wollen
  if (!tierWahl().length || m < 330 || m > 1420) return null; const macht = pr => beimAnderen(() => S.f.plan.some(pr));
  const D = S.tiere.hund; if (D && !D.raus && rundeJetzt(m) >= 0 && S.f.outfit === 'tag' && !macht(s => s.was === 'gassi')) return rausPlan('gassi', { rest: S.cfg.gassi });
  const verlass = vertraut(a => a.typ === 'futter');
  if (S.tag.fVerg == null) S.tag.fVerg = Math.random() < .3 ? 1 : 0; // manchmal vergisst man es abends
  if (!(m > 990 && S.tag.fVerg && !verlass) && tierWahl().some(k => S.tiere[k].napf < (verlass ? 3 : 28)) && !macht(s => s.id === 'fuettern')) return [mach('fuettern')];
  if (katzeWartet() && !macht(s => s.k === 'tuer')) { const p = [], hier = raumVon(); if (hier !== 'wohn') p.push({ k: 'verlassen', r: hier }); p.push(geh('wohn', TUER), { k: 'tuer', rest: 1 }); return p; }
  return null;
}
function tuerAuf() { // jemand öffnet der Katze die Haustür
  const K = S.tiere.katze; if (!K || !K.will) return; K.will = 0; K.seit = 0; handgriff(K.name + (K.raus ? ' reingelassen' : ' rausgelassen')); K.raus ? katzeRein(false) : katzeRaus();
}
function katzeRaus() { const K = S.tiere.katze; K.raus = 1; K.will = 0; K.ziel = null; K.h = 0; K.bis = S.t + 50 + Math.random() * 110; }
function katzeRein(klappe) {
  const K = S.tiere.katze, m = tagMin(); K.raus = 0; K.will = 0; K.seit = 0; K.fl = 1; K.x = TUER; K.tr = null; K.ziel = null; K.bis = S.t + 2;
  if (klappe && (m >= 1320 || m < 330) && zufall(35)) { const s = wer(schlaeft); if (s.length) aufwecken('maus', 4); else panne('maus'); }
}
function lockeAn() { ['hund', 'katze'].forEach((k, i) => { const t = S.tiere[k]; if (t && !t.raus && !t.robo && !(t.ziel && t.ziel.spiel) && !(t.fl === 1 && t.spiel > S.t)) { t.ziel = { fl: 1, x: i ? 196 : 152, h: 0, spiel: 1 }; t.h = 0; t.spiel = S.t + 40; } }); }
function tierLauf(k, t, dt) { // ein Schritt; true = angekommen
  const z = t.ziel, v = (k === 'hund' ? 62 : 70) * dt; t.h = 0; t.lauf = S.t; const r = tierRaum(t); if (r !== 'aussen') bewegung(r, k);
  if (t.tr != null) { const o = t.tb || 0, hoch = z.fl <= o; t.dir = hoch ? 1 : -1; t.tr += (hoch ? 1 : -1) * dt / 2; if (t.tr >= 1 && hoch) { t.tr = null; t.fl = o; t.x = TREPPE.o; } else if (t.tr <= 0 && !hoch) { t.tr = null; t.fl = o + 1; t.x = TREPPE.u; } return false; }
  const runter = z.fl > t.fl, zx = t.fl === z.fl ? z.x : runter ? TREPPE.o : TREPPE.u, q = zx - t.x; if (Math.abs(q) > .5) t.dir = q > 0 ? 1 : -1;
  if (Math.abs(q) > v) { t.x += Math.sign(q) * v; return false; } t.x = zx; if (t.fl === z.fl) return true; t.tb = runter ? t.fl : t.fl - 1; t.tr = runter ? 1 : 0; return false;
}
function tierZiel(k, t) { // sucht sich den nächsten Platz
  const l = (k === 'katze' ? KATZENPLATZ : HUNDEPLATZ).filter(p => S.hat.dach || !RAUM[p[0]].dach), m = tagMin(), nacht = m >= 1350 || m < 360;
  if (k === 'katze' && m > 330 && Math.random() < .3 || k === 'katze' && Math.random() < .12) { t.ziel = { fl: 1, x: TUER, h: 0, tuer: 1 }; return; }
  if (k === 'hund') { if (nacht && t.fl === 0 && Math.random() < .8) { t.bis = S.t + 120; return; } const w = wer(() => !draussen() && (nacht || !schlaeft()))[0]; if (w && Math.random() < .7) { const r = als(w, raumVon), p = l.find(q => q[0] === r); if (p) { t.ziel = { fl: RAUM[r].f, x: p[1], h: 0 }; return; } } }
  const p = l[Math.floor(Math.random() * l.length)]; t.ziel = { fl: RAUM[p[0]].f, x: p[1], h: p[2] };
}
function tickTiere(dt) {
  const T = S.tiere, l = tierWahl(), m = tagMin(); if (!l.length) return;
  l.forEach(k => { const t = T[k], alt = t.napf, gross = k === 'katze' || k === 'hund'; t.napf = clamp(alt - S.cfg.futterTag * (gross ? 1 : .34) * dt / 1440, 0, 100);
    if (alt >= LEER && t.napf < LEER && S.hat.automat) ereignis(w => w.typ === 'napf' && (w.tier === 'alle' || w.tier === k));
    if (t.napf <= 0) leute().forEach(p => p.b.laune = clamp(p.b.laune - dt * .006, 0, 100)); });
  if (tierNah() || T.papagei || T.hamster || T.fische) jeder(p => { if (!draussen() && !schlaeft() && ['katze', 'hund'].some(k => T[k] && tierRaum(T[k]) === raumVon())) p.b.laune = clamp(p.b.laune + dt * .01, 0, 100); });
  const K = T.katze, D = T.hund, R = S.H.robo;
  if (K) {
    if (K.raus) { if (S.t >= K.bis) { K.will = 1; K.seit = K.seit || S.t; if (S.hat.klappe && S.klappe) katzeRein(true); else if (S.hat.klappe && S.t - K.seit > 30 && !K.gem) { K.gem = 1; panne('ausgesperrt'); } } }
    else if (K.robo) { K.gem = 0; if (R.st !== 'laeuft') { K.robo = 0; K.bis = S.t + 20; } else { const o = roboOrt(); K.x = o.x; K.fl = o.f; K.dir = o.dir; K.tr = null; K.h = 8; } }
    else { K.gem = 0;
      if (R.st === 'laeuft' && K.gefragt !== R.t && S.t - R.t > 6 && K.tr == null) { K.gefragt = R.t; if (zufall(25)) { K.robo = 1; K.ziel = null; K.will = 0; panne('katzenrobo'); } }
      if (K.ziel) { if (tierLauf('katze', K, dt)) { const z = K.ziel; K.ziel = null; K.h = z.h; K.bis = S.t + (z.spiel ? 20 : 45 + Math.random() * 130);
        if (z.tuer) { if (S.hat.klappe) { if (S.klappe) { katzeRaus(); gespart(1, 2, 'Katzenklappe'); } else K.bis = S.t + 5; } else { K.will = 1; K.bis = S.t + 60; } } } }
      else if (S.t >= K.bis) { K.will = 0; tierZiel('katze', K); }
      if (K.napf < LEER && m >= 210 && m < 360 && S.weckTag !== tagNr() && tut('schlafen')) { S.weckTag = tagNr(); if (zufall(80)) aufwecken('tatze', 5); }
    }
  }
  if (D) {
    if (D.raus === 2) { if (S.t >= D.bis) { D.raus = 0; if (S.hat.klingel) { if (alleWenn().some(w => w.typ === 'kommt' && !w.p)) panne('hundklingel'); ereignis(w => w.typ === 'kommt' && !w.p); } } }
    else {
      const mit = wer(() => draussen() && S.f.plan[0].was === 'gassi').length > 0; if (mit) { D.raus = 1; D.ziel = null; } else if (D.raus === 1) { D.raus = 0; D.x = TUER; D.fl = 1; D.tr = null; }
      if (!D.raus) {
        D.druck += dt * 100 / 780; if (D.druck >= 100) { D.druck = 0; S.H.staub = clamp(S.H.staub + 10, 0, 100); panne('pfuetze'); }
        if (D.ziel) { if (tierLauf('hund', D, dt)) { D.bis = S.t + (D.ziel.spiel ? 20 : 40 + Math.random() * 90); D.ziel = null; } } else if (S.t >= D.bis) tierZiel('hund', D);
      }
    }
  }
  const P = T.papagei; if (P) { // spricht den Lautsprecher an, wenn ihm langweilig ist
    if (imRaum('wohn').length || S.tv.an || hoerbar('wohn')) P.ruhe = 0; else P.ruhe = (P.ruhe || 0) + dt;
    if (P.ruhe > 90 && m > 480 && m < 1290 && S.hat.laut && S.hat.lampe_wohn && zufall(25 * dt / 60)) { P.ruhe = 0; P.ruft = S.t + 6; setLampe('wohn', S.lampe.wohn.v ? 0 : 100, 'hand'); panne('papagei'); }
  }
  const H = T.hamster; if (H) { const nacht = m >= 1320 || m < 300; if (!nacht) H.rad = 0; else if (S.t >= H.bis) { H.rad = H.rad ? 0 : 1; H.bis = S.t + (H.rad ? 15 : 45 + Math.random() * 40); } if (H.rad) bewegung(hamsterRaum(), 'hamster'); }
  const F = T.fische; if (F) { F.kalt = S.temp.wohn < 17 ? (F.kalt || 0) + dt : 0; if (F.kalt > 60) { F.kalt = -600; panne('eisfisch'); } }
}

/* ---------- Takt ---------- */
let belegt = {}; // Präsenzmelder: in welchem Raum ist gerade jemand?
function tick(dt) {
  const vor = tagMin(), tVor = S.t;
  S.t += dt; const m = tagMin(), quer = z => vor < m ? (vor < z && m >= z) : (z > vor || z <= m);
  S.weckt = quer(S.cfg.wecker);
  // Umwelt
  const h = !draussenDunkel(); if (S.hell !== null && h !== S.hell && S.hat.helligkeit) ereignis(w => w.typ === (h ? 'hell' : 'dunkel')); S.hell = h;
  if (S.weckt && werktag() && S.hat.wecker) ereignis(w => w.typ === 'wecker');
  alleWenn().forEach(a => { if (a.typ === 'zeit' && quer(a.t)) ereignis(w => w === a); });
  RAEUME.forEach(r => { const R = S.rollo[r]; if (R.p !== R.z) { const d = R.z - R.p; R.p = Math.abs(d) < .4 * dt ? R.z : R.p + Math.sign(d) * .4 * dt; } });
  if (S.kaffee.st === 'laeuft' && S.t - S.kaffee.t > 6) { S.kaffee.st = 'fertig'; S.kaffee.t = S.t; }
  // Figur
  jeder(f => {
    bewegt = false; f.geht = f.plan[0] && f.plan[0].k === 'geh' ? f.geht : 0; const weg = draussen();
    schritt(dt);
    if (f.zehT && S.t > f.zehT) { f.zehT = 0; if (helligkeit(raumVon()) < .2) panne('zeh'); }
    const hier = raumVon(), p = zweite() ? 2 : 1, raus = draussen(), was = raus && f.plan[0].was;
    if (raus && !weg && was !== 'tonne' && was !== 'rein') { f.wegT = S.t; if (S.hat.klingel) ereignis(w => w.typ === 'geht' && (!w.p || w.p === p)); }
    if (weg && !raus && f.heimT === S.t && S.hat.klingel) ereignis(w => w.typ === 'kommt' && (!w.p || w.p === p));
    if (bewegt && hier !== 'aussen') bewegung(hier, 'figur');
    flurLicht();
  });
  if (S.hat.praesenz) RAEUME.forEach(r => { const da = imRaum(r).length > 0, alt = belegt[r]; belegt[r] = da; if (alt !== undefined && alt !== da) ereignis(w => w.typ === (da ? 'betritt' : 'leer') && w.r === r); });
  tickHaus(dt, quer); tickWohnen(dt); tickLuft(dt); tickTiere(dt); planTakt(dt);
  alleWenn().forEach(w => { if (w.typ === 'ruhe') { const l = S.beweg[w.r]; if (tVor - l < w.m && S.t - l >= w.m) ereignis(x => x === w); } });
  // Bedürfnisse
  jeder(f => { const b = f.b, c = S.cfg, sl = schlaeft(), st = dt / 60;
  if (!sl) b.energie = clamp(b.energie - c.rEnergie * st, 0, 100);
  b.satt = clamp(b.satt - c.rSatt * st * (sl ? .5 : 1), 0, 100);
  b.hygiene = clamp(b.hygiene - c.rHygiene * st, 0, 100);
  b.blase = clamp(b.blase - c.rBlase * st * (sl ? .75 : 1), 0, 100);
  if (f.tee > 0) { const q = Math.min(f.tee, dt * .47); f.tee -= q; b.blase = clamp(b.blase - q, 0, 100); } // Abendtee wirkt nach und nach
  const mittel = (b.energie + b.satt + b.hygiene + b.blase) / 4; b.laune = clamp(b.laune + (mittel - b.laune) * .04 * st, 0, 100);
  f.haarL = clamp(f.haarL + st / 24 / c.haarTage, 0, 1); f.bartL = clamp(f.bartL + st / 24 / c.bartTage, 0, 1);
  if (b.blase <= 0) { if (panne('zuspaet')) { b.hygiene = clamp(b.hygiene - 35, 0, 100); } b.blase = 100; }
  const not = b.blase < 10 || b.satt < 8 || b.energie < 4; if (not && !f.not && aktId() !== 'klo') hooks.stopp(); f.not = not; });
  // Tagesziele
  if (quer(600) && tagNr() > 1 && S.tag.morgenHand === 0) ziel('morgen');
  if (quer(240)) tagesende();
}
function tagesende() {
  const T = S.tag, gestern = (tagNr() - 2 + 7) % 7;
  if (T.frei >= 360 && gestern < 5) ziel('frei6');
  if (S.hat.keller && T.hand === 0 && T.aufg > 0) ziel('hand0h'); if (S.p2 && T.hand === 0 && S.t - (S.p2.seit || 0) > 1440) ziel('hand0z');
  if (tagNr() > 2) { if (T.hand <= 3) ziel('hand3'); if (T.hand === 0) ziel('hand0'); }
  if (tierWahl().length) { S.futterTage = T.fAuto && !T.fHand ? S.futterTage + 1 : 0; if (S.futterTage >= 3) ziel('futter3'); }
  S.lueftTage = T.lAuto && !T.lHand ? S.lueftTage + 1 : 0; if (S.lueftTage >= 3) ziel('lueft3'); S.handG = T.hl;
  S.verlauf.unshift({ nr: tagNr() - 1, wt: gestern, hand: T.hand, gespart: T.gespart, min: Math.round(T.min), frei: Math.round(T.frei), pannen: T.pannen, punkte: Math.round(T.punkte) });
  if (S.verlauf.length > 30) S.verlauf.length = 30;
  S.tag = neuerTag();
}

/* ---------- Shop ---------- */
const anzahl = id => S.hat[id] || 0;
const shopVoll = i => anzahl(i.id) >= (i.max || 1) + (i.id === 'platz' ? 2 : 0);
function preis(i) { const n = i.max ? anzahl(i.id) - (i.id === 'platz' ? 2 : 1) : 0; return Math.round(i.preis * Math.pow(i.mal || 1, n) * S.cfg.preisFaktor); }
const gesperrt = i => i.braucht && !S.hat[i.braucht] ? 'Erst ' + SHOP.find(q => q.id === i.braucht).name : i.tier && !tierWahl().length ? 'Erst ein Haustier' : '';
function kaufen(id) {
  const i = SHOP.find(x => x.id === id), p = preis(i); if (shopVoll(i) || S.punkte < p || gesperrt(i)) return false;
  S.punkte -= p; S.hat[id] = anzahl(id) + 1; S.kauf++; if (S.kauf >= 3) ziel('kauf3'); if (id === 'keller') ziel('keller');
  if (TIERE[id]) { S.tiere[id] = neuesTier(id); ziel('tier1'); if (tierWahl().length === 5) ziel('zoo'); }
  if (id === 'dach') { ziel('dach'); leute().forEach(p => { if (p.plan.some(s => s.id === 'arbeiten')) p.plan = []; }); }
  if (id === 'partner') { S.p2 = neuerPartner(); S.p2.seit = S.t; S.cfg.wecker2 = S.cfg.wecker; }
  log('ziel', 'Gekauft: ' + i.name); return true;
}

/* ---------- Speichern ---------- */
const standText = () => JSON.stringify(haupt ? Object.assign({}, S, { f: haupt }) : S);
function speichern() { try { localStorage.setItem(SKEY, standText()); return true; } catch (e) { return false; } }
function ausText(txt) { // prüft und ergänzt einen Spielstand
  const o = JSON.parse(txt); if (!o || o.v !== 1 || !o.f || !o.f.b || !Array.isArray(o.regeln) || typeof o.t !== 'number') throw new Error('Kein Spielstand');
  const n = neu(); const z = Object.assign(n, o); z.cfg = Object.assign({}, CFG_STD, o.cfg); z.tag = Object.assign(neuerTag(), o.tag);
  z.cfg.abhol = Object.assign({}, CFG_STD.abhol, o.cfg && o.cfg.abhol);
  ['lampe', 'rollo', 'beweg'].forEach(k => z[k] = Object.assign(neu()[k], o[k]));
  const nw = neuW(); ['temp', 'heiz', 'fen', 'tv', 'musik', 'luftQ', 'luftS', 'lueft'].forEach(k => z[k] = Object.assign(nw[k], o[k])); z.szenen = (o.szenen || []).filter(q => q && Array.isArray(q.dann) && q.dann.length && q.dann.every(a => DANN[a.typ])); z.sid = o.sid || 1; z.luft = o.luft || 0; z.film = o.film || 0; z.neu12 = o.neu12 || 0; z.umbau = 12;
  z.plaene = (o.plaene || []).filter(planGueltig); z.pid = o.pid || 1; z.neu13 = o.neu13 || 0;
  z.H = neuH(o.t); if (o.H) { Object.assign(z.H, o.H); } z.warte = o.warte || []; z.neu11 = o.neu11 || 0; // Spielstand aus 1.0: Haushalt fängt frisch an
  z.regeln = z.regeln.filter(R => R && R.wenn && WENN[R.wenn.typ] && Array.isArray(R.und) && R.und.every(b => UND[b.typ]) && Array.isArray(R.dann) && R.dann.length && R.dann.every(a => DANN[a.typ]));
  const sauber = l => (l || []).filter(s => s && s.k && (!s.id || AKT[s.id])); z.f.plan = sauber(z.f.plan); z.neu14 = o.neu14 || 0; z.neu142 = o.neu142 || 0; z.neu143 = o.neu143 || 0; z.neu144 = o.neu144 || 0; z.lueftTage = o.lueftTage || 0;
  if (!o.tag || !Array.isArray(o.tag.hl)) { const ab = Math.floor((o.t - 240) / 1440) * 1440 + 240, l = (o.log || []).filter(x => x.a === 'hand').map(x => ({ t: x.t, x: x.x })); z.tag.hl = l.filter(x => x.t >= ab); z.handG = l.filter(x => x.t < ab && x.t >= ab - 1440); } // aus dem alten Protokoll übernehmen
  belegt = {};
  z.tiere = {}; Object.keys(TIERE).forEach(k => { const q = o.tiere && o.tiere[k]; if (z.hat[k]) z.tiere[k] = Object.assign(neuesTier(k), q); }); z.klappe = o.klappe === 0 ? 0 : 1; z.futterTage = o.futterTage || 0;
  z.p2 = o.p2 && o.p2.b && o.p2.name ? Object.assign(o.p2, { plan: sauber(o.p2.plan) }) : null;
  if (o.umbau !== 12) { // Umzug ins neue Haus: Figur und Roboter an sichere Plätze stellen
    const s0 = z.f.plan[0], schlief = s0 && s0.k === 'akt' && s0.id === 'schlafen'; z.f.tr = null; z.f.nachts = false; z.f.dunkel = 0;
    if (schlief) { z.f.fl = 0; z.f.x = AKT.schlafen.x; } else { z.f.fl = 1; z.f.x = 120; z.f.plan = []; if (z.f.outfit === 'tuch') z.f.outfit = 'tag'; }
    if (z.H.robo.st === 'laeuft') z.H.robo.st = 'dock';
  }
  return z;
}
function laden() { try { const t = localStorage.getItem(SKEY); if (t) return ausText(t); } catch (e) { } return null; }
if (typeof module !== 'undefined') module.exports = {};
