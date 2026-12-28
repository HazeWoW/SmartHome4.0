'use strict';
/* SmartHome 4.0 – Schaltplan: Oberfläche */
let pl = null;
const DANN_PLAN = Object.fromEntries(Object.entries(DANN).filter(([k]) => k !== 'warten'));
const kuerze = (t, n) => { t = t.replace(/ (°C|%|Uhr|Min)/g, '\u00a0$1'); const z = []; let a = ''; t.split(' ').forEach(w => { if ((a + ' ' + w).trim().length > n && a) { z.push(a); a = w; } else a = (a + ' ' + w).trim(); }); z.push(a); if (z.length > 2) { z.length = 2; z[1] = z[1].slice(0, n - 1) + '…'; } return z.map(x => x.length > n + 2 ? x.slice(0, n) + '…' : x); };
const minText = m => m < 60 ? m + ' Min' : m / 60 + ' Std';
const plN = id => pl.P.k.find(n => n.id === id);
const portY = (n, i) => planPorts(n).length > 1 ? 17 + i * 26 : PH / 2;
const knText = n => n.t === 'wenn' ? wennText(n.b) : n.t === 'ist' ? undText(n.b) : n.t === 'out' ? dannText(n.a) : LOGIK[n.t].name;

/* ---------- Liste unter „Regeln“ ---------- */
function planListe(n, p) {
  if (!S.hat.plan) return `<h2>Schaltplan</h2><div class="karte"><p>Bausteine mit Linien verbinden. Den Schaltplan gibt es im Shop für ${zahl(preis(SHOP.find(i => i.id === 'plan')))} Punkte.</p></div>`;
  const voll = n >= p;
  return `<h2>Schaltpläne</h2>` + S.plaene.map(P => `<div class="karte regel ${P.an ? '' : 'aus'}"><div class="zeile"><b>${esc(P.name)}</b><label class="schalter"><input type="checkbox" data-pan="${P.id}" ${P.an ? 'checked' : ''} aria-label="Schaltplan aktiv"><i></i></label></div><p class="grau">${P.k.length} Bausteine, ${P.l.length} Linien · ${P.sicherung ? '<span class="nein">Sicherung ausgelöst</span>' : (P.n || 0) + '× geschaltet'}</p><div class="zeile"><button class="klein rotT" data-pweg="${P.id}">Löschen</button><button class="klein" data-pauf="${P.id}">Öffnen</button></div></div>`).join('') +
    `<button class="haupt" id="pneu" ${voll ? 'disabled' : ''}>${voll ? 'Kein Regelplatz frei' : 'Neuer Schaltplan'}</button><button class="neben" id="pbsp" ${voll ? 'disabled' : ''}>Beispielplan anlegen</button>`;
}
function planListeBinden(n, p) {
  if (!S.hat.plan) return; const dazu = P => { S.plaene.push(P); speichern(); plAuf(P.id); };
  $('#pneu').onclick = () => dazu(planNeu('Schaltplan ' + (S.plaene.length + 1)));
  $('#pbsp').onclick = () => { const P = planBeispiel(); P ? dazu(P) : toast('Dafür braucht ein Raum smarte Lampe und Melder', 'fehler'); };
  document.querySelectorAll('[data-pan]').forEach(e => e.onchange = () => { planSchalten(S.plaene.find(P => P.id == e.dataset.pan), e.checked); speichern(); neuMalen(); });
  document.querySelectorAll('[data-pauf]').forEach(e => e.onclick = () => plAuf(+e.dataset.pauf));
  document.querySelectorAll('[data-pweg]').forEach(e => e.onclick = () => sicher(e, 'Wirklich löschen?', () => { const weg = S.plaene.find(P => P.id == e.dataset.pweg); if (weg && weg.an) planSchalten(weg, false); S.plaene = S.plaene.filter(P => P.id != e.dataset.pweg); speichern(); neuMalen(); }));
  document.querySelectorAll('[data-alsplan]').forEach(e => e.onclick = () => { if (n >= p) return toast('Dafür brauchst du einen freien Regelplatz', 'fehler'); const R = S.regeln.find(q => q.id == e.dataset.alsplan), los = mitAus => { const war = R.an, P = planAusRegel(R, mitAus); R.an = false; S.plaene.push(P); if (war) planSchalten(P, true); speichern(); plAuf(P.id); toast('Kopie angelegt, die Karte ist jetzt aus'); };
    const an = R.dann.find(a => gegen(a)); if (!an || !alsZustand(R.wenn)) return los(false);
    blatt = true; $('#dialog').innerHTML = `<div class="dbox"><h2>Wieder ausschalten?</h2><p>„${esc(dannText(an))}“ schaltet deine Karte nur ein. Soll der Schaltplan auch wieder ausschalten, wenn der Grund weg ist?</p><button class="haupt" id="dja">Ja${S.hat.g_aus ? ', nach 10 Minuten' : ', sofort'}</button><button class="neben" id="dnein">Nein, bleibt an</button></div>`; $('#dialog').hidden = false; $('#dja').onclick = () => { zu(); los(true); }; $('#dnein').onclick = () => { zu(); los(false); }; });
}

/* ---------- Editor ---------- */
function plAuf(id) {
  const P = S.plaene.find(p => p.id === id); pl = { P, z: 1, x: 0, y: 0, sel: null, von: null, undo: [], live: 0, tab: 'ein' };
  $('#planer').hidden = false;
  $('#planer').innerHTML = `<div id="plk"><button id="plzu">Zurück</button><input id="pln" maxlength="40" value="${esc(P.name)}" aria-label="Name des Schaltplans"><label class="schalter"><input type="checkbox" id="plan_an" aria-label="Schaltplan aktiv"><i></i></label></div>
    <div id="plw"><button id="plneu" class="stark">+ Baustein</button><button id="plord">Ordnen</button><button id="plfit">Einpassen</button><button id="plund" aria-label="Letzten Schritt zurücknehmen"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2"/></svg></button><button id="pltempo"></button></div>
    <div id="plm"><svg id="pls" aria-label="Schaltplan"><defs><pattern id="plr" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#3a3f44"/></pattern></defs><rect id="plbg" width="100%" height="100%" fill="url(#plr)"/><g id="plg"></g></svg><p id="plst"></p><div id="plkt"></div><div id="plb" hidden></div></div>`;
  $('#plzu').onclick = () => { plZu(); };
  $('#pln').onchange = e => { P.name = e.target.value.trim() || 'Schaltplan'; e.target.value = P.name; speichern(); };
  $('#plan_an').onchange = e => { planSchalten(P, e.target.checked); speichern(); plStatus(); };
  $('#plneu').onclick = () => { pl.sel = null; pl.von = null; plPalette(); };
  $('#plord').onclick = () => { merk(); planOrdnen(P); plMale(); plFit(); };
  $('#plfit').onclick = () => plFit(.3); $('#plund').onclick = () => { const u = pl.undo.pop(); if (!u) return; const o = JSON.parse(u); P.k = o.k; P.l = o.l; P.nid = o.nid; pl.zug = null; planGeaendert(P); P.abgleich = 1; pl.sel = pl.von = null; plBlatt(''); plMale(); speichern(); };
  $('#pltempo').onclick = () => { setTempo({ 0: 1, 1: 3, 3: 10, 10: 0 }[tempo]); plStatus(); };
  plGesten(); plMale(); plFit(); if (!P.k.length) plPalette();
}
function plZu(still) {
  if (!pl) return; const P = pl.P; pl = null; $('#planer').hidden = true; $('#planer').innerHTML = '';
  if (!P.k.length) S.plaene = S.plaene.filter(q => q !== P); speichern(); if (!still) neuMalen();
}
function merk() { const P = pl.P; pl.undo.push(JSON.stringify({ k: P.k, l: P.l, nid: P.nid })); if (pl.undo.length > 30) pl.undo.shift(); }
function geaendert() { pl.zug = null; planGeaendert(pl.P); pl.P.abgleich = 1; plMale(); speichern(); }
function plStatus() {
  const P = pl.P; $('#plan_an').checked = P.an; $('#pltempo').textContent = tempo ? tempo + '×' : '▶ Weiter'; $('#plund').disabled = !pl.undo.length;
  $('#plst').innerHTML = pl.zug ? '<b class="gold">Kette verschieben:</b> an einem Baustein ziehen, zum Beenden daneben tippen' : pl.von ? 'Jetzt den Punkt am anderen Baustein antippen' : P.sicherung ? '<b class="nein">Sicherung ausgelöst:</b> Der Plan hat sich selbst dauernd geschaltet' : !tempo ? '<b class="gold">Spiel pausiert</b> · ' + uhr(S.t) + ' Uhr' : P.an ? '<b class="ja">Läuft</b> · ' + uhr(S.t) + ' Uhr' : '<b class="gold">Probelauf:</b> zeigt Signale, schaltet nichts · ' + uhr(S.t) + ' Uhr';
}
function plLage() { $('#plg').setAttribute('transform', `translate(${pl.x} ${pl.y}) scale(${pl.z})`); const q = $('#plr'); q.setAttribute('patternTransform', `translate(${pl.x} ${pl.y}) scale(${pl.z})`); }
function plFrei() { // sichtbare Fläche neben bzw. über dem Blatt
  const r = $('#pls').getBoundingClientRect(), b = $('#plb').getBoundingClientRect(), da = !$('#plb').hidden, quer = da && b.width < r.width - 10; return { width: quer ? r.width - b.width : r.width, height: da && !quer ? r.height - b.height : r.height - ($('#plkt').hidden || quer ? 0 : $('#plkt').offsetHeight) };
}
function plZeige(n) { // Baustein ins Sichtfeld schieben
  const f = plFrei(), x = pl.x + n.x * pl.z, y = pl.y + n.y * pl.z, w = PB(n) * pl.z, h = PH * pl.z; if (x < 14) pl.x += 14 - x; else if (x + w > f.width - 14) pl.x -= x + w - f.width + 14; if (y < 44) pl.y += 44 - y; else if (y + h > f.height - 12) pl.y -= y + h - f.height + 12; plLage();
}
function plFit(min = .72) {
  const r = plFrei(), K = pl.P.k; if (!K.length) { pl.z = 1; pl.x = 20; pl.y = 60; return plLage(); }
  const x0 = Math.min(...K.map(n => n.x)) - 22, x1 = Math.max(...K.map(n => n.x + PB(n))) + 22, y0 = Math.min(...K.map(n => n.y)) - 16, y1 = Math.max(...K.map(n => n.y)) + PH + 16, h = r.height - 44;
  pl.z = clamp(Math.min(r.width / (x1 - x0), h / (y1 - y0)), min, 1.15); pl.x = (x1 - x0) * pl.z > r.width ? -x0 * pl.z : (r.width - (x0 + x1) * pl.z) / 2; pl.y = (y1 - y0) * pl.z > h ? 40 - y0 * pl.z : 36 + (h - (y0 + y1) * pl.z) / 2; plLage();
}
const kurve = (x1, y1, x2, y2) => { const d = x2 > x1 + 20 ? Math.max(28, (x2 - x1) / 2) : 70; return `M${x1} ${y1}C${x1 + d} ${y1} ${x2 - d} ${y2} ${x2} ${y2}`; };
function plMale() {
  const P = pl.P, sel = pl.sel, von = pl.von; let h = ''; pl.hin = planHinweise(P); const warn = {}; pl.hin.forEach(x => warn[x.id] = 1);
  P.l.forEach((l, i) => { const a = plN(l.a), b = plN(l.b); if (!a || !b) return; const d = kurve(a.x + PB(a), a.y + PH / 2, b.x, b.y + portY(b, l.p)); h += `<path class="pli ${sel && sel.l === i ? 'sel' : ''}" data-von="${l.a}" d="${d}"/><path class="plh" data-l="${i}" d="${d}"/>`; });
  h += '<path id="plzieh" class="pli zieh" d=""/>';
  P.k.forEach(n => {
    const w = PB(n), L = LOGIK[n.t], art = L ? 'log' : n.t === 'out' ? 'aus' : 'ein', fehlt = n.t !== 'wenn' && n.t !== 'ist' && !(L && L.hyst) && !P.l.some(l => l.b === n.id);
    h += `<g class="plk ${art} ${sel && sel.n === n.id ? 'sel' : ''} ${pl.zug && pl.zug.has(n.id) ? 'mit' : ''}" data-n="${n.id}" transform="translate(${n.x} ${n.y})"><rect width="${w}" height="${PH}" rx="11"/>`;
    if (L) h += `<text x="${w / 2}" y="18" class="t1" text-anchor="middle">${esc(L.name)}</text><text x="${w / 2}" y="43" class="t3" text-anchor="middle" data-w="${n.id}">${esc(plWertText(n))}</text>`;
    else { const z = kuerze(knText(n), 19); h += `<text x="14" y="15" class="t0">${n.t === 'wenn' ? 'EREIGNIS' : n.t === 'ist' ? 'ZUSTAND' : (n.nach ? 'nach ' + minText(n.nach) : 'AUSGANG') + (gegen(n.a) ? n.a.typ === 'fmotor' ? (n.f === 'nichts' ? ' · bleibt offen' : ' · geht mit zu') : n.f === 'nichts' ? ' · bleibt an' : ' · geht mit aus' : '')}</text>` + z.map((q, i) => `<text x="14" y="${(z.length > 1 ? 31 : 38) + i * 16}" class="t2">${esc(q)}</text>`).join(''); }
    planPorts(n).forEach((q, i) => { h += `<circle class="po ${fehlt ? 'leer' : ''} ${von && von.seite === 'e' && von.id === n.id && von.p === i ? 'sel' : ''}" cx="0" cy="${portY(n, i)}" r="7"/>${q ? `<text x="13" y="${portY(n, i) + 4}" class="t0">${q}</text>` : ''}`; });
    if (n.t !== 'out') h += (L && L.neg ? `<circle class="neg" cx="${w}" cy="${PH / 2}" r="11"/>` : '') + `<circle class="po ${von && von.seite === 'a' && von.id === n.id ? 'sel' : ''}" cx="${w}" cy="${PH / 2}" r="7"/>`; if (warn[n.id]) h += `<circle cx="${w - 8}" cy="2" r="9" class="wa"/><text x="${w - 8}" y="6.500" class="wat" text-anchor="middle">!</text>`; h += '</g>';
  });
  $('#plg').innerHTML = h; plKlartext(); pl.live = 0; plStatus(); plLicht();
}
function plKlartext() { // Leiste unten: was macht der Plan?
  const P = pl.P, outs = P.k.filter(n => n.t === 'out').sort((a, b) => a.y - b.y), e = $('#plkt'), n = pl.hin.length, weg = planHinweise(P, true).length - n; e.hidden = !P.k.length;
  let zu0 = false; try { zu0 = localStorage.getItem('smarthome40_klartext') === 'zu'; } catch (x) { }
  e.className = zu0 ? 'zu' : ''; const t = e.scrollTop;
  e.innerHTML = `<button id="plktb"><b>Klartext</b>${n ? `<em>${n} ${n === 1 ? 'Hinweis' : 'Hinweise'}</em>` : ''}<i>${zu0 ? 'zeigen' : 'einklappen'}</i></button>` + (zu0 ? '' : (outs.length ? outs.map(o => `<button class="sa" data-hn="${o.id}">${esc(planAusgangSatz(P, o))}</button>`).join('') : '<p>Noch kein Ausgang. Der Plan bewirkt bisher nichts.</p>') + pl.hin.map((h, i) => `<div class="hinz"><button class="hin" data-hn="${h.id}">⚠️ ${esc(h.t)}</button><button class="hx" data-hx="${i}" aria-label="Hinweis ausblenden">✕</button></div>`).join('') + (weg ? `<button class="hzeig" id="plhz">${weg} ausgeblendete${weg === 1 ? 'n Hinweis' : ' Hinweise'} zeigen</button>` : ''));
  e.scrollTop = t; $('#plktb').onclick = () => { try { localStorage.setItem('smarthome40_klartext', zu0 ? 'auf' : 'zu'); } catch (x) { } plKlartext(); plFit(); };
  e.querySelectorAll('[data-hx]').forEach(b => b.onclick = () => { const h = pl.hin[+b.dataset.hx], k = h && plN(h.id); if (!k) return; k.still = [...(k.still || []), h.t]; speichern(); plMale(); });
  if ($('#plhz')) $('#plhz').onclick = () => { P.k.forEach(k => delete k.still); speichern(); plMale(); };
  e.querySelectorAll('[data-hn]').forEach(b => b.onclick = () => { const k = plN(+b.dataset.hn); if (!k) return; pl.von = null; pl.sel = { n: k.id }; plMale(); plKnotenBlatt(k); });
}
function plSatz(n) { const w = pl.hin.filter(h => h.id === n.id).map(h => `<p class="hinweis">⚠️ ${esc(h.t)}</p>`).join(''); return `<p class="satz">${esc(n.t === 'out' ? planAusgangSatz(pl.P, n) : 'Signal an, wenn ' + planSatz(pl.P, n, false, null) + '.')}</p>` + w; }
function plWertText(n) { const L = LOGIK[n.t], s = n.s || {}; return L.zeit ? L.z + ' ' + minText(n.m) : L.zahl ? (s.c || 0) + ' / ' + n.n : L.hyst ? n.an + '° / ' + n.aus + '°' : L.z; }
function plLicht() { const an = {}; pl.P.k.forEach(n => an[n.id] = !!(n.s && n.s.o)); $('#plg').querySelectorAll('[data-von]').forEach(e => e.classList.toggle('an', !!an[e.dataset.von])); $('#plg').querySelectorAll('[data-n]').forEach(e => e.classList.toggle('an', !!an[e.dataset.n])); $('#plg').querySelectorAll('[data-w]').forEach(e => { const n = plN(+e.dataset.w); if (n && LOGIK[n.t].zahl) e.textContent = plWertText(n); }); }
function plLive(t) { if (!pl || t - pl.live < 120) return; pl.live = t; plLicht(); plStatus(); }

/* ---------- Finger ---------- */
function plZug(n) { pl.zug = new Set(kette(pl.P, n, true).map(k => k.id)); pl.sel = pl.von = null; plBlatt(''); plMale(); }
function plGesten() {
  const svg = $('#pls'), F = new Map(); let g = null;
  const lokal = e => { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, welt = p => ({ x: (p.x - pl.x) / pl.z, y: (p.y - pl.y) / pl.z });
  const amPort = (w, nur) => { let best = null, bd = Math.max(20, 22 / pl.z) * (nur ? 1.7 : 1); pl.P.k.forEach(n => { const pr = (seite, p, x, y) => { if (nur && nur !== seite) return; const innen = seite === 'e' ? w.x - x : x - w.x; if (!nur && innen > 16) return; const d = Math.hypot(w.x - x, w.y - y); if (d < bd) { bd = d; best = { id: n.id, seite, p, d }; } }; planPorts(n).forEach((q, i) => pr('e', i, n.x, n.y + portY(n, i))); if (n.t !== 'out') pr('a', 0, n.x + PB(n), n.y + PH / 2); }); return best; };
  const amKnoten = w => [...pl.P.k].reverse().find(n => w.x >= n.x - 4 && w.x <= n.x + PB(n) + 4 && w.y >= n.y - 4 && w.y <= n.y + PH + 4);
  const verbinde = (a, b) => { if (!a || !b || a.seite === b.seite) return false; if (a.id === b.id) { toast('Ein Baustein kann nicht mit sich selbst verbunden sein', 'fehler'); return false; } const [aus, ein] = a.seite === 'a' ? [a, b] : [b, a]; merk(); if (!planLinie(pl.P, { id: aus.id }, { id: ein.id }, ein.p)) { pl.undo.pop(); toast('Die Linie gibt es schon', 'fehler'); } pl.von = null; geaendert(); return true; };
  const zielPort = (w, von) => { const s = von.seite === 'a' ? 'e' : 'a', p = amPort(w, s); if (p) return p; const n = amKnoten(w); if (!n) return null; if (s === 'a') return n.t === 'out' ? null : { id: n.id, seite: 'a', p: 0 }; return planPorts(n).length ? { id: n.id, seite: 'e', p: planPorts(n).length > 1 && w.y > n.y + PH / 2 ? 1 : 0 } : null; };
  svg.onpointerdown = e => {
    if (g) clearTimeout(g.uhr); e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); try { svg.setPointerCapture(e.pointerId); } catch (x) { } const p = lokal(e); F.set(e.pointerId, p);
    if (F.size === 2) { const [a, b] = [...F.values()]; if (g && g.art === 'linie') $('#plzieh').setAttribute('d', ''); g = { art: 'zoom', d: Math.hypot(a.x - b.x, a.y - b.y), z: pl.z, m: welt({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) }; return; }
    if (F.size > 2) return; const w = welt(p), l0 = e.target.dataset && e.target.dataset.l; let po = amPort(w); if (po && l0 != null && po.d > 15 / pl.z) po = null; // Mitte einer kurzen Linie
    let n = po ? null : amKnoten(w); const l = l0;
    if (pl.zug) { const k = amKnoten(w) || (po && plN(po.id)) || (l0 != null && plN(pl.P.l[+l0].a)); if (k && pl.zug.has(k.id)) { n = k; po = null; } } // in der Kette zählt jede Stelle als Griff
    g = { art: po ? 'linie' : n ? 'knoten' : 'schieben', po, n, l, p0: p, w0: w, x: pl.x, y: pl.y, nx: n && n.x, ny: n && n.y, los: false };
    if (n && !pl.zug && !pl.von) { const h = g; h.uhr = setTimeout(() => { if (g === h && !h.los && F.size === 1 && kette(pl.P, n, true).length > 1) { plZug(n); h.lang = true; if (navigator.vibrate) navigator.vibrate(12); } }, 420); } // lange halten = ganze Kette
  };
  svg.onpointermove = e => {
    if (!F.has(e.pointerId) || !g) return; const p = lokal(e); F.set(e.pointerId, p);
    if (g.art === 'zoom') { if (F.size < 2) return; const [a, b] = [...F.values()], z = clamp(g.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, g.d), .3, 2.2); pl.z = z; pl.x = (a.x + b.x) / 2 - g.m.x * z; pl.y = (a.y + b.y) / 2 - g.m.y * z; return plLage(); }
    if (!g.los && Math.hypot(p.x - g.p0.x, p.y - g.p0.y) < 7) return; if (!g.los) { g.los = true; clearTimeout(g.uhr); if (g.art === 'knoten') { merk(); if (pl.zug && pl.zug.has(g.n.id)) g.alle = pl.P.k.filter(k => pl.zug.has(k.id)).map(k => [k, k.x, k.y]); else pl.zug = null; } } const w = welt(p);
    if (g.art === 'schieben') { pl.x = g.x + p.x - g.p0.x; pl.y = g.y + p.y - g.p0.y; plLage(); }
    else if (g.alle) { const dx = Math.round((w.x - g.w0.x) / 10) * 10, dy = Math.round((w.y - g.w0.y) / 10) * 10; if (dx !== g.dx || dy !== g.dy) { g.dx = dx; g.dy = dy; g.alle.forEach(([k, x, y]) => { k.x = x + dx; k.y = y + dy; }); plMale(); } }
    else if (g.art === 'knoten') { g.n.x = Math.round((g.nx + w.x - g.w0.x) / 10) * 10; g.n.y = Math.round((g.ny + w.y - g.w0.y) / 10) * 10; plMale(); }
    else { const n = plN(g.po.id), a = g.po.seite === 'a'; $('#plzieh').setAttribute('d', a ? kurve(n.x + PB(n), n.y + PH / 2, w.x, w.y) : kurve(w.x, w.y, n.x, n.y + portY(n, g.po.p))); }
  };
  const ende = e => {
    if (!F.has(e.pointerId)) return; const p = lokal(e), w = welt(p); F.delete(e.pointerId); const h = g; if (h) clearTimeout(h.uhr); if (F.size) return; g = null; if (!h || h.art === 'zoom') return;
    if (e.type === 'pointercancel') { $('#plzieh').setAttribute('d', ''); return; }
    if (h.los) { if (h.art === 'linie') { $('#plzieh').setAttribute('d', ''); const z = zielPort(w, h.po); if (z) verbinde(h.po, z); } else if (h.art === 'knoten') { speichern(); if (h.lang) { pl.zug = null; plMale(); } } return; }
    if (h.lang) return; // gehalten, aber nicht gezogen: Kette bleibt markiert
    if (pl.zug) { const war = h.n && pl.zug.has(h.n.id); pl.zug = null; if (!war) { plMale(); if (!h.n) return; } }
    if (pl.von) { const z = zielPort(w, pl.von); if (z && verbinde(pl.von, z)) return; pl.von = null; plMale(); if (!h.po) return; }
    if (h.po) { pl.von = h.po; pl.sel = null; plBlatt(''); return plMale(); }
    if (h.n) { pl.sel = { n: h.n.id }; plMale(); return plKnotenBlatt(h.n); }
    if (h.l != null) { pl.sel = { l: +h.l }; plMale(); plBlatt(`<div class="zeile"><b>Linie</b><button class="weg" data-plz aria-label="Schließen">✕</button></div><button class="neben rotT" id="pllw">Linie löschen</button>`); $('#pllw').onclick = () => { merk(); pl.P.l.splice(pl.sel.l, 1); pl.sel = null; plBlatt(''); geaendert(); }; return; }
    pl.sel = null; plBlatt(''); plMale();
  };
  svg.onpointerup = ende; svg.onpointercancel = ende;
  svg.onwheel = e => { e.preventDefault(); const p = lokal(e), w = welt(p); pl.z = clamp(pl.z * (e.deltaY < 0 ? 1.1 : .9), .3, 2.2); pl.x = p.x - w.x * pl.z; pl.y = p.y - w.y * pl.z; plLage(); };
}

/* ---------- Unteres Blatt ---------- */
function plBlatt(h) { const b = $('#plb'); $('#plkt').style.visibility = h ? 'hidden' : ''; b.hidden = !h; b.innerHTML = h; b.querySelectorAll('[data-plz]').forEach(x => x.onclick = () => { pl.sel = null; plBlatt(''); plMale(); if (pl.frisch) { pl.frisch = 0; plFit(); } }); }
function plNeuerKnoten(o) {
  merk(); const r = $('#pls').getBoundingClientRect(), P = pl.P; let x = Math.round(((r.width / 2 - pl.x) / pl.z - 70) / 10) * 10, y = Math.round(((r.height * .3 - pl.y) / pl.z) / 10) * 10;
  if (P.k.length) { const art = LOGIK[o.t] ? 1 : o.t === 'out' ? 2 : 0, g = P.k.filter(n => (LOGIK[n.t] ? 1 : n.t === 'out' ? 2 : 0) === art); if (g.length) { const u = g.reduce((a, b) => b.y > a.y ? b : a); x = u.x; y = u.y + 78; } else { const x0 = Math.min(...P.k.map(n => n.x)), x1 = Math.max(...P.k.map(n => n.x + PB(n))); y = Math.min(...P.k.map(n => n.y)); x = art === 0 ? x0 - 214 : x1 + 90; } }
  while (P.k.some(n => Math.abs(n.x - x) < 100 && Math.abs(n.y - y) < 64)) y += 78;
  const n = planKnoten(P, Object.assign({ x, y }, o)); pl.sel = { n: n.id }; pl.frisch = 1; geaendert(); plKnotenBlatt(n);
}
function plRaum(M, o) { // neuer Baustein übernimmt den Raum, an dem gerade gearbeitet wird
  const w = [...pl.P.k].reverse().map(n => (n.a || n.b || n).r).find(Boolean), d = M[o.typ]; if (w && o.r && (d.raum ? raeumeMit(d.raum) : d.rr ? sicht() : WARM).includes(w)) o.r = w; return o;
}
function plPalette() {
  const t = pl.tab, zeile = (d, name, text, zu) => `<button class="plz" ${d} ${zu ? 'disabled' : ''}><b>${esc(name)}</b><span>${esc(text)}</span>${zu ? `<em>${esc(zu)}</em>` : ''}</button>`; let h = '';
  if (t === 'ein') h = '<h3>Ereignisse: kurzes Signal</h3>' + Object.keys(WENN).filter(k => verfuegbar(WENN[k])).map(k => zeile(`data-neu="wenn.${k}"`, WENN[k].name, HILFE.wenn[k])).join('') + '<h3>Zustände: Signal, solange es stimmt</h3>' + Object.keys(UND).filter(k => verfuegbar(UND[k])).map(k => zeile(`data-neu="ist.${k}"`, UND[k].name, HILFE.und[k])).join('');
  else if (t === 'log') h = Object.entries(LOGIK).map(([k, L]) => { const da = !L.hat || S.hat[L.hat], i = SHOP.find(q => q.id === L.hat), kein = L.hyst && !raeumeMit('therm').length; return zeile(`data-neu="${k}"`, L.name, L.kurz, !da ? 'Im Shop: ' + preis(i) : kein ? 'Braucht ein Thermostat' : ''); }).join('');
  else h = Object.keys(DANN_PLAN).filter(k => verfuegbar(DANN_PLAN[k])).map(k => zeile(`data-neu="out.${k}"`, DANN[k].name, HILFE.dann[k])).join('');
  plBlatt(`<div class="zeile"><div class="wahl breit" style="flex:1">${[['ein', 'Eingang'], ['log', 'Logik'], ['aus', 'Ausgang']].map(([k, n]) => `<button data-tab="${k}" class="${t === k ? 'an' : ''}">${n}</button>`).join('')}</div><button class="weg" data-plz aria-label="Schließen">✕</button></div>${h}`);
  $('#plb').scrollTop = 0; $('#plb').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { pl.tab = b.dataset.tab; plPalette(); });
  $('#plb').querySelectorAll('[data-neu]').forEach(b => b.onclick = () => {
    const [k, typ] = b.dataset.neu.split('.');
    if (k === 'wenn') plNeuerKnoten({ t: 'wenn', b: plRaum(WENN, std0(WENN, typ)) }); else if (k === 'ist') plNeuerKnoten({ t: 'ist', b: plRaum(UND, std0(UND, typ)) }); else if (k === 'out') plNeuerKnoten({ t: 'out', a: plRaum(DANN, std0(DANN, typ)), f: 'aus', nach: 0 });
    else plNeuerKnoten(Object.assign({ t: k }, LOGIK[k].zeit ? { m: 5 } : LOGIK[k].zahl ? { n: 3 } : LOGIK[k].hyst ? { r: raeumeMit('therm')[0], an: 18, aus: 21 } : {}));
  });
}
function plKnotenBlatt(n) {
  const L = LOGIK[n.t], M = n.t === 'wenn' ? WENN : n.t === 'ist' ? UND : DANN_PLAN, o = n.t === 'out' ? n.a : n.b, sl = (k, l, v) => `<select data-q="${k}">${opt(l, v)}</select>`; let h;
  if (L) h = `<div class="zeile"><h3>${L.name} ${frage('logik', n.t, L.name)}</h3><button class="weg" data-plz aria-label="Schließen">✕</button></div><p class="grau">${L.kurz}</p>` + (L.zeit ? `<label class="feld">Dauer${sl('m', VERZ.map(m => [m, minText(m)]), n.m)}</label>` : L.zahl ? `<label class="feld">Anzahl${sl('n', [2, 3, 4, 5, 6, 8, 10].map(x => [x, x + ' Signale']), n.n)}</label>` : L.hyst ? `<div class="paar">${sl('r', raeumeMit('therm').map(r => [r, RAUM[r].name]), n.r)}</div><div class="paar"><label class="feld">An unter${sl('an', GRAD.map(g => [g, g + ' °C']), n.an)}</label><label class="feld">Aus über${sl('aus', GRAD.map(g => [g, g + ' °C']), n.aus)}</label></div>` : '');
  else h = `<div class="zeile"><h3>${n.t === 'wenn' ? 'Ereignis' : n.t === 'ist' ? 'Zustand' : 'Ausgang'}</h3><button class="weg" data-plz aria-label="Schließen">✕</button></div>` + felder(M, o, 'x') + (n.t === 'out' ? (gegen(o) ? `<label class="feld">Wenn das Signal weggeht${sl('f', [['aus', o.typ === 'fmotor' ? 'wieder schließen' : 'wieder ausschalten'], ['nichts', 'nichts tun']], n.f)}</label>` : '') + `<label class="feld">Verzögert${sl('nach', [[0, 'sofort'], ...VERZ.map(m => [m, 'nach ' + minText(m)])], n.nach || 0)}</label>` : n.t === 'wenn' ? '<button class="neben" id="pltest">Signal testen</button>' : '');
  plBlatt(h + plSatz(n) + `<div class="paar"><button class="neben" id="plkop">Kopieren</button><button class="neben rotT" id="plweg">Löschen</button></div>${pl.P.l.some(l => l.a === n.id || l.b === n.id) ? '<div class="paar"><button class="neben" id="plzugb">Kette verschieben</button><button class="neben" id="plkette">Kette kopieren</button></div>' : ''}`);
  if ($('#plzugb')) $('#plzugb').onclick = () => plZug(n);
  if ($('#plkette')) $('#plkette').onclick = () => kettenFenster(n);
  const B = $('#plb'); plZeige(n);
  B.querySelectorAll('[data-p]').forEach(e => e.onchange = () => {
    const k = e.dataset.p.split('.').pop(); merk(); delete n.still; if (e.type === 'time') { const [a, b] = e.value.split(':'); if (e.value) o[k] = +a * 60 + +b; n.s = {}; return geaendert(); }
    if (k === 'typ') { const neu = std0(M === DANN_PLAN ? DANN : M, e.value, o.r); if (n.t === 'out') n.a = neu; else n.b = neu; } else o[k] = ['r', 'g', 'vgl', 'ort', 'tier'].includes(k) ? e.value : +e.value; n.s = {}; geaendert(); plKnotenBlatt(n);
  });
  B.querySelectorAll('[data-q]').forEach(e => e.onchange = () => { const k = e.dataset.q; merk(); delete n.still; n[k] = k === 'r' || k === 'f' ? e.value : +e.value; if (L && L.hyst && n.aus <= n.an) { n.aus = Math.min(28, n.an + 2); if (n.an >= 28) n.an = 26; toast('„Aus“ muss über „An“ liegen, ich habe es angepasst'); } if (n.t !== 'merker') n.s = {}; geaendert(); plKnotenBlatt(n); });
  if ($('#pltest')) $('#pltest').onclick = () => { (n.s = n.s || {}).bis = S.t + 1; if (!tempo) toast('Das Spiel steht auf Pause', 'fehler'); };
  $('#plkop').onclick = () => { const c = JSON.parse(JSON.stringify(n)); delete c.id; delete c.s; delete c.still; delete c.x; delete c.y; plNeuerKnoten(c); };
  $('#plweg').onclick = () => { merk(); pl.P.k = pl.P.k.filter(q => q !== n); pl.P.l = pl.P.l.filter(l => l.a !== n.id && l.b !== n.id); pl.sel = null; plBlatt(''); geaendert(); };
}

/* ---------- Ganze Kette kopieren ---------- */
function kette(P, n, alles) { // alle Bausteine vor n (oder alle verbundenen)
  const da = new Set([n.id]), offen = [n.id]; while (offen.length) { const x = offen.pop(); P.l.forEach(l => { [[l.b, l.a], ...(alles ? [[l.a, l.b]] : [])].forEach(([von, zu]) => { if (von === x && !da.has(zu)) { da.add(zu); offen.push(zu); } }); }); }
  return P.k.filter(k => da.has(k.id));
}
const knDef = n => n.t === 'wenn' ? WENN[n.b.typ] : n.t === 'ist' ? UND[n.b.typ] : n.t === 'out' ? DANN[n.a.typ] : null;
const knTeil = n => n.t === 'out' ? n.a : n.b || n; // hier stehen Raum und Werte
const knRaeume = n => { const o = knTeil(n); return [o.r, o.ort].filter(r => RAUM[r]); };
function raumFehlt(K, von, nach) { // was braucht die Kette im neuen Raum, das es dort nicht gibt?
  const f = new Set(), G = { lampe: 'smarte Lampe', melder: 'Bewegungsmelder', rollo: 'Rollomotor', therm: 'Thermostat', fmotor: 'Fenstermotor', luefter: 'Lüfter', luft: 'Luftsensor' };
  K.forEach(n => { const o = knTeil(n), D = knDef(n); if (o.r === von) { const p = D ? D.raum : 'therm'; if (p) { if (!hatRaum(p, nach)) f.add(G[p]); } else if (D.fr && !WARM.includes(nach)) f.add('Fenster'); } if (o.ort === von && !ORTE.some(x => x[0] === nach)) f.add('Musik'); }); return [...f];
}
function ketteKopieren(P, K, raum, neu) { // raum = { alter Raum: neuer Raum }, neu = eigener Plan
  const Z = neu ? planNeu('') : P, id = {}, y0 = Math.min(...K.map(n => n.y)), x0 = Math.min(...K.map(n => n.x)), dy = neu ? -y0 : Math.ceil((Math.max(...P.k.map(n => n.y)) - y0 + 108) / 10) * 10, dx = neu ? -x0 : 0;
  const linien = P.l.filter(l => K.some(n => n.id === l.a) && K.some(n => n.id === l.b)), neue = K.map(n => { const c = JSON.parse(JSON.stringify(n)), o = knTeil(c); delete c.s; delete c.still; id[n.id] = c.id = Z.nid++; c.x += dx; c.y += dy; if (raum[o.r]) o.r = raum[o.r]; if (raum[o.ort]) o.ort = raum[o.ort]; return c; });
  Z.k.push(...neue); linien.forEach(l => Z.l.push({ a: id[l.a], b: id[l.b], p: l.p })); planGeaendert(Z);
  if (neu) { const w = Object.keys(raum).filter(r => raum[r] !== r); let t = P.name; w.forEach(r => t = t.replace(RAUM[r].name, RAUM[raum[r]].name)); if (t === P.name) t = P.name.slice(0, 26) + ' ' + (w.length ? RAUM[raum[w[0]]].name : 'Kopie'); Z.name = t.slice(0, 40); }
  return Z;
}
function kettenFenster(n) {
  const P = pl.P, platz = S.regeln.length + S.plaene.length < anzahl('platz'), w = { alles: kette(P, n).length < 2, neu: false, raum: {} }; blatt = true;
  const male2 = () => {
    const K = kette(P, n, w.alles), R = [...new Set(K.flatMap(knRaeume))], wahl2 = (k, l) => `<div class="wahl breit">${l.map(([v, t, zu]) => `<button data-kw="${k}" data-v="${v}" class="${String(+w[k]) === String(v) ? 'an' : ''}" ${zu ? 'disabled' : ''}>${t}</button>`).join('')}</div>`, bis = kette(P, n).length, ges = kette(P, n, true).length;
    $('#dialog').innerHTML = `<div class="dbox"><h2>Kette kopieren</h2><div class="feld">Was${wahl2('alles', [[0, 'Weg bis hier (' + bis + ')', bis < 2], [1, 'Alles Verbundene (' + ges + ')']])}</div>
      ${R.map(r => { const l = sicht().filter(q => q !== r).map(q => { const f = raumFehlt(K, r, q); return [q, RAUM[q].name + (f.length ? ' – fehlt: ' + f.join(', ') : ''), f.length]; }); if (!l.some(q => q[0] === w.raum[r] && !q[2])) delete w.raum[r]; return `<label class="feld">Raum ${esc(RAUM[r].name)} wird zu<select data-kr="${r}">${opt([[r, RAUM[r].name + ' (gleich lassen)'], ...l.sort((a, b) => !!a[2] - !!b[2])], w.raum[r] || r)}</select></label>`; }).join('')}
      <div class="feld">Wohin${wahl2('neu', [[0, 'In diesen Plan'], [1, platz ? 'Neuer Plan' : 'Kein Platz frei', !platz]])}</div>
      <button class="haupt" id="kja">${K.length} Bausteine kopieren</button><button class="neben" id="knein">Abbrechen</button></div>`; $('#dialog').hidden = false;
    $('#dialog').querySelectorAll('[data-kw]').forEach(b => b.onclick = () => { w[b.dataset.kw] = !!+b.dataset.v; male2(); });
    $('#dialog').querySelectorAll('[data-kr]').forEach(e => e.onchange = () => { w.raum[e.dataset.kr] = e.value; });
    $('#knein').onclick = zu; $('#kja').onclick = () => {
      if (w.neu) { const Z = ketteKopieren(P, K, w.raum, true); S.plaene.push(Z); zu(); speichern(); plAuf(Z.id); return toast('Neuer Plan angelegt, er ist noch aus'); }
      merk(); ketteKopieren(P, K, w.raum, false); pl.sel = pl.von = null; zu(); plBlatt(''); geaendert(); plFit(.3); plStatus(); toast(K.length + ' Bausteine kopiert');
    };
  }; male2();
}
window.addEventListener('resize', () => { if (pl) setTimeout(() => pl && plFit(), 120); });
