'use strict';
/* SmartHome 4.0 – Spiellogik (Zeit in Spielminuten) */
const SKEY = 'smarthome40_v1';
let S = null;
const hooks = { panne() {}, plus() {}, ziel() {}, tag() {}, stopp() {} };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uhr = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const tagNr = () => Math.floor(S.t / 1440) + 1;
const tagMin = () => S.t % 1440;
const wochentag = () => (tagNr() - 1) % 7;
const werktag = () => wochentag() < 5;

function neuerTag() {
  return { hand: 0, gespart: 0, min: 0, frei: 0, pannen: 0, punkte: 0, morgenHand: 0, mittag: 0, abend: 0, k1: 0, k2: 0, haus: 0, tee: 0, rc: {} };
}
function neu(alt) {
  const lampe = {}, rollo = {}, beweg = {};
  RAEUME.forEach(r => { lampe[r] = { v: 0, by: 'hand', cr: 1, nutz: 0, tg: [] }; rollo[r] = { p: 1, z: 1, by: 'hand' }; beweg[r] = -999; });
  const cfg = Object.assign({}, CFG_STD, alt ? alt.cfg : {});
  return {
    v: 1, t: cfg.wecker - 12, punkte: cfg.startPunkte, cfg,
    f: Object.assign({ name: 'Kim', haar: 'kurz', haarfarbe: HAARFARBEN[1], haut: HAUT[1], shirt: SHIRTS[0], hose: HOSEN[0], bart: true }, alt ? alt.f : {}, {
      x: AKT.schlafen.x, fl: 0, tr: null, dir: 1, haarL: .15, bartL: .1, outfit: 'schlaf',
      plan: [{ k: 'akt', id: 'schlafen', rest: 9999 }], b: { energie: 94, satt: 45, hygiene: 48, blase: 40, laune: 60 }, geht: 0, wedel: 0, dunkel: 0
    }),
    hat: { lampe_bad: 1, melder_bad: 1, platz: 2, bed: 1 }, kauf: 0,
    lampe, rollo, beweg, kaffee: { st: 'leer', t: 0, by: 'hand' },
    regeln: [], rid: 1, log: [], album: {}, ziele: {}, tag: neuerTag(), verlauf: [], sumGespart: 0, hell: null, intro: 0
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
const tagImRaum = r => tageslicht() * (1 - .93 * S.rollo[r].p);
const helligkeit = r => Math.max(tagImRaum(r), lampenLicht(S.lampe[r].v));
const draussenDunkel = () => tageslicht() < .4;
function raumVon() {
  const f = S.f;
  if (f.tr != null) return f.tr < .5 ? 'wohn' : 'schlaf';
  return f.fl === 0 ? (f.x < 254 ? 'schlaf' : 'bad') : (f.x < 254 ? 'wohn' : 'kueche');
}
const aktuell = () => (S.f.plan[0] && S.f.plan[0].k === 'akt') ? S.f.plan[0] : null;
const aktId = () => { const a = aktuell(); return a ? a.id : null; };
const schlaeft = () => aktId() === 'schlafen';

/* ---------- Punkte, Protokoll, Pannen ---------- */
function log(art, txt) { S.log.unshift({ t: S.t, a: art, x: txt }); if (S.log.length > 150) S.log.length = 150; }
function plus(p, txt) { p *= S.cfg.punkteFaktor; S.punkte += p; S.tag.punkte += p; if (txt) hooks.plus(p, txt); }
function gespart(min, p, txt) {
  S.tag.gespart++; S.sumGespart++; S.tag.min += min;
  S.f.b.laune = clamp(S.f.b.laune + .8, 0, 100);
  plus(p, txt); ziel('spar1'); if (S.tag.gespart >= 10) ziel('spar10');
}
function handgriff(txt, licht) {
  S.tag.hand++; S.f.b.laune = clamp(S.f.b.laune - 1, 0, 100);
  const m = tagMin(); if (licht && m >= 300 && m < 600) S.tag.morgenHand++;
  log('hand', txt);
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
  const f = S.f, a = aktuell(), hier = raumVon() === r, vorher = helligkeit(r), tagL = tagImRaum(r);
  L.v = v; L.by = by;
  if (by !== 'auto') { L.cr = 1; if (!v) L.nutz = 0; return; }
  if (!alt !== !v) { L.tg = L.tg.filter(t => S.t - t < 10); L.tg.push(S.t); if (L.tg.length >= 5) { L.tg = []; panne('disco'); } }
  if (v > 0) {
    if (!alt) L.cr = 0;
    const m = tagMin();
    if (schlaeft() && r === 'schlaf') { L.nutz = 0; if (v >= 40 && panne('nachtlicht')) f.b.energie = clamp(f.b.energie - 6, 0, 100); }
    else if (hier && v >= 100 && (m >= 1410 || m < 330)) { if (f.nachts && panne('flutlicht')) f.b.energie = clamp(f.b.energie - 5, 0, 100); }
    else if (tagL >= .6 && !alt) panne('festlicht');
  } else {
    if (L.nutz && (!hier || schlaeft())) { gespart(1, 2, 'Licht aus'); ziel('aus1'); }
    L.nutz = 0;
    if (a && hier && AKT[a.id].licht > helligkeit(r) && vorher >= AKT[a.id].licht) {
      const p = { klo: 'klo_dunkel', dusche: 'dusche_dunkel', lesen: 'lesedunkel', arbeiten: 'lesedunkel', kochen: 'kochdunkel', fruehstueck: 'kochdunkel' }[a.id];
      if (p) panne(p);
    }
  }
}
function setRollo(r, z, by) {
  const R = S.rollo[r]; if (R.z === z) return;
  const hoch = z < R.z; R.z = z; R.by = by; if (by !== 'auto') return;
  const id = aktId(), hier = raumVon() === r;
  if (hoch && z < .5) {
    if (r === 'schlaf' && id === 'umziehen') panne('umziehen');
    if (r === 'bad' && id === 'dusche') panne('duschrollo');
    if (r === 'schlaf' && id === 'schlafen' && tageslicht() > .3) {
      const w = S.cfg.wecker + (werktag() ? 0 : 90);
      if (tagMin() < w - 20 && panne('frueh')) S.f.b.energie = clamp(S.f.b.energie - 6, 0, 100);
    }
  } else if (!hoch && z === 1 && hier && !schlaeft() && id !== 'dusche' && tageslicht() > .7) panne('hoehle');
}
function kaffeeBruehen(by) {
  const K = S.kaffee, m = tagMin();
  if (by === 'auto' && (m >= 1320 || m < 270)) panne('mitternacht');
  if (K.st === 'fertig') { if (S.t - K.t > 240) K.st = 'leer'; else { if (by === 'auto') panne('ueberlauf'); return; } }
  if (K.st === 'leer') { K.st = 'laeuft'; K.t = S.t; K.by = by; }
}

/* ---------- Regeln ---------- */
const hatRaum = (praefix, r) => !!S.hat[praefix + '_' + r];
const raeumeMit = p => RAEUME.filter(r => hatRaum(p, r));
const verfuegbar = d => d.raum ? raeumeMit(d.raum).length > 0 : d.hat ? !!S.hat[d.hat] : true;
function wennText(w) {
  const r = w.r && RAUM[w.r];
  switch (w.typ) {
    case 'bew': return 'Bewegung ' + r.im;
    case 'ruhe': return w.m + ' Min keine Bewegung ' + r.im;
    case 'zeit': return 'es ' + uhr(w.t) + ' Uhr ist';
    case 'dunkel': return 'es draußen dunkel wird';
    case 'hell': return 'es draußen hell wird';
    case 'wecker': return 'der Wecker klingelt';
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
    case 'rollozu': return n + 'Rollo ' + r.name + ' unten';
  } return '?';
}
function dannText(a) {
  const r = a.r && RAUM[a.r].name;
  if (a.typ === 'lampe') return 'Lampe ' + r + (a.v ? ' ' + a.v + ' %' : ' aus');
  if (a.typ === 'rollo') return 'Rollo ' + r + (a.z === 1 ? ' runter' : a.z === 0 ? ' hoch' : ' halb');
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
    case 'rollozu': w = S.rollo[b.r].z === 1; break;
  }
  return b.nicht ? !w : w;
}
function undErgebnis(R) { // von links nach rechts ausgewertet
  let ok = true; const falsch = [];
  R.und.forEach((b, i) => { const w = bedWahr(b); if (!w) falsch.push(undText(b)); ok = i === 0 ? w : b.op === 'ODER' ? ok || w : ok && w; });
  return { ok, falsch };
}
function aktionen(R) {
  R.dann.forEach(a => {
    if (a.typ === 'lampe') setLampe(a.r, a.v, 'auto');
    else if (a.typ === 'rollo') setRollo(a.r, a.z, 'auto');
    else kaffeeBruehen('auto');
  });
}
function ereignis(passt) {
  S.regeln.forEach(R => {
    if (!R.an || !passt(R.wenn)) return;
    const e = undErgebnis(R);
    if (e.ok) { R.n = (R.n || 0) + 1; log('regel', regelName(R) + ' → ' + R.dann.map(dannText).join(', ')); aktionen(R); }
    else log('block', regelName(R) + ' – nicht ausgeführt, denn nicht erfüllt: ' + e.falsch.join(', '));
  });
}
const vertraut = pr => S.regeln.some(R => R.an && R.dann.some(pr));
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
  else if (r !== 'bad' && s.id !== 'umziehen' && !(S.f.nachts)) p.push({ k: 'rollo', r });
  if (A.licht) p.push({ k: 'licht', r, need: A.licht, w: 0 });
  p.push(geh(r, A.x));
  if (s.id === 'schlafen') p.push({ k: 'bettlicht' });
  p.push({ k: 'akt', id: s.id, rest: s.dur || (A.dur * (A.dur > 900 ? 1 : .85 + Math.random() * .35)), cmd: s.cmd });
  if (s.id === 'dusche') p.push({ k: 'rollo', r, z: 'tag' });
  return p;
}
function kaffeeplan() { return [{ k: 'kaffee' }]; }
function befehl(id) {
  const f = S.f; f.plan = []; f.nachts = false; f.dunkel = 0;
  if (id === 'kaffee') f.plan.push(...kaffeeplan());
  else if (id === 'kochen') f.plan.push(mach('kochen', { cmd: 1 }), mach('essen'));
  else if (id === 'dusche') f.plan.push(mach('dusche', { cmd: 1 }), mach('umziehen'));
  else f.plan.push(mach(id, { cmd: 1 }));
}
function handSchalten(r, v) { const f = S.f; if (schlaeft()) f.nachts = false; f.plan = [{ k: 'geh', fl: RAUM[r].f, x: RAUM[r].sw }, { k: 'schalt', r, v, rest: 1 }]; }
function handRollo(r, z) { f0(); S.f.plan = [geh(r, (RAUM[r].win[0] + RAUM[r].win[1]) / 2), { k: 'kurbel', r, z, rest: 4 }]; }
function f0() { S.f.nachts = false; }

function naechstes() {
  const f = S.f, b = f.b, m = tagMin(), T = S.tag, P = f.plan; f.nachts = false;
  if (b.blase < 32) return P.push(mach('klo'));
  if (((m >= S.cfg.bett || m < 270) && b.energie < 92) || b.energie < 8) {
    P.push(mach('zaehne')); if (b.blase < 85) P.push(mach('klo'));
    f.outfit = 'schlaf'; return P.push(mach('schlafen'));
  }
  if (b.satt < 28 || (m > 720 && m < 850 && !T.mittag && b.satt < 78) || (m > 1110 && m < 1260 && !T.abend && b.satt < 78)) {
    if (m < 1000) T.mittag = 1; else T.abend = 1; return P.push(mach('kochen'), mach('essen'));
  }
  if (b.hygiene < 25) return P.push(mach('dusche'), mach('umziehen'));
  if (f.outfit !== 'tag' && m > 300 && m < S.cfg.bett - 60) return P.push(mach('umziehen'));
  if (m > 850 && m < 960 && !T.k2) { T.k2 = 1; return P.push(...kaffeeplan()); }
  if (werktag() && m >= 540 && m < 960) return P.push(mach('arbeiten', { dur: Math.min(55, Math.max(10, 965 - m)) }));
  if (m >= 960 && !T.haus) { T.haus = 1; return P.push(mach('aufraeumen')); }
  if (f.bart && f.bartL > .95) return P.push(mach('rasieren'));
  if (f.haar !== 'glatze' && f.haarL > .97) return P.push(mach('haare'));
  let frei = ['lesen', 'tv', 'gitarre', 'lesen', 'pflanzen'];
  if (b.energie > 40 && m < 1200) frei.push('sport');
  if (m > 1140) frei = ['lesen', 'tv', 'tv', 'gitarre', 'lesen'];
  frei = frei.filter(x => x !== f.letzt); f.letzt = frei[Math.floor(Math.random() * frei.length)];
  P.push(mach(f.letzt));
}
function aufwachen() {
  const f = S.f; f.nachts = false; f.plan = [{ k: 'rollo', r: 'schlaf' }, mach('klo')];
  if (f.b.hygiene < 78) f.plan.push(mach('dusche'));
  f.plan.push(mach('umziehen'), ...kaffeeplan(), mach('fruehstueck'), mach('essen')); S.tag.k1 = 1;
  if (S.cfg.auswertung && S.verlauf.length && !S.verlauf[0].gezeigt) { S.verlauf[0].gezeigt = 1; hooks.tag(S.verlauf[0]); }
}

let bewegt = false; // sieht der Melder in diesem Schritt Bewegung?
function gehe(s, dt) {
  const f = S.f; let v = 58 * dt; f.geht += dt; bewegt = true;
  if (f.tr != null) {
    const zielTr = s.fl === 0 ? 1 : 0; f.dir = zielTr ? 1 : -1;
    f.tr += (zielTr ? 1 : -1) * dt / 2.4;
    if (f.tr >= 1 && zielTr) { f.tr = null; f.fl = 0; f.x = TREPPE.o; betreten('schlaf'); }
    else if (f.tr <= 0 && !zielTr) { f.tr = null; f.fl = 1; f.x = TREPPE.u; betreten('wohn'); }
    return false;
  }
  const alt = raumVon(), zx = f.fl === s.fl ? s.x : (f.fl === 0 ? TREPPE.o : TREPPE.u), d = zx - f.x;
  if (Math.abs(d) > .5) f.dir = d > 0 ? 1 : -1;
  if (Math.abs(d) <= v) { f.x = zx; if (f.fl === s.fl) return true; f.tr = f.fl === 0 ? 1 : 0; return false; }
  f.x += Math.sign(d) * v;
  const nr = raumVon(); if (nr !== alt) betreten(nr);
  return false;
}
function betreten(r) { if (helligkeit(r) < .2 && Math.random() * 100 < S.cfg.zeh) S.f.zehT = S.t + .8; }

function schritt(dt) {
  const f = S.f, b = f.b;
  if (!f.plan.length) naechstes();
  const s = f.plan[0]; if (!s) return;
  const weg = () => f.plan.shift();
  switch (s.k) {
    case 'mach': weg(); vorne(...aufbau(s)); break;
    case 'geh': if (gehe(s, dt)) weg(); break;
    case 'verlassen': weg();
      if (S.lampe[s.r].v > 0 && !lampeAuto(s.r, false)) vorne(geh(s.r, RAUM[s.r].sw), { k: 'schalt', r: s.r, v: 0, rest: 1 });
      break;
    case 'licht': {
      const L = S.lampe[s.r];
      if (helligkeit(s.r) >= s.need) {
        weg();
        if (L.v > 0) { L.nutz = 1; if (!L.cr && tagImRaum(s.r) < s.need) { L.cr = 1; gespart(1, 2, 'Licht an'); } }
      } else if (lampeAuto(s.r, true) && s.w < 1) { s.w += dt; bewegt = true; }
      else { weg(); vorne(geh(s.r, RAUM[s.r].sw), { k: 'schalt', r: s.r, v: 100, rest: 1 }); }
      break;
    }
    case 'schalt': bewegt = true; s.rest -= dt; if (s.rest <= 0) {
      weg(); if (S.lampe[s.r].v !== s.v) { setLampe(s.r, s.v, 'hand'); if (s.v) S.lampe[s.r].nutz = 1; handgriff('Licht ' + RAUM[s.r].name + (s.v ? ' an' : ' aus') + ' von Hand', true); }
    } break;
    case 'bettlicht': weg();
      if (S.lampe.schlaf.v > 0 && !lampeAuto('schlaf', false)) vorne({ k: 'schalt', r: 'schlaf', v: 0, rest: 1 }); break;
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
        K.st = 'leer'; vorne(geh('kueche', AKT.kaffeetrinken.x), { k: 'akt', id: 'kaffeetrinken', rest: 10 });
      } else {
        if (K.st === 'fertig' && K.by === 'auto') panne('kaltkaffee');
        K.st = 'leer'; vorne({ k: 'akt', id: 'kaffeekochen', rest: 10 }, geh('kueche', AKT.kaffeetrinken.x), { k: 'akt', id: 'kaffeetrinken', rest: 10 });
      } break;
    }
    case 'akt': taetig(s, dt, weg); break;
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
  if (A.licht && hell < A.licht) { // plötzlich zu dunkel
    f.dunkel += dt; if (f.dunkel > .5) { f.wedel = 1; if (A.still !== 2) bewegt = true; }
    if (f.dunkel > 2.5) { f.dunkel = 0; f.wedel = 0; vorne(geh(r, RAUM[r].sw), { k: 'schalt', r, v: 100, rest: 1 }, geh(r, A.x)); }
    return;
  }
  f.dunkel = 0;
  if (b.blase < 14 && s.id !== 'klo' && s.id !== 'dusche') { weg(); vorne(mach('klo'), mach(s.id, { dur: s.rest, cmd: s.cmd })); return; }
  s.rest -= dt; const g = (k, v) => b[k] = clamp(b[k] + v * dt, 0, 100);
  if (A.frei) { S.tag.frei += dt; plus(dt * .07 * (.5 + b.laune / 100) * (s.cmd ? .5 : 1)); g('laune', .16); }
  switch (s.id) {
    case 'klo': g('blase', 25); break;
    case 'dusche': g('hygiene', 9); g('laune', .5); f.outfit = 'tuch'; break;
    case 'zaehne': g('hygiene', 1.5); break;
    case 'essen': g('satt', 4.4); g('laune', .3); break;
    case 'kaffeetrinken': g('energie', .5); g('blase', -1.4); g('laune', .5); break;
    case 'arbeiten': g('laune', -.03); break;
    case 'sport': g('hygiene', -.6); g('energie', -.15); g('laune', .15); break;
    case 'kochen': g('hygiene', -.1); break;
  }
  if (s.rest > 0) return;
  weg();
  if (s.id === 'umziehen') f.outfit = 'tag';
  if (s.id === 'rasieren') f.bartL = 0;
  if (s.id === 'haare') f.haarL = .12;
  const m = tagMin(); if (s.id === 'essen' && m > 1080) b.blase = clamp(b.blase - 10, 0, 100);
  if (A.frei && m > 1170 && !S.tag.tee && Math.random() < .5) { S.tag.tee = 1; b.blase = clamp(b.blase - 28, 0, 100); }
}
function schlaf(s, dt) {
  const f = S.f, b = f.b, m = tagMin(), L = S.lampe.schlaf;
  b.energie = clamp(b.energie + .2 * dt * (L.v >= 40 ? .3 : 1), 0, 100);
  if (Math.random() * 100 < S.cfg.drehen * dt / 60) bewegt = true;
  s.lampe = L.v > 0 ? (s.lampe || 0) + dt : 0;
  if (s.lampe > 12) { s.lampe = 0; return vorne(geh('schlaf', RAUM.schlaf.sw), { k: 'schalt', r: 'schlaf', v: 0, rest: 1 }, geh('schlaf', AKT.schlafen.x)); }
  const W = S.cfg.wecker; if (s.ab == null) s.ab = m;
  if (m >= W && m < 1200) {
    if (s.ab >= W && s.ab < 1200) { if (b.energie >= 90) { if (m < W + 180) return aufwachen(); f.plan = []; return; } }
    else if (werktag() || b.energie >= 99 || m > W + 120) return aufwachen();
  }
  if (b.blase < 16) { f.nachts = true; f.plan = [mach('klo'), mach('schlafen')]; }
}

/* ---------- Takt ---------- */
function tick(dt) {
  const f = S.f, b = f.b, vor = tagMin(), tVor = S.t;
  S.t += dt; const m = tagMin(), quer = z => vor < m ? (vor < z && m >= z) : (z > vor || z <= m);
  S.weckt = quer(S.cfg.wecker);
  // Umwelt
  const h = !draussenDunkel(); if (S.hell !== null && h !== S.hell && S.hat.helligkeit) ereignis(w => w.typ === (h ? 'hell' : 'dunkel')); S.hell = h;
  if (S.weckt && werktag() && S.hat.wecker) ereignis(w => w.typ === 'wecker');
  S.regeln.forEach(R => { if (R.an && R.wenn.typ === 'zeit' && quer(R.wenn.t)) ereignis(w => w === R.wenn); });
  RAEUME.forEach(r => { const R = S.rollo[r]; if (R.p !== R.z) { const d = R.z - R.p; R.p = Math.abs(d) < .4 * dt ? R.z : R.p + Math.sign(d) * .4 * dt; } });
  if (S.kaffee.st === 'laeuft' && S.t - S.kaffee.t > 6) { S.kaffee.st = 'fertig'; S.kaffee.t = S.t; }
  // Figur
  bewegt = false; f.geht = f.plan[0] && f.plan[0].k === 'geh' ? f.geht : 0;
  schritt(dt);
  if (f.zehT && S.t > f.zehT) { f.zehT = 0; if (helligkeit(raumVon()) < .2) panne('zeh'); }
  const hier = raumVon();
  if (bewegt) { const alt = S.beweg[hier]; S.beweg[hier] = S.t; if (hatRaum('melder', hier) && S.t - alt > 1) ereignis(w => w.typ === 'bew' && w.r === hier); }
  S.regeln.forEach(R => { const w = R.wenn; if (R.an && w.typ === 'ruhe') { const l = S.beweg[w.r]; if (tVor - l < w.m && S.t - l >= w.m) ereignis(x => x === w); } });
  // Bedürfnisse
  const c = S.cfg, sl = schlaeft(), st = dt / 60;
  if (!sl) b.energie = clamp(b.energie - c.rEnergie * st, 0, 100);
  b.satt = clamp(b.satt - c.rSatt * st * (sl ? .5 : 1), 0, 100);
  b.hygiene = clamp(b.hygiene - c.rHygiene * st, 0, 100);
  b.blase = clamp(b.blase - c.rBlase * st * (sl ? .75 : 1), 0, 100);
  const mittel = (b.energie + b.satt + b.hygiene + b.blase) / 4; b.laune = clamp(b.laune + (mittel - b.laune) * .04 * st, 0, 100);
  f.haarL = clamp(f.haarL + st / 24 / c.haarTage, 0, 1); f.bartL = clamp(f.bartL + st / 24 / c.bartTage, 0, 1);
  if (b.blase <= 0) { if (panne('zuspaet')) { b.hygiene = clamp(b.hygiene - 35, 0, 100); } b.blase = 100; }
  const not = b.blase < 10 || b.satt < 8 || b.energie < 4; if (not && !f.not && aktId() !== 'klo') hooks.stopp(); f.not = not;
  // Tagesziele
  if (quer(600) && tagNr() > 1 && S.tag.morgenHand === 0) ziel('morgen');
  if (quer(240)) tagesende();
}
function tagesende() {
  const T = S.tag, gestern = (tagNr() - 2 + 7) % 7;
  if (T.frei >= 360 && gestern < 5) ziel('frei6');
  if (tagNr() > 2) { if (T.hand <= 3) ziel('hand3'); if (T.hand === 0) ziel('hand0'); }
  S.verlauf.unshift({ nr: tagNr() - 1, wt: gestern, hand: T.hand, gespart: T.gespart, min: Math.round(T.min), frei: Math.round(T.frei), pannen: T.pannen, punkte: Math.round(T.punkte) });
  if (S.verlauf.length > 30) S.verlauf.length = 30;
  S.tag = neuerTag();
}

/* ---------- Shop ---------- */
const anzahl = id => S.hat[id] || 0;
const shopVoll = i => anzahl(i.id) >= (i.max || 1) + (i.id === 'platz' ? 2 : 0);
function preis(i) { const n = i.max ? anzahl(i.id) - (i.id === 'platz' ? 2 : 1) : 0; return Math.round(i.preis * Math.pow(i.mal || 1, n) * S.cfg.preisFaktor); }
function kaufen(id) {
  const i = SHOP.find(x => x.id === id), p = preis(i); if (shopVoll(i) || S.punkte < p) return false;
  S.punkte -= p; S.hat[id] = anzahl(id) + 1; S.kauf++; if (S.kauf >= 3) ziel('kauf3'); log('ziel', 'Gekauft: ' + i.name); return true;
}

/* ---------- Speichern ---------- */
function speichern() { try { localStorage.setItem(SKEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function ausText(txt) { // prüft und ergänzt einen Spielstand
  const o = JSON.parse(txt); if (!o || o.v !== 1 || !o.f || !o.f.b || !Array.isArray(o.regeln) || typeof o.t !== 'number') throw new Error('Kein Spielstand');
  const n = neu(); const z = Object.assign(n, o); z.cfg = Object.assign({}, CFG_STD, o.cfg); z.tag = Object.assign(neuerTag(), o.tag);
  z.regeln = z.regeln.filter(R => R && R.wenn && WENN[R.wenn.typ] && Array.isArray(R.und) && R.und.every(b => UND[b.typ]) && Array.isArray(R.dann) && R.dann.length && R.dann.every(a => DANN[a.typ]));
  z.f.plan = (z.f.plan || []).filter(s => s && s.k && (!s.id || AKT[s.id])); return z;
}
function laden() { try { const t = localStorage.getItem(SKEY); if (t) return ausText(t); } catch (e) { } return null; }
if (typeof module !== 'undefined') module.exports = {};
