'use strict';
/* SmartHome 4.0 – Oberfläche */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zahl = n => Math.floor(n).toLocaleString('de-DE');
const std = m => Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0');
let wahl = 1; // 1 = Hauptfigur, 2 = Partner (nur Anzeige)
const pers = () => wahl === 2 && S.p2 ? S.p2 : S.f;
let tempo = 1, offen = null, blatt = null, ed = null, letzte = 0, bereit = false;
const wartend = [];

function setTempo(t) { tempo = t; document.querySelectorAll('#tempo button').forEach(b => b.classList.toggle('an', +b.dataset.t === t)); }
function toast(txt, art) { const d = document.createElement('div'); d.className = 'toast ' + (art || ''); d.textContent = txt; $('#toasts').append(d); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), art === 'fehler' ? 4200 : 2600); }

/* ---------- Hauptansicht ---------- */
const BED = [['energie', 'Energie'], ['satt', 'Satt'], ['blase', 'Blase'], ['hygiene', 'Hygiene'], ['laune', 'Laune']];
function status() {
  const s = S.f.plan[0]; if (!s) return 'überlegt'; if (S.f.wedel) return 'fuchtelt im Dunkeln';
  if (s.k === 'akt') return AKT[s.id].text; if (s.k === 'schalt') return 'drückt den Lichtschalter'; if (s.k === 'anstehen') return 'wartet vorm Bad'; if (s.k === 'tuer') return 'öffnet der Katze'; if (s.k === 'kurbel') return 'kurbelt am Rollo'; if (s.k === 'tasse') return 'wartet auf den Kaffee'; if (s.k === 'licht') return 'wartet kurz auf Licht';
  if (s.k === 'fenster') return s.z ? 'lüftet' : 'macht das Fenster zu'; if (s.k === 'dreh') return 'dreht an der Heizung';
  if (s.k === 'raus') return { gassi: 'geht Gassi', arbeit: 'ist auf der Arbeit', salon: 'ist im Waschsalon', tonne: 'bringt die Tonne raus', hof: 'ist auf dem Wertstoffhof', rein: 'holt die Tonnen rein' }[s.was];
  if (s.k === 'geh') { const n = S.f.plan.find(x => x.k === 'akt' || x.k === 'schalt' || x.k === 'kurbel'); if (n) return n.k === 'schalt' ? 'läuft zum Lichtschalter' : n.k === 'kurbel' ? 'läuft zum Rollo' : 'ist unterwegs'; }
  return 'ist unterwegs';
}
function hud() {
  $('#uhr').textContent = uhr(S.t); $('#tag').textContent = TAGE[wochentag()] + ' · Tag ' + tagNr();
  $('#punkte').textContent = zahl(S.punkte); $('#name').textContent = pers().name; $('#status').textContent = als(pers(), status);
  const zw = S.p2 ? leute().find(p => p !== pers()) : null; $('#figW').hidden = !zw; if (zw) $('#figW').textContent = '⇄ ' + zw.name + ' ' + als(zw, status);
  $('#etagen').hidden = !S.hat.dach; if (S.hat.dach && $('#etagen')._k !== S.hat.keller) { $('#etagen')._k = S.hat.keller; $('#etagen').innerHTML = [['', 'Alle'], [-1, 'DG'], [0, 'OG'], [1, 'EG'], ...(S.hat.keller ? [[2, 'KG']] : [])].map(([f, n]) => `<button data-et="${f}">${n}</button>`).join(''); document.querySelectorAll('[data-et]').forEach(b => b.onclick = () => etage(b.dataset.et === '' ? null : +b.dataset.et)); }
  BED.forEach(([k]) => { const v = pers().b[k], e = $('#b_' + k); e.style.width = v + '%'; e.className = v < 20 ? 'rot' : v < 45 ? 'gelb' : ''; });
  $('#z_hand').textContent = S.tag.hand; $('#z_spar').textContent = S.tag.gespart; $('#z_frei').textContent = std(S.tag.frei);
  const z = ZIELE.find(z => !S.ziele[z[0]]); $('#ziel').textContent = z ? mitName(z[1]) : 'Alle Ziele geschafft'; $('#zielP').textContent = z ? '+' + z[2] : '';
  const l = S.log[0]; haushaltLeiste();
  $('#ticker').innerHTML = l ? '<b>' + uhr(l.t) + '</b> ' + esc(l.x) : 'Noch nichts passiert';
  $('#shopPunkt').hidden = !SHOP.some(i => !shopVoll(i) && preis(i) <= S.punkte && !gesperrt(i));
}

function haushaltLeiste() {
  const H = S.H, mv = Math.max(...Object.values(H.tonne).map(o => o.v)), mo = S.t >= H.ab - 1440 ? morgenArten().filter(a => !H.tonne[a].draus) : [], alarm = mo.length && tagMin() >= 1020;
  const l = [['🧺', H.korb], ['🍽️', H.geschirr], ['🧹', H.staub], ['🗑️', alarm ? 100 : mv], ...(tierWahl().length ? [['🐾', 100 - Math.min(...tierWahl().map(k => S.tiere[k].napf))]] : [])], t = l.map(([i, v]) => `<span class="${v >= 80 ? 'rot' : v >= 50 ? 'gelb' : ''}">${i}<i><b style="width:${Math.round(v)}%"></b></i></span>`).join('');
  if (haushaltLeiste.t !== t) { haushaltLeiste.t = t; $('#haushalt').innerHTML = t; }
}
function maleHaushalt() {
  titel('Haushalt', zumehr); const H = S.H, st = { leer: 'leer', voll: 'beladen', laeuft: 'läuft', fertig: 'fertig, wartet aufs Ausräumen', offen: 'bereit', dock: 'steht an der Ladestation', klemmt: 'klemmt an einer Socke' };
  const bal = (n, v) => `<div class="hz"><span>${n}</span><div class="balken"><i class="${v >= 80 ? 'rot' : v >= 50 ? 'gelb' : ''}" style="width:${v}%"></i></div><em>${Math.round(v)} %</em></div>`;
  const ger = Object.keys(GER).filter(g => g === 'wm' || g === 'tr' ? S.hat.keller : S.hat[g]);
  $('#inhalt').innerHTML = (S.t < H.ab ? '<p class="grau">Der Haushalt meldet sich erst nach den ersten Tagen.</p>' : '') + `<div class="karte">${bal('Wäschekorb', H.korb)}${bal('Geschirr', H.geschirr)}${bal('Staub', H.staub)}</div><h2>Mülltonnen</h2><div class="karte">${Object.keys(TONNEN).map(a => bal(TONNEN[a][0], H.tonne[a].v) + `<p>Abholung ${TAGE[S.cfg.abhol[a]]} um 6:30 Uhr${H.tonne[a].draus ? ', <span class="ja">steht draußen</span>' : ''}</p>`).join('')}</div><button class="neben" data-mu2="tonne">Tonne rausstellen</button><button class="neben" data-mu2="hof">Zum Wertstoffhof (90 Min)</button>` +
    `<h2>Klima</h2><div class="karte"><p>Draußen ${aussen().toFixed(0)} °C</p>${WARM.map(r => `<p><b>${RAUM[r].name}</b> ${S.hat['therm_' + r] ? S.temp[r].toFixed(1).replace('.', ',') + ' °C, eingestellt ' + S.heiz[r].soll + ' °C' : (S.temp[r] < 17 ? 'kühl' : S.temp[r] > 25 ? 'sehr warm' : 'angenehm') + ', Heizung ' + (S.heiz[r].soll > 10 ? 'auf' : 'zu')}${S.fen[r].auf ? ' · <span class="gold">Fenster offen</span>' : ''}</p>`).join('')}</div>` + luftKarte() +
    (ger.length ? '<h2>Geräte</h2>' + ger.map(g => `<div class="karte zeile"><div><b>${GER[g]}</b><p>${st[H[g].st]}${g === 'sm' && H.sm.st === 'offen' ? `, ${Math.round(H.sm.fuell)} % voll` : ''}${S.hat.mess && g !== 'robo' ? ` · ${verbrauch(g)} W` : ''}</p></div>${S.hat[g] ? `<button class="klein" data-st="${g}">Starten</button>` : ''}</div>`).join('') : '') + '<button class="neben" id="hneu">Aktualisieren</button>';
  document.querySelectorAll('[data-mu2]').forEach(b => b.onclick = () => { if (!jemandDaheim()) return toast('Gerade ist niemand zu Hause', 'fehler'); const e = als(helfer(), () => befehl(b.dataset.mu2)); if (typeof e === 'string') return toast(e, 'fehler'); auf(null); });
  $('#hneu').onclick = neuMalen; document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { geraetStart(b.dataset.st); neuMalen(); });
}
const luftWort = r => S.luftS[r] ? '<span class="nein">verbraucht</span>' : S.luftQ[r] > S.cfg.luftAb * .6 ? '<span class="gold">geht noch</span>' : '<span class="ja">gut</span>';
function luftKarte() { const l = LUFTRAUM.filter(r => S.hat['luft_' + r] || S.hat['luefter_' + r]); return l.length ? `<h2>Luft</h2><div class="karte">${l.map(r => `<p><b>${RAUM[r].name}</b> ${S.hat['luft_' + r] ? luftWort(r) + ', ' + Math.round(S.luftQ[r]) + ' % verbraucht' : 'kein Sensor'}${S.hat['luefter_' + r] ? ' · Lüfter ' + (S.lueft[r].an ? '<span class="ja">läuft</span>' : 'aus') : ''}</p>`).join('')}</div>` : ''; }
const tierOrt = k => { const t = S.tiere[k]; if (k === 'hamster') return t.rad ? 'dreht Runden im Rad' : 'schläft im Häuschen'; if (k === 'papagei') return 'sitzt im Käfig'; if (k === 'fische') return S.temp.wohn < 17 ? 'frieren' : 'schwimmen im Kreis'; if (t.raus) return 'ist draußen' + (t.will ? ' und will rein' : ''); if (t.robo) return 'fährt Saugroboter'; if (t.will) return 'will raus'; return (t.ziel ? 'läuft ' : 'liegt ') + (RAUM[tierRaum(t)] || RAUM.wohn).im.replace(/^im /, t.ziel ? 'durchs ' : 'im ').replace(/^in der /, t.ziel ? 'durch die ' : 'in der ').replace('durchs Flur', 'durch den Flur').replace('durchs Keller', 'durch den Keller').replace('durchs Hobbyraum', 'durch den Hobbyraum'); };
function maleTiere() {
  titel('Haustiere', zumehr); $('#inhalt').innerHTML = tierWahl().map(k => { const t = S.tiere[k], v = Math.round(t.napf); return `<div class="karte"><div class="zeile"><span class="ic">${TIERE[k][0]}</span><input data-tn="${k}" maxlength="14" value="${esc(t.name)}" aria-label="Name"></div><p>${tierOrt(k)}</p><div class="hz"><span>Napf</span><div class="balken"><i class="${v < LEER ? 'rot' : v < 40 ? 'gelb' : ''}" style="width:${v}%"></i></div><em>${v} %</em></div>${k === 'hund' ? `<p>Runden heute: ${[0, 1, 2].map(i => ['morgens', 'nachmittags', 'abends'][i] + (S.tag['g' + i] ? ' <span class="ja">✓</span>' : ' –')).join(', ')}</p>` : ''}</div>`; }).join('') +
    (S.hat.klappe ? `<label class="feld quer">Katzenklappe offen<span class="schalter"><input type="checkbox" id="tkl" ${S.klappe ? 'checked' : ''}><i></i></span></label>` : '') + (S.hat.automat ? '<button class="haupt" id="tauto">Alle Näpfe füllen</button>' : '<button class="haupt" id="thand">Füttern lassen</button>') + '<button class="neben" id="tneu">Aktualisieren</button>';
  document.querySelectorAll('[data-tn]').forEach(e => e.onchange = () => { S.tiere[e.dataset.tn].name = e.value.trim() || TIERE[e.dataset.tn][1]; speichern(); neuMalen(); });
  if ($('#tkl')) $('#tkl').onchange = e => { setKlappe(e.target.checked); speichern(); }; $('#tneu').onclick = neuMalen;
  if ($('#tauto')) $('#tauto').onclick = () => { automat('alle', 'app'); toast('Näpfe gefüllt'); neuMalen(); };
  if ($('#thand')) $('#thand').onclick = () => { if (!jemandDaheim()) return toast('Gerade ist niemand zu Hause', 'fehler'); als(helfer(), () => befehl('fuettern')); auf(null); };
}
function geraetStart(g) { if (startGeraet(g, 'app')) toast(GER[g] + ' startet'); else toast(S.log[0].x, 'fehler'); }

/* ---------- Blätter (Tabs) ---------- */
function auf(name) { if (typeof plZu === 'function') plZu(true); if (name !== 'protokoll') sprung = null; offen = name; ed = null; document.querySelectorAll('nav button').forEach(b => b.classList.toggle('an', b.dataset.s === (name || 'haus'))); $('#blatt').hidden = !name; $('#blatt').classList.toggle('editor', false); if (name) { male(); $('#inhalt').scrollTop = 0; } }
function titel(t, zurueck) { $('#btitel').textContent = t; $('#bzurueck').hidden = !zurueck; $('#bzurueck').onclick = zurueck || null; }
function male() { ({ regeln: maleRegeln, geraete: maleShop, figur: maleFigur, mehr: maleMehr, protokoll: maleProtokoll, album: maleAlbum, ziele: maleZiele, verlauf: maleVerlauf, verwaltung: maleVerwaltung, haushalt: maleHaushalt, tiere: maleTiere, handgriffe: maleHand, hilfe: maleHilfe }[offen] || (() => { }))(); }

function maleRegeln() {
  if (ed) return maleEditor(); titel('Regeln');
  const n = S.regeln.length + S.plaene.length, p = anzahl('platz');
  $('#inhalt').innerHTML = `<p class="grau">${n} von ${p} Regelplätzen belegt</p>` + (n ? '' : `<div class="karte tipp"><b>So geht’s los</b><p>Im Bad hängen schon eine smarte Lampe und ein Bewegungsmelder. Bau zuerst: <b>Wenn</b> Bewegung im Bad, <b>dann</b> Lampe Bad 100 %.</p><p>Und wer macht das Licht wieder aus? Dafür hast du den zweiten Platz.</p></div>`) +
    S.regeln.map(R => { const e = undErgebnis(R); return `<div class="karte regel ${R.an ? '' : 'aus'}"><div class="zeile"><b>${esc(regelName(R))}</b><label class="schalter"><input type="checkbox" data-an="${R.id}" ${R.an ? 'checked' : ''} aria-label="Regel aktiv"><i></i></label></div>
      <p><span class="chip w">WENN</span> ${esc(wennText(R.wenn))}</p>${R.und.map((b, i) => `<p><span class="chip u">${i ? b.op : 'UND'}</span> ${esc(undText(b))} <em class="${bedWahr(b) ? 'ja' : 'nein'}">${bedWahr(b) ? 'gerade erfüllt' : 'gerade nicht erfüllt'}</em></p>`).join('')}
      <p><span class="chip d">DANN</span> ${esc(R.dann.map(dannText).join(', '))}</p><div class="zeile"><span class="grau">${R.n || 0}× ausgeführt</span>${S.hat.plan ? `<button class="klein" data-alsplan="${R.id}">Als Schaltplan</button>` : ''}<button class="klein" data-ed="${R.id}">Bearbeiten</button></div></div>`; }).join('') +
    `<button class="haupt" id="rneu" ${n >= p ? 'disabled' : ''}>${n >= p ? 'Kein Regelplatz frei' : 'Neue Regel'}</button>${n >= p ? '<button class="neben" id="rshop">Regelplatz im Shop kaufen</button>' : ''}<button class="neben" id="rprot">Protokoll öffnen</button>` +
    planListe(n, p) +
    (S.hat.szenen ? `<h2>Szenen</h2>${S.szenen.map(z => `<div class="karte"><b>${esc(z.name)}</b><p>${esc(z.dann.map(dannText).join(', '))}</p><div class="zeile"><button class="klein" data-szs="${z.id}">Starten</button><button class="klein" data-sze="${z.id}">Bearbeiten</button></div></div>`).join('')}<button class="neben" id="szneu" ${S.szenen.length >= 12 ? 'disabled' : ''}>Neue Szene</button>` : '');
  planListeBinden(n, p);
  if ($('#szneu')) $('#szneu').onclick = () => { ed = { szene: true, id: 0, name: '', und: [], dann: [std0(DANN)] }; male(); $('#inhalt').scrollTop = 0; };
  document.querySelectorAll('[data-szs]').forEach(e => e.onclick = () => { szeneStart(+e.dataset.szs, 'app', []); toast('Szene gestartet'); });
  document.querySelectorAll('[data-sze]').forEach(e => e.onclick = () => { ed = JSON.parse(JSON.stringify(szene(+e.dataset.sze))); ed.szene = true; male(); $('#inhalt').scrollTop = 0; });
  $('#rneu').onclick = () => { ed = { id: 0, name: '', an: true, wenn: std0(WENN), und: [], dann: [std0(DANN)] }; male(); $('#inhalt').scrollTop = 0; };
  if ($('#rshop')) $('#rshop').onclick = () => auf('geraete'); $('#rprot').onclick = () => { sprung = null; auf('protokoll'); };
  document.querySelectorAll('[data-an]').forEach(e => e.onchange = () => { S.regeln.find(R => R.id == e.dataset.an).an = e.checked; speichern(); male(); });
  document.querySelectorAll('[data-ed]').forEach(e => e.onclick = () => { ed = JSON.parse(JSON.stringify(S.regeln.find(R => R.id == e.dataset.ed))); male(); $('#inhalt').scrollTop = 0; });
}
function std0(M, typ, raumWunsch) { // Baustein mit Startwerten
  typ = typ || Object.keys(M).find(k => verfuegbar(M[k])); const d = M[typ], o = { typ };
  if (d.rr) o.r = raumWunsch && sicht().includes(raumWunsch) ? raumWunsch : 'wohn'; if (d.pers) o.p = d.pers === 2 ? 1 : 0;
  if (d.tier) o.tier = d.tier === 'alle' ? 'alle' : tierWahl('raus')[0];
  if (d.grad) { o.vgl = 'u'; o.grad = 19; } if (d.fr) o.r = WARM[0]; if (d.zw) o.z = d.zw[0][0]; if (d.sz) o.s = szenenWahl()[0][0]; if (d.soll) o.grad = 21; if (d.laut) { o.v = 20; o.ort = 'folgt'; }
  if (d.ger) o.g = gerMit(d)[0]; if (d.mess) o.w = 10; if (d.wart) o.m = 30;
  if (d.raum) { const l = raeumeMit(d.raum); o.r = l.includes(raumWunsch) ? raumWunsch : l[0]; }
  if (d.min) o.m = 15; if (d.zeit) o.t = 420; if (d.von) { o.a = 1320; o.b = 360; } if (d.dimm) o.v = 100; if (d.rz) o.z = 0; return o;
}
const szenenWahl = () => { const l = S.szenen.filter(z => !(ed && ed.szene && z.id === ed.id)).map(z => [z.id, z.name]); return l.length ? l : [[0, 'Noch keine Szene angelegt']]; };
const opt = (l, v) => l.map(([k, n, x]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''} ${x ? 'disabled' : ''}>${esc(n)}</option>`).join('');
const frage = (art, k, n) => `<button class="frage" data-fr="${art}.${k}" data-n="${esc(n)}" aria-label="Erklärung">?</button>`;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fr]'); if (!b) return; const [a, k] = b.dataset.fr.split('.'); dialog(`<h2>${esc(b.dataset.n)}</h2><p>${esc(mitName(a === 'logik' ? LOGIK[k].kurz : HILFE[a][k]))}</p>${a === 'logik' ? `<p class="grau">Beispiel: ${esc(LOGIK[k].bsp)}</p>` : ''}`, 'Alles klar'); });
function felder(M, o, pf) {
  const d = M[o.typ]; const f = (k, l) => `<select data-p="${pf}.${k}" aria-label="Auswahl">${opt(l, o[k])}</select>`, zt = (k) => `<input type="time" data-p="${pf}.${k}" value="${uhr(o[k])}" aria-label="Uhrzeit">`;
  const art = M === WENN ? 'wenn' : M === UND ? 'und' : 'dann';
  return `<div class="mitfrage"><select data-p="${pf}.typ" aria-label="Baustein">${opt(Object.keys(M).map(k => [k, M[k].name + (verfuegbar(M[k]) ? '' : ' 🔒'), !verfuegbar(M[k])]), o.typ)}</select>${frage(art, o.typ, M[o.typ].name)}</div><div class="paar">` +
    (d.rr ? f('r', sicht().map(r => [r, RAUM[r].name])) : '') + (d.pers ? f('p', [...(d.pers === 1 ? [[0, 'egal wer']] : []), [1, S.f.name], ...(S.p2 ? [[2, S.p2.name]] : [])]) : '') + (d.tier ? f('tier', [...(d.tier === 'alle' ? [['alle', M === DANN ? 'alle Näpfe' : 'irgendein Tier']] : []), ...tierWahl(d.tier).map(k => [k, S.tiere[k].name])]) : '') + (d.fr ? f('r', WARM.map(r => [r, RAUM[r].name])) : '') + (d.ger ? f('g', gerMit(d).map(g => [g, GER[g]])) : '') + (d.mess ? f('w', WATT.map(x => [x, x + ' Watt'])) : '') + (d.wart ? f('m', WARTE.map(x => [x, x < 60 ? x + ' Min' : x / 60 + ' Std'])) : '') + (d.raum ? f('r', raeumeMit(d.raum).map(r => [r, RAUM[r].name])) : '') + (d.min ? f('m', RUHE.map(x => [x, x + ' Min'])) : '') + (d.zeit ? zt('t') : '') + (d.von ? zt('a') + '<span>bis</span>' + zt('b') : '') + (d.dimm ? f('v', DIMM) : '') + (d.rz ? f('z', [[0, 'hoch'], [.5, 'halb'], [1, 'runter']]) : '') + (d.grad ? f('vgl', [['u', 'unter'], ['o', 'über']]) : '') + (d.grad || d.soll ? f('grad', GRAD.map(x => [x, x + ' °C'])) : '') + (d.zw ? f('z', d.zw) : '') + (d.laut ? f('v', LAUT) + f('ort', ORTE.filter(x => !RAUM[x[0]] || sicht().includes(x[0]))) : '') + (d.sz ? f('s', szenenWahl()) : '') + '</div>';
}
function maleEditor() {
  const Z = ed.szene; titel(Z ? (ed.id ? 'Szene bearbeiten' : 'Neue Szene') : ed.id ? 'Regel bearbeiten' : 'Neue Regel', () => { ed = null; male(); }); const maxB = anzahl('bed');
  const undMoeglich = Object.values(UND).some(verfuegbar);
  $('#inhalt').innerHTML = `<p class="grau">Das Spiel pausiert, solange du baust.</p>${Z ? `<label class="feld">Name<input id="ename" maxlength="24" value="${esc(ed.name || '')}" placeholder="z. B. Filmabend"></label>` : `<div class="karte bau w"><h3>WENN</h3>${felder(WENN, ed.wenn, 'wenn')}</div>`}
    ${ed.und.map((b, i) => `<div class="karte bau u"><div class="zeile"><h3>${i ? '' : 'UND'}</h3>${i ? `<div class="wahl"><button data-op="${i}" data-w="UND" class="${b.op !== 'ODER' ? 'an' : ''}">UND</button><button data-op="${i}" data-w="ODER" class="${b.op === 'ODER' ? 'an' : ''}" ${S.hat.oder ? '' : 'disabled'}>ODER${S.hat.oder ? '' : ' 🔒'}</button></div>` : ''}<button class="weg" data-weg="${i}" aria-label="Bedingung entfernen">✕</button></div>
      <button class="nicht ${b.nicht ? 'an' : ''}" data-nicht="${i}" ${S.hat.nicht ? '' : 'disabled'}>NICHT${S.hat.nicht ? '' : ' 🔒'}</button>${felder(UND, b, 'und.' + i)}</div>`).join('')}
    <button class="neben" id="undneu" ${Z ? 'hidden' : ''} ${ed.und.length >= maxB || !undMoeglich ? 'disabled' : ''}>${ed.und.length >= maxB ? 'Keine weitere Bedingung frei' : 'Bedingung hinzufügen'}</button>
    ${ed.und.length > 2 ? '<p class="grau">Bedingungen werden von oben nach unten verrechnet.</p>' : ''}
    ${ed.dann.map((a, i) => `<div class="karte bau d"><div class="zeile"><h3>${i ? 'UND DANN' : 'DANN'}</h3>${ed.dann.length > 1 ? `<button class="weg" data-dweg="${i}" aria-label="Aktion entfernen">✕</button>` : ''}</div>${felder(DANN, a, 'dann.' + i)}</div>`).join('')}
    ${ed.dann.some(a => a.typ === 'sagen' || a.typ === 'blink') && !Z && !themen(ed).length ? '<p class="hinweis">Diese Meldung hat kein Thema. Damit ' + esc(S.f.name) + ' weiß, worum es geht, nimm als Auslöser ein fertiges Gerät, den Verbrauch oder die Müllabfuhr.</p>' : ''}
    <button class="neben" id="dannneu" ${ed.dann.length >= 6 ? 'disabled' : ''}>Aktion hinzufügen</button>
    ${Z ? '' : `<label class="feld">Name (freiwillig)<input id="ename" maxlength="40" value="${esc(ed.name || '')}" placeholder="${esc(regelName(Object.assign({}, ed, { name: '' })))}"></label>`}
    <button class="haupt" id="esave">${Z ? 'Szene' : 'Regel'} speichern</button>${ed.id ? `<button class="neben rotT" id="edel">${Z ? 'Szene' : 'Regel'} löschen</button>` : ''}`;
  document.querySelectorAll('[data-p]').forEach(e => e.onchange = () => {
    const w = e.dataset.p.split('.'), k = w.pop(); let o = ed; const eltern = w.length === 2 ? ed[w[0]] : ed, key = w[w.length - 1]; w.forEach(x => o = o[x]);
    if (k === 'typ') { const M = w[0] === 'wenn' ? WENN : w[0] === 'und' ? UND : DANN; eltern[key] = Object.assign(std0(M, e.value, o.r), o.op ? { op: o.op } : {}, o.nicht ? { nicht: true } : {}); }
    else if (e.type === 'time') { const [h, m] = e.value.split(':'); if (e.value) o[k] = +h * 60 + +m; return; } else o[k] = ['r', 'g', 'vgl', 'ort', 'tier'].includes(k) ? e.value : +e.value;
    neuMalen();
  });
  document.querySelectorAll('[data-op]').forEach(e => e.onclick = () => { ed.und[e.dataset.op].op = e.dataset.w; neuMalen(); });
  document.querySelectorAll('[data-nicht]').forEach(e => e.onclick = () => { const b = ed.und[e.dataset.nicht]; b.nicht = !b.nicht; neuMalen(); });
  document.querySelectorAll('[data-weg]').forEach(e => e.onclick = () => { ed.und.splice(+e.dataset.weg, 1); neuMalen(); });
  document.querySelectorAll('[data-dweg]').forEach(e => e.onclick = () => { ed.dann.splice(+e.dataset.dweg, 1); neuMalen(); });
  if (!Z) $('#undneu').onclick = () => { ed.und.push(Object.assign(std0(UND, null, ed.wenn.r), { op: 'UND' })); neuMalen(); };
  $('#dannneu').onclick = () => { ed.dann.push(std0(DANN, null, ed.wenn && ed.wenn.r)); neuMalen(); };
  $('#ename').oninput = e => ed.name = e.target.value;
  $('#esave').onclick = () => { ed.name = (ed.name || '').trim();
    const leer = o => (o.typ === 'szene' && !szene(o.s)); if (ed.dann.some(leer) || (!Z && leer(ed.wenn))) return toast('Lege zuerst eine Szene an', 'fehler');
    if (Z) { if (!ed.name) return toast('Gib der Szene einen Namen', 'fehler'); if (ed.id) S.szenen[S.szenen.findIndex(q => q.id === ed.id)] = ed; else { ed.id = S.sid++; S.szenen.push(ed); } ed = null; ziel('szene1'); speichern(); male(); return; }
    if (ed.id) S.regeln[S.regeln.findIndex(R => R.id === ed.id)] = ed; else { ed.id = S.rid++; S.regeln.push(ed); } ed = null; ziel('regel1'); speichern(); male(); };
  if ($('#edel')) $('#edel').onclick = e => sicher(e.target, 'Wirklich löschen?', () => { if (Z) { const nutzt = [...S.regeln, ...S.szenen, ...S.plaene.map(P => ({ wenn: { typ: '' }, name: 'Schaltplan ' + P.name, dann: P.k.flatMap(n => n.a ? [n.a] : n.b && n.b.typ === 'szene' ? [{ typ: 'szene', s: n.b.s }] : []) }))].find(q => (q.wenn && q.wenn.typ === 'szene' && q.wenn.s === ed.id) || q.dann.some(a => a.typ === 'szene' && a.s === ed.id)); if (nutzt) return toast('Wird noch benutzt: ' + (nutzt.wenn ? regelName(nutzt) : nutzt.name), 'fehler'); S.szenen = S.szenen.filter(q => q.id !== ed.id); } else S.regeln = S.regeln.filter(R => R.id !== ed.id); ed = null; speichern(); male(); });
}
function neuMalen() { const t = $('#inhalt').scrollTop; male(); $('#inhalt').scrollTop = t; }
function sicher(btn, txt, fn) { if (btn.dataset.ok) return fn(); const alt = btn.textContent; btn.dataset.ok = 1; btn.textContent = txt; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.ok; btn.textContent = alt; } }, 3500); }

function shopFrage(i) { if (i.id.startsWith('g_')) return frage('logik', i.id.slice(2), i.name); const k = i.id.split('_')[0]; return HILFE.shop[k] ? frage('shop', k, i.name) : ''; }
function maleShop() {
  titel('Geräte'); let g = '', h = `<p class="grau">Du hast <b id="spkt">${zahl(S.punkte)}</b> Wohlfühlpunkte. Die gibt es für Freizeit und für jeden gesparten Handgriff.</p>`;
  SHOP.forEach(i => { if (i.g !== g) { g = i.g; h += `<h2>${g}</h2>`; } const v = shopVoll(i), p = preis(i), n = i.max ? anzahl(i.id) : 0;
    h += `<div class="karte ware ${v ? 'habe' : ''}"><span class="ic">${i.icon}</span><div><b>${i.name}</b> ${shopFrage(i)}<p>${i.text}${i.max ? ` Aktuell: ${n}.` : ''}</p></div>${v ? '<span class="ja">Vorhanden</span>' : gesperrt(i) ? `<span class="grau">${gesperrt(i)}</span>` : `<button class="klein" data-k="${i.id}" data-preis="${p}" ${S.punkte < p ? 'disabled' : ''}>${zahl(p)}</button>`}</div>`; });
  $('#inhalt').innerHTML = h; document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (kaufen(b.dataset.k)) { speichern(); neuMalen(); toast(SHOP.find(i => i.id === b.dataset.k).name + (b.dataset.k === 'partner' ? '' : ' gekauft')); if (b.dataset.k === 'partner') { wahl = 2; auf('figur'); } } });
}
function maleFigur() {
  const f = pers(), z2 = f === S.p2, kW = z2 ? 'wecker2' : 'wecker', kB = z2 ? 'bett2' : 'bett'; titel(f.name); const farb = (k, l) => `<div class="farben">${l.map(c => `<button data-f="${k}" data-v="${c}" style="background:${c}" class="${f[k] === c ? 'an' : ''}" aria-label="Farbe"></button>`).join('')}</div>`;
  $('#inhalt').innerHTML = (S.p2 ? `<div class="wahl breit">${[S.f, S.p2].map((p, i) => `<button data-wer="${i + 1}" class="${p === f ? 'an' : ''}">${esc(p.name)}</button>`).join('')}</div>` : '') + `<h2>Losschicken</h2><p class="grau">Bringt weniger Punkte als Automatik, hilft aber, wenn’s klemmt.</p><div class="befehle">${BEFEHLE.filter(x => !x[3] || x.slice(3).some(h => S.hat[h])).map(([id, i, n]) => `<button data-b="${id}"><span>${i}</span>${n}</button>`).join('')}</div>
    <h2>Tagesrhythmus</h2><div class="paar"><label class="feld">Wecker<input type="time" id="fw" value="${uhr(S.cfg[kW])}"></label><label class="feld">Ins Bett<input type="time" id="fb" value="${uhr(S.cfg[kB])}"></label></div>${z2 ? `<div class="paar"><label class="feld">Geht zur Arbeit<input type="time" id="fl" value="${uhr(S.cfg.los2)}"></label><label class="feld">Kommt heim<input type="time" id="fh" value="${uhr(S.cfg.heim2)}"></label></div><p class="grau">Gearbeitet wird Montag bis Freitag auswärts. Mit versetzten Weckern gibt es keinen Stau vorm Bad.</p>` : ''}
    <h2>Aussehen</h2><label class="feld">Name<input id="fn" maxlength="14" value="${esc(f.name)}"></label>
    <div class="feld">Frisur<div class="wahl breit">${HAARE.map(([k, n]) => `<button data-f="haar" data-v="${k}" class="${f.haar === k ? 'an' : ''}">${n}</button>`).join('')}</div></div>
    <div class="feld">Bartwuchs<div class="wahl"><button data-f="bart" data-v="1" class="${f.bart ? 'an' : ''}">Ja</button><button data-f="bart" data-v="" class="${f.bart ? '' : 'an'}">Nein</button></div></div>
    <div class="feld">Haarfarbe${farb('haarfarbe', HAARFARBEN)}</div><div class="feld">Haut${farb('haut', HAUT)}</div><div class="feld">Oberteil${farb('shirt', SHIRTS)}</div><div class="feld">Hose${farb('hose', HOSEN)}</div>
    <p class="grau">Haarlänge ${Math.round(f.haarL * 100)} %${f.bart ? ' · Bart ' + Math.round(f.bartL * 100) + ' %' : ''}</p>`;
  document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (als(f, draussen)) return toast(f.name + ' ist gerade nicht zu Hause', 'fehler'); const erg = als(f, () => befehl(b.dataset.b)); if (typeof erg === 'string') return toast(erg, 'fehler'); if (erg === false) return toast('Da gibt es gerade nichts zu tun', 'fehler'); auf(null); });
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { f[b.dataset.f] = b.dataset.f === 'bart' ? !!b.dataset.v : b.dataset.v; speichern(); neuMalen(); });
  const zeit = (id, k, a, b) => $(id).onblur = e => { const [h, m] = e.target.value.split(':'), v = +h * 60 + +m; if (e.target.value && v >= a && v <= b) { S.cfg[k] = v; speichern(); } else { toast('Möglich: ' + uhr(a) + ' bis ' + uhr(b) + ' Uhr', 'fehler'); e.target.value = uhr(S.cfg[k]); } };
  zeit('#fw', kW, 300, 600); zeit('#fb', kB, 1200, 1430); if (z2) { zeit('#fl', 'los2', 360, 720); zeit('#fh', 'heim2', 780, 1260); }
  document.querySelectorAll('[data-wer]').forEach(b => b.onclick = () => { wahl = +b.dataset.wer; neuMalen(); });
  $('#fn').onchange = e => { f.name = e.target.value.trim() || (z2 ? 'Alex' : 'Kim'); speichern(); titel(f.name); };
}
function maleMehr() {
  titel('Mehr'); const l = [['haushalt', 'Haushalt', 'Wäsche, Müll, Temperaturen und Maschinen'], ...(tierWahl().length ? [['tiere', 'Haustiere', 'Namen, Näpfe und wo sie gerade stecken']] : []), ['protokoll', 'Protokoll', 'Welche Regel hat wann was getan?'], ['album', 'Pannen-Album', Object.keys(S.album).length + ' von ' + Object.keys(PANNEN).length + ' entdeckt'], ['ziele', 'Ziele', Object.keys(S.ziele).length + ' von ' + ZIELE.length + ' geschafft'], ['verlauf', 'Tagesauswertung', 'Handgriffe und Freizeit der letzten Tage'], ['hilfe', 'Hilfe', 'Kurz erklärt'], ['verwaltung', 'Verwaltung', 'Tempo, Preise, Bedürfnisse, Spielstand']];
  $('#inhalt').innerHTML = l.map(x => `<button class="karte link" data-g="${x[0]}"><b>${x[1]}</b><p>${x[2]}</p></button>`).join('') + `<p class="grau mitte">SmartHome 4.0 · Version ${VERSION}</p>`;
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => auf(b.dataset.g));
}
const zumehr = () => auf('mehr');
let filter = 'alle';
/* ---------- Handgriffe ---------- */
let handTag = 0, sprung = null; // sprung = Zeile, zu der das Protokoll springen soll
function maleHand() {
  titel('Handgriffe', () => auf(null)); const l = handTag ? S.handG || [] : S.tag.hl, n = {}, ges = handTag ? (S.verlauf[0] || { hand: 0 }).hand : S.tag.hand; l.forEach(e => n[e.x] = (n[e.x] || 0) + 1);
  const oft = Object.entries(n).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $('#inhalt').innerHTML = `<div class="wahl breit"><button data-ht="0" class="${handTag ? '' : 'an'}">Heute</button><button data-ht="1" class="${handTag ? 'an' : ''}">Gestern</button></div>` +
    (oft.length ? `<div class="karte"><b>Am häufigsten</b>${oft.map(([x, k]) => `<p>${k}× ${esc(x)}</p>`).join('')}</div>` : '') +
    (l.length ? '<p class="grau">Tippe auf eine Zeile, um sie im Protokoll zu sehen.</p>' + l.map((e, i) => `<button class="log handz" data-hi="${i}"><time>${uhr(e.t)}</time><span>✋</span><p>${esc(e.x)}</p></button>`).join('') : `<p class="grau">${ges ? '' : handTag ? 'Gestern war kein Handgriff nötig.' : 'Heute war noch kein Handgriff nötig.'}</p>`) +
    (ges > l.length ? `<p class="grau">${ges - l.length} weitere sind von vor dem Update und nicht mehr einzeln gespeichert.</p>` : '');
  document.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => { handTag = +b.dataset.ht; neuMalen(); });
  document.querySelectorAll('[data-hi]').forEach(b => b.onclick = () => { const e = l[+b.dataset.hi]; if (!S.log.some(x => x.a === 'hand' && x.t === e.t && x.x === e.x)) return toast('Dazu gibt es keinen Protokolleintrag mehr', 'fehler'); const oben = $('#inhalt').scrollTop; filter = 'alle'; sprung = e; auf('protokoll'); zurListe(oben); });
}
function zurListe(oben) { // Protokoll kam aus der Liste: Zeile zeigen, Zurück führt wieder dorthin
  const z = document.querySelector('.log.blitz'), I = $('#inhalt'); if (z) I.scrollTop += z.getBoundingClientRect().top - I.getBoundingClientRect().top - I.clientHeight / 2 + z.offsetHeight / 2;
  $('#bzurueck').onclick = () => { sprung = null; auf('handgriffe'); $('#inhalt').scrollTop = oben; };
}
function maleProtokoll() {
  const ziel2 = sprung, weiter = $('#bzurueck').onclick; titel('Protokoll', ziel2 && offen === 'protokoll' ? weiter : zumehr); const F = [['alle', 'Alle'], ['regel', 'Ausgeführt'], ['block', 'Blockiert'], ['hand', 'Von Hand'], ['panne', 'Pannen']], A = { regel: ['✓', 'ja'], block: ['–', 'grau'], hand: ['✋', ''], panne: ['!', 'nein'], ziel: ['★', 'gold'] };
  const l = S.log.filter(x => filter === 'alle' || x.a === filter); let tag = 0;
  $('#inhalt').innerHTML = `<div class="wahl breit">${F.map(([k, n]) => `<button data-fi="${k}" class="${filter === k ? 'an' : ''}">${n}</button>`).join('')}</div>` + (l.length ? l.map(x => { const d = Math.floor(x.t / 1440) + 1, h = d !== tag ? `<h2>Tag ${d}</h2>` : ''; tag = d; return h + `<div class="log${ziel2 && x.a === 'hand' && x.t === ziel2.t && x.x === ziel2.x ? ' blitz' : ''}"><time>${uhr(x.t)}</time><span class="${A[x.a][1]}">${A[x.a][0]}</span><p>${esc(x.x)}</p></div>`; }).join('') : '<p class="grau">Hier steht noch nichts.</p>');
  document.querySelectorAll('[data-fi]').forEach(b => b.onclick = () => { filter = b.dataset.fi; male(); });
}
function maleAlbum() {
  titel('Pannen-Album', zumehr); $('#inhalt').innerHTML = '<p class="grau">Jede neue Panne bringt 10 Punkte Humor-Bonus.</p>' + Object.entries(PANNEN).map(([k, p]) => { const a = S.album[k]; return a ? `<div class="karte ware"><span class="ic">${p[0]}</span><div><b>${p[1]}</b> <span class="grau">${a.n}×</span><p>${esc(mitName(p[2]))}</p><p class="tippT">Tipp: ${esc(mitName(p[3]))}</p></div></div>` : `<div class="karte ware zu"><span class="ic">?</span><div><b>Noch nicht passiert</b></div></div>`; }).join('');
}
function zielFenster(id) { const z = ZIELE.find(z => z[0] === id); dialog(`<h2>${esc(mitName(z[1]))}</h2><p>${esc(mitName(ZIELHILFE[id] || ''))}</p><p class="${S.ziele[id] ? 'ja' : 'gold'}">${S.ziele[id] ? 'Schon geschafft' : 'Belohnung: ' + z[2] + ' Punkte'}</p>`, 'Alles klar'); }
function maleZiele() { titel('Ziele', zumehr); $('#inhalt').innerHTML = ZIELE.map(z => `<button class="karte zeile link ${S.ziele[z[0]] ? 'habe' : ''}" data-zi="${z[0]}"><b>${esc(mitName(z[1]))}</b><span class="${S.ziele[z[0]] ? 'ja' : 'gold'}">${S.ziele[z[0]] ? 'Geschafft' : '+' + z[2]}</span></button>`).join(''); document.querySelectorAll('[data-zi]').forEach(b => b.onclick = () => zielFenster(b.dataset.zi)); }
const tagKarte = d => `<div class="karte"><b>${TAGE[d.wt]} · Tag ${d.nr}</b><dl><dt>Handgriffe</dt><dd>${d.hand}</dd><dt>Gespart</dt><dd>${d.gespart} (${d.min} Min)</dd><dt>Freizeit</dt><dd>${std(d.frei)}</dd><dt>Pannen</dt><dd>${d.pannen}</dd><dt>Punkte</dt><dd>+${d.punkte}</dd></dl></div>`;
function maleVerlauf() { titel('Tagesauswertung', zumehr); $('#inhalt').innerHTML = S.verlauf.length ? S.verlauf.map(tagKarte).join('') : '<p class="grau">Die erste Auswertung kommt nach der ersten Nacht.</p>'; }
function maleHilfe() {
  titel('Hilfe', zumehr); $('#inhalt').innerHTML = [['Worum geht’s?', 'Jeder Handgriff kostet Zeit und Laune. Nimm ihn deiner Figur mit einer Regel ab, dann bleibt mehr Freizeit und du bekommst Punkte für neue Geräte.'], ['Zeit', 'Eine Minute ist eine Stunde im Spiel. Mit 3× und 10× spulst du vor. Schließt du die App, bleibt die Zeit stehen.'], ['Regeln', 'WENN ist der Auslöser, UND prüft, ob die Regel gerade darf, DANN schaltet. Ein Bewegungsmelder sieht niemanden, der still sitzt oder hinter der Duschwand steht.'], ['Vertrauen', 'Gibt es eine Regel, die ein Licht ausschaltet, verlässt sich die Figur darauf und drückt den Schalter nicht mehr selbst.'], ['Haushalt', 'Wäsche, Geschirr, Staub und Müll sammeln sich an. Maschinen starten per Regel, aber ein- und ausräumen muss deine Figur. Ohne Meldung läuft sie auf Verdacht in den Keller.'], ['Durchsagen', 'Der Lautsprecher sagt, was die Regel ausgelöst hat. Schläft deine Figur oder ist sie nicht da, verpufft die Durchsage. Eine blinkende Lampe sieht nur, wer im selben Raum ist.'], ['Heizung und Fenster', 'Wach mag es deine Figur bei 20 bis 21 °C, nachts bei 17 °C, beim Duschen bei 22 °C. Die Heizung braucht Vorlauf. Gelüftet wird morgens und nach dem Duschen, und manchmal vergisst sie ein Fenster.'], ['Szenen', 'Eine Szene ist eine Liste von Aktionen mit Namen. Du kannst sie in mehreren Regeln nutzen und selbst starten. Starten sich Szenen gegenseitig, zieht das Spiel nach vier Stufen die Bremse.'], ['Klartext', 'Unten im Schaltplan steht in ganzen Sätzen, was der Plan tut. Hinweise mit ⚠️ zeigen typische Fehler. Tippe darauf, um zum Baustein zu springen.'], ['Schaltplan', 'Links Eingänge, in der Mitte Logik, rechts Ausgänge. Tippe auf den Punkt rechts an einem Baustein und dann auf den Punkt links am nächsten, oder ziehe eine Linie. Leuchtende Linien führen Signal. Ausgeschaltet läuft der Plan im Probelauf mit, schaltet aber nichts.'], ['Zu zweit', 'Der Partner lebt nach eigenem Plan. Eine Regel, die für einen passt, stört vielleicht den anderen. Tippe auf der Hausseite auf den zweiten Namen, um die Werte der anderen Person zu sehen.'], ['Präsenz oder Bewegung?', 'Bewegungsmelder sehen nur Bewegung, auch vom Saugroboter. Präsenzmelder sehen Menschen, auch wenn sie still sitzen oder schlafen.'], ['Haustiere', 'Jedes Tier hat einen Napf. Ohne Automat füttert jemand von Hand. Bewegungsmelder sehen Katze, Hund und Hamster, Präsenzmelder nicht. Unter Mehr, Haustiere gibst du ihnen Namen.'], ['Lüften', 'Ohne Technik lüftet jemand morgens das Schlafzimmer und nach dem Duschen das Bad. Motor und Lüfter schalten nur, der Luftsensor misst, die Fensterkontakte melden offen und zu.'], ['Handgriffe ansehen', 'Tippe auf der Hausseite auf Handgriffe. Ein Tipp auf eine Zeile zeigt sie im Protokoll, mit allem, was davor und danach war.'], ['Ketten verschieben', 'Halte im Schaltplan einen Baustein kurz gedrückt und zieh ihn dann. Alles, was damit verbunden ist, kommt mit. Kurzes Ziehen bewegt weiter nur den einen Baustein.'], ['Ketten kopieren', 'Tippe im Schaltplan auf einen Baustein und dann auf „Kette kopieren“. Dabei kannst du gleich den Raum wechseln.'], ['Fragezeichen', 'Hinter jedem ? steckt eine kurze Erklärung mit Beispiel.'], ['Fehlersuche', 'Im Protokoll steht jede Regel, die ausgelöst hat – und warum eine blockiert wurde.'], ['Ansicht', 'Mit zwei Fingern vergrößerst du das Haus, mit einem verschiebst du es. Mit Dachgeschoss gibt es rechts Knöpfe für jede Etage.'], ['Eingreifen', 'Tippe auf einen Raum oder auf die Figur. Smarte Geräte schaltest du direkt, alles andere muss sie zu Fuß erledigen.']].map(x => `<div class="karte"><b>${x[0]}</b><p>${x[1]}</p></div>`).join('');
}
function maleVerwaltung() {
  titel('Verwaltung', zumehr); const c = S.cfg;
  $('#inhalt').innerHTML = `<h2>Spielwerte</h2>${CFG_FELDER.map(([k, n, a, b, s]) => `<label class="feld quer">${n}<input type="number" inputmode="decimal" data-c="${k}" min="${a}" max="${b}" step="${s}" value="${c[k]}"></label>`).join('')}
    <label class="feld quer">Vorspulen stoppt bei Panne<span class="schalter"><input type="checkbox" data-h="stopp" ${c.stopp ? 'checked' : ''}><i></i></span></label><label class="feld quer">Auswertung morgens zeigen<span class="schalter"><input type="checkbox" data-h="auswertung" ${c.auswertung ? 'checked' : ''}><i></i></span></label>
    <h2>Abholtage</h2>${Object.keys(TONNEN).map(a => `<label class="feld quer">${TONNEN[a][0]}<select data-ab="${a}">${opt(TAGE.map((t, i) => [i, t]), c.abhol[a])}</select></label>`).join('')}
    <h2>Punkte</h2><label class="feld quer">Punkte jetzt<input type="number" inputmode="numeric" id="vp" min="0" value="${Math.floor(S.punkte)}"></label><button class="neben" id="vstd">Standardwerte wiederherstellen</button>
    <h2>Spielstand</h2><button class="neben" id="vsich">Spielstand als Datei sichern</button><button class="neben" id="vkop">Spielstand kopieren</button><label class="neben datei">Datei laden<input type="file" id="vdat" accept=".json,application/json,text/plain"></label>
    <textarea id="vtxt" rows="3" placeholder="Oder kopierten Spielstand hier einfügen" aria-label="Spielstand einfügen"></textarea><button class="neben" id="vlad">Eingefügten Spielstand laden</button><button class="neben rotT" id="vneu">Neues Spiel beginnen</button>`;
  document.querySelectorAll('[data-c]').forEach(e => e.onchange = () => { const d = CFG_FELDER.find(x => x[0] === e.dataset.c), v = parseFloat(e.value.replace(',', '.')); if (isFinite(v)) c[d[0]] = clamp(v, d[2], d[3]); e.value = c[d[0]]; speichern(); });
  document.querySelectorAll('[data-h]').forEach(e => e.onchange = () => { c[e.dataset.h] = e.checked; speichern(); });
  document.querySelectorAll('[data-ab]').forEach(e => e.onchange = () => { c.abhol = Object.assign({}, c.abhol, { [e.dataset.ab]: +e.value }); speichern(); });
  $('#vp').onchange = e => { const v = parseFloat(e.target.value); if (isFinite(v)) S.punkte = Math.max(0, v); speichern(); };
  $('#vstd').onclick = e => sicher(e.target, 'Wirklich zurücksetzen?', () => { S.cfg = Object.assign({}, CFG_STD); speichern(); male(); });
  $('#vsich').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.href = u; a.download = 'smarthome40-tag' + tagNr() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  $('#vkop').onclick = async () => { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); toast('Spielstand kopiert'); } catch (e) { $('#vtxt').value = t; $('#vtxt').select(); toast('Bitte von Hand kopieren'); } };
  const lade = t => { try { S = ausText(t); speichern(); wahl = 1; etage(null); setTempo(1); auf(null); toast('Spielstand geladen'); } catch (e) { toast('Das ist kein gültiger Spielstand', 'fehler'); } };
  $('#vdat').onchange = async e => { const d = e.target.files[0]; if (d) lade(await d.text()); }; $('#vlad').onclick = () => lade($('#vtxt').value);
  $('#vneu').onclick = e => sicher(e.target, 'Alles löschen und neu beginnen?', () => { S = neu(S); belegt = {}; wahl = 1; etage(null); S.intro = 1; speichern(); setTempo(1); auf(null); });
}

/* ---------- Kleine Fenster ---------- */
function dialog(html, knopf, danach) { if (blatt) { wartend.push([html, knopf, danach]); return; } blatt = true; $('#dialog').innerHTML = `<div class="dbox">${html}<button class="haupt" id="dok">${knopf || 'Weiter'}</button></div>`; $('#dialog').hidden = false; $('#dok').onclick = () => { zu(); if (danach) danach(); }; }
function zu() { $('#dialog').hidden = true; blatt = null; const n = wartend.shift(); if (n) dialog(...n); }
$('#dialog').onclick = e => { if (e.target === $('#dialog')) zu(); };
hooks.panne = (id, neu) => { const p = PANNEN[id]; if (S.cfg.stopp && tempo > 1) setTempo(1);
  const d = $('#panne'); d.innerHTML = `<span class="ic">${p[0]}</span><div><b>${p[1]}</b><p>${esc(mitName(p[2]))}</p>${neu ? '<em>Neu im Album · +10</em>' : `<em>Tipp: ${esc(mitName(p[3]))}</em>`}</div>`; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(() => d.hidden = true, 8000); };
$('#panne').onclick = () => { $('#panne').hidden = true; };
hooks.stopp = () => { if (S.cfg.stopp && tempo > 1) { setTempo(1); toast(S.f.name + ' braucht dringend etwas', 'fehler'); } };
hooks.sage = t => { const d = document.createElement('div'); d.className = 'plus sage'; d.textContent = '📢 ' + t; $('#plusse').append(d); setTimeout(() => d.remove(), 4200); };
hooks.ziel = z => toast('Ziel geschafft: ' + mitName(z[1]) + ' · +' + z[2], 'gold');
hooks.plus = (p, t) => { const d = document.createElement('div'); d.className = 'plus'; d.textContent = t + ' +' + Math.max(1, Math.round(p)); $('#plusse').append(d); while ($('#plusse').children.length > 3) $('#plusse').firstChild.remove(); setTimeout(() => d.remove(), 1700); };
hooks.tag = d => dialog('<h2>So war gestern</h2>' + tagKarte(d) + (d.hand ? `<p>${d.gespart ? 'Weiter so.' : 'Da geht noch was.'} ${d.hand} Handgriffe warten noch auf eine Regel.</p>` : '<p>Kein einziger Handgriff. Das Haus läuft von allein.</p>'), 'Guten Morgen');

function raumFenster(r) {
  const R = RAUM[r], los = helfer(), L = S.lampe[r], Ro = S.rollo[r], sl = S.hat['lampe_' + r], sr = S.hat['rollo_' + r]; blatt = true;
  $('#dialog').innerHTML = `<div class="dbox"><h2>${R.name}</h2><p class="grau">${sl || sr ? 'Smarte Geräte reagieren sofort.' : ''} ${!sl || !sr ? esc(los.name) + ' muss hinlaufen, wo ein Gerät noch nicht smart ist.' : ''}</p>
   <div class="feld">Lampe ${sl ? '(smart)' : '(Schalter)'}<div class="wahl breit">${(sl ? DIMM : [[100, 'an'], [0, 'aus']]).map(([v, n]) => `<button data-l="${v}" class="${L.v === v ? 'an' : ''}">${n.replace(' (Nachtlicht)', '')}</button>`).join('')}</div></div>
   ${!R.win ? '' : `<div class="feld">Rollo ${sr ? '(Motor)' : '(Kurbel)'}<div class="wahl breit"><button data-r="0" class="${Ro.z === 0 ? 'an' : ''}">hoch</button><button data-r="1" class="${Ro.z === 1 ? 'an' : ''}">runter</button></div></div>`}
   ${R.heiz ? `<div class="feld">Heizung ${S.hat['therm_' + r] ? '(Thermostat)' : '(Ventil)'}<div class="wahl breit">${(S.hat['therm_' + r] ? [[5, 'aus'], [17, '17°'], [19, '19°'], [21, '21°'], [22, '22°']] : [[5, 'zu'], [23, 'auf']]).map(([v, n]) => `<button data-hz="${v}" class="${S.heiz[r].soll === v ? 'an' : ''}">${n}</button>`).join('')}</div></div>` : ''}
   ${S.hat['fmotor_' + r] ? `<div class="feld">Fenster (Motor)<div class="wahl breit"><button data-fm="1" class="${S.fen[r].auf ? 'an' : ''}">auf</button><button data-fm="0" class="${S.fen[r].auf ? '' : 'an'}">zu</button></div></div>` : ''}
   ${S.hat['luefter_' + r] ? `<div class="feld">Lüfter<div class="wahl breit"><button data-lf="1" class="${S.lueft[r].an ? 'an' : ''}">an</button><button data-lf="0" class="${S.lueft[r].an ? '' : 'an'}">aus</button></div></div>` : ''}
   ${S.hat['luft_' + r] ? `<p>Luft: ${luftWort(r)}</p>` : ''}
   ${r === 'wohn' && S.hat.tv ? `<div class="feld">Fernseher<div class="wahl breit"><button data-tv="1" class="${S.tv.an ? 'an' : ''}">an</button><button data-tv="0" class="${S.tv.an ? '' : 'an'}">aus</button></div></div>` : ''}
   ${r === 'wohn' && S.hat.musik ? `<div class="feld">Musik<div class="wahl breit">${LAUT.map(([v, n]) => `<button data-mu="${v}" class="${S.musik.v === v ? 'an' : ''}">${n}</button>`).join('')}</div></div>` : ''}
   ${({ keller: ['wm', 'tr'], kueche: ['sm'], wohn: ['robo'], schlaf: ['robo'] }[r] || []).filter(g => S.hat[g]).map(g => `<button class="neben" data-gs="${g}">${GER[g]} starten</button>`).join('')}
   ${r === 'kueche' ? `<div class="feld">Kaffee: ${{ leer: 'keiner da', laeuft: 'läuft durch', fertig: S.t - S.kaffee.t > 90 ? 'kalt' : 'fertig' }[S.kaffee.st]}${S.hat.kaffee ? '<button class="neben" id="kb">Kaffee brühen</button>' : ''}</div>` : ''}
   <button class="haupt" id="dok">Fertig</button></div>`; $('#dialog').hidden = false; $('#dok').onclick = zu;
  $('#dialog').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const v = +b.dataset.l; if (L.v !== v) sl ? setLampe(r, v, 'app') : als(helfer(), () => handSchalten(r, v)); zu(); });
  $('#dialog').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const z = +b.dataset.r; if (Ro.z !== z) sr ? setRollo(r, z, 'app') : als(helfer(), () => handRollo(r, z)); zu(); });
  $('#dialog').querySelectorAll('[data-gs]').forEach(b => b.onclick = () => { zu(); geraetStart(b.dataset.gs); });
  $('#dialog').querySelectorAll('[data-hz]').forEach(b => b.onclick = () => { const g = +b.dataset.hz; zu(); if (S.hat['therm_' + r]) setHeiz(r, g, 'app'); else if (S.heiz[r].soll !== g && jemandDaheim()) als(helfer(), () => { S.f.nachts = false; S.f.plan = [geh(r, R.heiz), { k: 'dreh', r, grad: g, rest: 1 }]; }); });
  $('#dialog').querySelectorAll('[data-tv]').forEach(b => b.onclick = () => { zu(); setTv(+b.dataset.tv, 'app'); });
  $('#dialog').querySelectorAll('[data-mu]').forEach(b => b.onclick = () => { zu(); setMusik(+b.dataset.mu, S.musik.ort, 'app'); });
  $('#dialog').querySelectorAll('[data-fm]').forEach(b => b.onclick = () => { zu(); setFenster(r, +b.dataset.fm, 'app'); });
  $('#dialog').querySelectorAll('[data-lf]').forEach(b => b.onclick = () => { zu(); setLuefter(r, +b.dataset.lf, 'app'); });
  if ($('#kb')) $('#kb').onclick = () => { kaffeeBruehen('app'); zu(); };
}

/* ---------- Start ---------- */
function schleife(jetzt) {
  requestAnimationFrame(schleife); const d = Math.min(.1, (jetzt - letzte) / 1000 || 0); letzte = jetzt;
  if (tempo && !blatt && !ed && !document.hidden) { let rest = d * 60 / S.cfg.sekProStunde * tempo; while (rest > 0) { const s = Math.min(.1, rest); tick(s); rest -= s; if (blatt) break; } }
  if (!offen) zeichne(); if (typeof plLive === 'function') plLive(jetzt);
  if (jetzt - (schleife.h || 0) > 200) { schleife.h = jetzt; hud(); }
  if (jetzt - (schleife.s || 0) > 5000) { schleife.s = jetzt; if (!speichern() && !schleife.w) { schleife.w = 1; toast('Speichern klappt nicht – Speicher voll?', 'fehler'); } }
}
function hoehe() { // iPhone-App vom Home-Bildschirm meldet zu wenig Höhe: selbst setzen, sonst bleibt unten ein Streifen
  let h = innerHeight; const app = navigator.standalone === true, e = document.activeElement, tippt = e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName);
  if (app && innerHeight > innerWidth && screen.height > h && screen.height - h < 120) h = screen.height;
  document.documentElement.style.setProperty('--hoehe', h + 'px'); document.body.classList.toggle('app', app); if (!tippt) scrollTo(0, 0);
}
function gesten(c) { // zwei Finger zoomen, ein Finger verschiebt, kurzes Tippen bleibt Tippen
  const fin = new Map(); let weit = 0; const mitte = () => { const p = [...fin.values()], b = c.getBoundingClientRect(); return { x: p.reduce((s, q) => s + q.x, 0) / p.length - b.left, y: p.reduce((s, q) => s + q.y, 0) / p.length - b.top, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 }; };
  c.addEventListener('pointerdown', e => { if (!fin.size) { weit = 0; c._zog = false; } fin.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fin.size > 1) c._zog = true; });
  c.addEventListener('pointermove', e => {
    if (!fin.has(e.pointerId)) return; const vor = mitte(), w = weltPunkt(vor.x, vor.y), alt = fin.get(e.pointerId); weit += Math.hypot(e.clientX - alt.x, e.clientY - alt.y); fin.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (weit > 9) c._zog = true; if (!c._zog) return;
    const m = mitte(); if (vor.d && m.d) ansicht.z = clamp(ansicht.z * m.d / vor.d, 1, 5); const s = cv._b.sc * ansicht.z; ansicht.x = w.x - (m.x - cv.clientWidth / 2) / s; ansicht.y = w.y - (m.y - cv.clientHeight / 2) / s; blick();
  });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => fin.delete(e.pointerId)));
}
function start() {
  hoehe(); addEventListener('resize', hoehe); addEventListener('orientationchange', () => setTimeout(hoehe, 300)); addEventListener('pageshow', hoehe); addEventListener('focusout', () => setTimeout(hoehe, 80));
  S = laden() || neu(); bildInit($('#haus')); setTempo(1);
  $('#beduerfnisse').innerHTML = BED.map(([k, n]) => `<div><span>${n}</span><div class="balken"><i id="b_${k}"></i></div></div>`).join('');
  document.querySelectorAll('#tempo button').forEach(b => b.onclick = () => setTempo(+b.dataset.t));
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => auf(b.dataset.s === 'haus' ? null : b.dataset.s));
  $('#bzu').onclick = () => auf(null); $('#tickerB').onclick = () => { sprung = null; auf('protokoll'); }; $('#handB').onclick = () => { handTag = 0; auf('handgriffe'); }; $('#zielB').onclick = () => { const z = ZIELE.find(z => !S.ziele[z[0]]); z ? zielFenster(z[0]) : auf('ziele'); }; $('#figB').onclick = () => auf('figur'); $('#figW').onclick = () => { wahl = wahl === 2 ? 1 : 2; hud(); }; gesten($('#haus')); $('#haushalt').onclick = () => auf('haushalt'); $('#pktB').onclick = () => auf('geraete');
  $('#haus').onclick = e => { if ($('#haus')._zog) return; const b = $('#haus').getBoundingClientRect(), p = weltPunkt(e.clientX - b.left, e.clientY - b.top); const wen = wer(() => { const fo = figOrt(); return !draussen() && Math.abs(p.x - fo.x) < 16 && p.y < fo.y + 4 && p.y > fo.y - 72; })[0]; if (wen) { wahl = wen === S.p2 ? 2 : 1; return auf('figur'); }
    if (['katze', 'hund'].some(k => { const t = S.tiere[k]; if (!t || t.raus) return false; const o = ortVon(t); return Math.abs(p.x - o.x) < 17 && p.y < o.y - t.h + 2 && p.y > o.y - t.h - 30; })) return auf('tiere'); const r = sicht().find(r => p.x >= RAUM[r].x0 && p.x <= RAUM[r].x1 && p.y <= BODEN[RAUM[r].f] + 4 && p.y >= deckeY(r) - 2); if (r) raumFenster(r); };
  new ResizeObserver(bildGroesse).observe($('#haus'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); }); window.addEventListener('pagehide', speichern);
  if (S.intro && S.neu143 && !S.neu144) { if (!S.hat.dach) S.neu144 = 1; else dialog(`<h2>Neu: Flur DG</h2><p>Der Flur im Dachgeschoss ist jetzt ein eigener Raum. Deine bisherigen Flurpläne gelten nur noch für den Flur OG.</p><p>Lampe und Melder für oben gibt es im Shop unter Ausbau. Mit „Kette kopieren“ übernimmst du deinen Flurplan.</p>`, 'Los geht’s', () => { S.neu144 = 1; speichern(); }); }
  if (S.intro && S.neu142 && !S.neu143) dialog(`<h2>Neu: Frische Luft</h2><p>Im Shop gibt es unter Lüftung Fenstermotoren, Lüfter für Dachgeschoss und Keller und Luftsensoren.</p><p>Tippe auf der Hausseite auf <b>Handgriffe</b>, um zu sehen, was heute noch von Hand gemacht wurde. Von dort springst du direkt ins Protokoll.</p>`, 'Los geht’s', () => { S.neu143 = S.neu144 = 1; speichern(); });
  if (S.intro && S.neu14 && !S.neu142) dialog(`<h2>Neu: Haustiere</h2><p>Im Shop warten Katze, Hund, Papagei, Hamster und Fische. Sie brauchen Futter, laufen vor deine Melder und machen Unfug.</p><p>Gegen das Chaos helfen Futterautomat, Katzenklappe und tierimmune Melder.</p>`, 'Los geht’s', () => { S.neu142 = S.neu143 = S.neu144 = 1; speichern(); });
  if (S.intro && S.neu13 && !S.neu14) dialog(`<h2>Neu in 1.4: Dachgeschoss und Partner</h2><p>Im Shop unter Ausbau gibt es zwei neue Räume und eine zweite Person für dein Haus.</p><p>Präsenzmelder sehen jetzt auch, wer still sitzt, und die Türklingel merkt, wer heimkommt.</p><p>Mit zwei Fingern vergrößerst du das Haus.</p>`, 'Los geht’s', () => { S.neu14 = S.neu142 = S.neu143 = S.neu144 = 1; speichern(); });
  if (S.intro && S.neu12 && !S.neu13) dialog(`<h2>Neu in 1.3: Schaltplan</h2><p>Im Shop gibt es jetzt den Schaltplan. Damit verbindest du Bausteine mit Linien und siehst live, wo Signal anliegt.</p><p>Neu sind auch kurze Erklärungen hinter jedem <b>?</b> und zwei Müll-Knöpfe unter Mehr, Haushalt.</p>`, 'Los geht’s', () => { S.neu13 = S.neu14 = S.neu142 = S.neu143 = S.neu144 = 1; speichern(); });
  if (S.intro && !S.neu12) dialog(`<h2>Neu in 1.2: Wohnen</h2><p>Das Haus ist umgebaut: Die Treppe endet jetzt oben im Flur, von dort geht es ins Schlafzimmer und ins Bad.</p><p>Ab jetzt zählen auch Temperatur und Lüften. Im Shop gibt es Thermostate, Fensterkontakte, Smart-TV, Musikanlage und Szenen.</p>`, 'Ansehen', () => { S.neu11 = S.neu12 = S.neu13 = S.neu14 = S.neu142 = S.neu143 = S.neu144 = 1; speichern(); }); else if (S.intro !== 1) S.neu11 = 1;
  if (!S.intro) dialog(`<h2>Willkommen in SmartHome 4.0</h2><p>${esc(S.f.name)} macht noch alles von Hand: Licht, Rollos, Kaffee. Das nervt und kostet Freizeit.</p><p>Im Bad sind schon eine smarte Lampe und ein Bewegungsmelder montiert. Bau daraus deine erste Regel.</p>`, 'Erste Regel bauen', () => { S.intro = 1; auf('regeln'); });
  requestAnimationFrame(schleife);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
start();
