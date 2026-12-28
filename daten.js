'use strict';
/* SmartHome 4.0 – Daten: Räume, Geräte, Bausteine, Pannen, Ziele */
const VERSION = '1.4.5';

/* ===== HIER ANPASSEN (Standardwerte – im Spiel unter Mehr → Verwaltung änderbar) ===== */
const CFG_STD = {
  sekProStunde: 60,   // Echtsekunden pro Spielstunde
  punkteFaktor: 1,    // Wohlfühlpunkte
  preisFaktor: 1,     // Preise im Shop
  startPunkte: 40,    // Punkte bei neuem Spiel
  rEnergie: 5.5,      // Verlust pro Stunde
  rSatt: 7,
  rHygiene: 3.2,
  rBlase: 13,
  haarTage: 14,       // Tage bis Haare ganz lang sind
  bartTage: 5,        // Tage bis Vollbart
  drehen: 35,         // % pro Stunde: dreht sich im Schlaf um (löst Melder aus)
  zeh: 8,             // % je dunklem Raum: stößt sich den Zeh
  waescheTag: 20,     // % Wäschekorb pro Tag
  geschirrTag: 60,    // % Geschirr pro Tag (3 Mahlzeiten)
  staubTag: 20,       // % Staub pro Tag
  muellTag: 14,       // % je Tonne pro Tag
  vergessen: 45,      // % : vergisst die Tonne ohne Erinnerung
  socke: 40,          // % : Saugroboter frisst Socke bei vollem Wäschekorb
  abhol: { bio: 1, gelb: 2, rest: 3, papier: 4 }, // Abholtag (0 = Montag)
  klima: 9,           // °C Jahresmittel draußen
  tWohn: 20.5,        // Wunschtemperatur wach
  tSchlaf: 17,        // Wunschtemperatur nachts
  tBad: 22,           // Wunschtemperatur beim Duschen
  heizkraft: 100,     // % Heizleistung
  futterTag: 170,     // % Futter pro Tag (Katze und Hund; kleine Tiere ein Drittel)
  unfug: 100,         // % : wie viel Unsinn die Tiere machen
  gassi: 25,          // Minuten je Hunderunde
  fensterVergessen: 35, // % : vergisst ein offenes Fenster
  luftTempo: 100,     // % : wie schnell die Luft schlecht wird
  luftAb: 60,         // % : ab hier gilt die Luft als verbraucht
  wecker: 420,        // Minuten ab Mitternacht (420 = 07:00)
  bett: 1350,         // 1350 = 22:30
  wecker2: 420,       // Partner: Wecker
  bett2: 1410,        // Partner: ins Bett (1410 = 23:30)
  los2: 480,          // Partner: geht Mo–Fr zur Arbeit
  heim2: 1050,        // Partner: kommt heim (1050 = 17:30)
  tPartner: 1.5,      // °C, die es der Partner wärmer mag
  badGeduld: 6,       // Minuten Warten vor dem Bad bis zur Panne
  stopp: true,        // Vorspulen stoppt bei Panne / dringendem Bedürfnis
  auswertung: true    // Tagesauswertung morgens zeigen
};
const CFG_FELDER = [
  ['sekProStunde', 'Echtsekunden pro Spielstunde', 5, 600, 1],
  ['punkteFaktor', 'Punkte-Faktor', 0.1, 20, 0.1],
  ['preisFaktor', 'Preis-Faktor', 0.1, 10, 0.1],
  ['startPunkte', 'Startpunkte (neues Spiel)', 0, 9999, 5],
  ['rEnergie', 'Müdigkeit pro Stunde', 0, 30, 0.1],
  ['rSatt', 'Hunger pro Stunde', 0, 40, 0.1],
  ['rHygiene', 'Schmutz pro Stunde', 0, 30, 0.1],
  ['rBlase', 'Harndrang pro Stunde', 0, 60, 0.5],
  ['haarTage', 'Tage bis Haare lang sind', 1, 100, 1],
  ['bartTage', 'Tage bis Vollbart', 1, 60, 1],
  ['drehen', 'Umdrehen im Schlaf (% pro Stunde)', 0, 100, 1],
  ['zeh', 'Zeh stoßen im Dunkeln (%)', 0, 100, 1],
  ['waescheTag', 'Wäsche pro Tag (%)', 0, 100, 1],
  ['geschirrTag', 'Geschirr pro Tag (%)', 0, 200, 1],
  ['staubTag', 'Staub pro Tag (%)', 0, 100, 1],
  ['muellTag', 'Müll je Tonne pro Tag (%)', 0, 50, 1],
  ['vergessen', 'Tonne vergessen ohne Erinnerung (%)', 0, 100, 1],
  ['socke', 'Roboter frisst Socke (%)', 0, 100, 1],
  ['klima', 'Jahresmittel draußen (°C)', -20, 35, 1],
  ['tWohn', 'Wunschtemperatur wach (°C)', 15, 28, 0.5],
  ['tSchlaf', 'Wunschtemperatur nachts (°C)', 12, 26, 0.5],
  ['tBad', 'Wunschtemperatur Duschen (°C)', 15, 28, 0.5],
  ['tPartner', 'Partner mag es wärmer (°C)', -4, 5, 0.5],
  ['badGeduld', 'Geduld vor dem Bad (Minuten)', 1, 60, 1],
  ['heizkraft', 'Heizleistung (%)', 20, 300, 5],
  ['fensterVergessen', 'Fenster vergessen (%)', 0, 100, 1],
  ['luftTempo', 'Luft verbraucht sich (%)', 0, 400, 10],
  ['luftAb', 'Luft gilt als schlecht ab (%)', 20, 95, 5],
  ['futterTag', 'Futter pro Tag (%)', 0, 600, 10],
  ['unfug', 'Unfug der Tiere (%)', 0, 400, 10],
  ['gassi', 'Hunderunde (Minuten)', 5, 90, 5]
];
/* ===== ENDE HIER ANPASSEN ===== */

const RAUM = {
  schlaf: { name: 'Schlafzimmer', im: 'im Schlafzimmer', f: 0, x0: 16, x1: 206, win: [76, 130], sw: 201, lampe: 142, heiz: 170 },
  flur:   { get name() { return S && S.hat.dach ? 'Flur OG' : 'Flur'; }, get im() { return 'im ' + this.name; }, f: 0, x0: 214, x1: 292, sw: 286, lampe: 253 },
  bad:    { name: 'Bad',          im: 'im Bad',          f: 0, x0: 300, x1: 466, win: [368, 402], sw: 310, lampe: 348, heiz: 358 },
  wohn:   { name: 'Wohnzimmer',   im: 'im Wohnzimmer',   f: 1, x0: 16, x1: 292, win: [92, 150], sw: 284, lampe: 140, heiz: 202 },
  kueche: { name: 'Küche',        im: 'in der Küche',    f: 1, x0: 300, x1: 466, win: [348, 394], sw: 310, lampe: 338, heiz: 330 },
  keller: { name: 'Keller',       im: 'im Keller',       f: 2, x0: 16, x1: 466, sw: 210, lampe: 326 },
  arbeit: { name: 'Arbeitszimmer', im: 'im Arbeitszimmer', f: -1, x0: 16, x1: 206, sw: 201, lampe: 120, dach: 1 },
  dflur:  { name: 'Flur DG',      im: 'im Flur DG',      f: -1, x0: 214, x1: 292, sw: 286, lampe: 253, dach: 1 },
  hobby:  { name: 'Hobbyraum',    im: 'im Hobbyraum',    f: -1, x0: 300, x1: 466, sw: 310, lampe: 366, dach: 1 }
};
const RAEUME = Object.keys(RAUM), istFlur = r => r === 'flur' || r === 'dflur';
const BODEN = [226, 406, 514]; BODEN[-1] = 46; // -1 = Dachgeschoss
const TUER = 171; // Haustür im Wohnzimmer
const TREPPE = { u: 218, o: 262 };
const WARM = RAEUME.filter(r => RAUM[r].heiz); // Räume mit Heizkörper und Fenster

const LUFTRAUM = [...WARM, 'arbeit', 'hobby', 'keller'], LUEFTER = ['arbeit', 'hobby', 'keller']; // Luftsensor möglich / Lüfter statt Fenster

/* Haustiere: [Symbol, Standardname, Art] */
const TIERE = { katze: ['🐈', 'Minka', 'Katze'], hund: ['🐕', 'Balu', 'Hund'], papagei: ['🦜', 'Coco', 'Papagei'], hamster: ['🐹', 'Krümel', 'Hamster'], fische: ['🐠', 'Blubb', 'Fische'] };
const KATZENPLATZ = [['wohn', 118, 27], ['wohn', 205, 0], ['wohn', 121, 72], ['schlaf', 126, 31], ['schlaf', 37, 98], ['kueche', 452, 96], ['kueche', 371, 72], ['bad', 340, 41], ['flur', 270, 0], ['arbeit', 126, 38], ['dflur', 270, 0], ['hobby', 346, 34]]; // Raum, Stelle, Höhe
const HUNDEPLATZ = [['wohn', 205, 0], ['wohn', 60, 0], ['flur', 272, 0], ['kueche', 410, 0], ['schlaf', 150, 0]];
/* v = Versatz, wenn dort schon jemand ist */
/* still = Bewegungsmelder sieht kaum etwas; frei = zählt als Freizeit; licht = nötige Helligkeit */
const AKT = {
  schlafen:     { raum: 'schlaf', x: 96,  dur: 9999, licht: 0, still: 1, pose: 'liegt', text: 'schläft' },
  umziehen:     { raum: 'schlaf', x: 36, v: 20,  dur: 6,  licht: .28, text: 'zieht sich um' },
  arbeiten:     { get raum() { return S && S.hat.dach ? 'arbeit' : 'schlaf'; }, get x() { return S && S.hat.dach ? 116 : 166; }, dur: 50, licht: .45, still: 1, pose: 'sitzt', text: 'arbeitet im Homeoffice' },
  klo:          { raum: 'bad', x: 383, dur: 6,  licht: .28, still: 1, pose: 'sitzt', text: 'sitzt auf dem Klo' },
  dusche:       { raum: 'bad', x: 438, dur: 12, licht: .28, still: 2, pose: 'dusche', text: 'duscht' },
  zaehne:       { raum: 'bad', x: 338, dur: 4,  licht: .28, text: 'putzt Zähne' },
  rasieren:     { raum: 'bad', x: 338, dur: 10, licht: .45, text: 'rasiert sich' },
  haare:        { raum: 'bad', x: 338, dur: 20, licht: .45, text: 'schneidet sich die Haare' },
  kochen:       { raum: 'kueche', x: 384, dur: 25, licht: .45, text: 'kocht' },
  fruehstueck:  { raum: 'kueche', x: 368, dur: 8,  licht: .4, text: 'macht Frühstück' },
  essen:        { raum: 'kueche', x: 324, v: 36, dur: 15, licht: .28, still: 1, pose: 'sitzt', text: 'isst' },
  kaffeekochen: { raum: 'kueche', x: 414, dur: 10, licht: .28, text: 'kocht Kaffee von Hand' },
  kaffeetrinken:{ raum: 'kueche', x: 324, v: 36, dur: 10, licht: .28, still: 1, pose: 'sitzt', text: 'trinkt Kaffee' },
  aufraeumen:   { raum: 'wohn', x: 160, dur: 40, licht: .4, text: 'räumt Kram weg' },
  lesen:        { raum: 'wohn', x: 134, v: -26, dur: 40, licht: .45, still: 1, pose: 'sitzt', frei: 1, text: 'liest ein Buch' },
  tv:           { raum: 'wohn', x: 108, v: 26, dur: 45, licht: 0, still: 1, pose: 'sitzt', frei: 1, text: 'schaut eine Serie' },
  sport:        { raum: 'wohn', x: 196, dur: 25, licht: .28, frei: 1, text: 'macht Sport' },
  gitarre:      { raum: 'wohn', x: 108, v: 26, dur: 30, licht: .28, pose: 'sitzt', frei: 1, text: 'spielt Gitarre' },
  waschladen:   { raum: 'keller', x: 360, dur: 8,  licht: .28, text: 'füllt die Waschmaschine' },
  umladen:      { raum: 'keller', x: 386, dur: 7,  licht: .28, text: 'räumt Wäsche in den Trockner' },
  falten:       { raum: 'keller', x: 280, dur: 20, licht: .4,  text: 'legt Wäsche zusammen' },
  schauen:      { raum: 'keller', x: 360, dur: 2,  licht: .28, text: 'sieht nach der Wäsche' },
  spuelen:      { raum: 'kueche', x: 364, dur: 20, licht: .28, text: 'spült von Hand ab' },
  einraeumen:   { raum: 'kueche', x: 368, dur: 5,  licht: .28, text: 'räumt die Spülmaschine ein' },
  ausraeumen:   { raum: 'kueche', x: 368, dur: 6,  licht: .28, text: 'räumt die Spülmaschine aus' },
  saugen:       { raum: 'wohn', x: 130, dur: 35, licht: .28, text: 'saugt Staub' },
  befreien:     { raum: 'wohn', x: 120, dur: 5,  licht: .28, text: 'zieht eine Socke aus dem Roboter' },
  malen:        { raum: 'hobby', x: 404, dur: 35, licht: .45, frei: 1, text: 'malt ein Bild' },
  basteln:      { raum: 'hobby', x: 346, dur: 40, licht: .45, still: 1, frei: 1, text: 'baut an der Eisenbahn' },
  fuettern:     { raum: 'wohn', x: 258, dur: 5, licht: .28, text: 'füttert die Tiere' },
  kuscheln:     { raum: 'wohn', x: 176, dur: 25, licht: .28, frei: 1, text: 'spielt mit den Tieren' },
  pflanzen:     { raum: 'wohn', x: 72,  dur: 10, licht: .28, frei: 1, text: 'gießt die Pflanze' }
};
const BEFEHLE = [
  ['klo', '🚽', 'Aufs Klo'], ['dusche', '🚿', 'Duschen'], ['kochen', '🍲', 'Kochen'], ['kaffee', '☕', 'Kaffee'],
  ['schlafen', '🛏️', 'Schlafen'], ['lesen', '📖', 'Lesen'], ['tv', '📺', 'Serie'], ['sport', '🏋️', 'Sport'],
  ['gitarre', '🎸', 'Gitarre'], ['rasieren', '🪒', 'Rasieren'], ['haare', '✂️', 'Haare schneiden'], ['zaehne', '🪥', 'Zähne putzen'],
  ['malen', '🎨', 'Malen', 'dach'], ['basteln', '🚂', 'Eisenbahn', 'dach'],
  ['kuscheln', '🐾', 'Spielen', 'katze', 'hund'], ['fuettern', '🥣', 'Füttern', ...Object.keys(TIERE)], ['gassi', '🦮', 'Gassi gehen', 'hund'],
  ['waesche', '🧺', 'Wäsche'], ['abwasch', '🍽️', 'Abwasch'], ['saugen', '🧹', 'Staubsaugen'],
  ['fenster', '🪟', 'Fenster zu'], ['tonne', '🗑️', 'Tonne raus'],
  ['hof', '♻️', 'Wertstoffhof']
];

/* Shop: neue Geräte einfach als Zeile ergänzen */
const SHOP = [
  { g: 'Ausbau', id: 'dach', name: 'Dachgeschoss', icon: '🏠', preis: 600, text: 'Zwei neue Räume: Arbeitszimmer und Hobbyraum. Unten wird Platz für ein Doppelbett.' },
  { g: 'Ausbau', id: 'partner', name: 'Partner zieht ein', icon: '🧑‍🤝‍🧑', preis: 500, braucht: 'dach', text: 'Eine zweite Person mit eigenem Rhythmus. Name und Aussehen stellst du unter Figur ein.' },
  ...['arbeit', 'dflur', 'hobby'].flatMap(r => [
    { g: 'Ausbau', id: 'lampe_' + r, name: 'Smarte Lampe ' + RAUM[r].name, icon: '💡', preis: 100, braucht: 'dach', text: 'Lässt sich über Regeln schalten und dimmen.' },
    { g: 'Ausbau', id: 'melder_' + r, name: 'Bewegungsmelder ' + RAUM[r].name, icon: '👁️', preis: 100, braucht: 'dach', text: 'Sieht Bewegung – aber niemanden, der still sitzt.' }]),
  { g: 'Haustiere', id: 'katze', name: 'Katze', icon: '🐈', preis: 250, text: 'Macht, was sie will. Läuft vor jeden Melder und will ständig rein und raus.' },
  { g: 'Haustiere', id: 'hund', name: 'Hund', icon: '🐕', preis: 350, text: 'Will dreimal am Tag raus und freut sich über jeden.' },
  { g: 'Haustiere', id: 'papagei', name: 'Papagei', icon: '🦜', preis: 200, text: 'Hört gut zu und spricht alles nach. Auch Befehle an den Lautsprecher.' },
  { g: 'Haustiere', id: 'hamster', name: 'Hamster', icon: '🐹', preis: 120, text: 'Verschläft den Tag und läuft nachts einen Marathon.' },
  { g: 'Haustiere', id: 'fische', name: 'Fische', icon: '🐠', preis: 100, text: 'Ruhig, bunt und genügsam. Frieren aber schnell.' },
  { g: 'Haustiere', id: 'immun', name: 'Tierimmune Melder', icon: '🛡️', preis: 180, tier: 1, text: 'Rüstet alle Bewegungsmelder um. Sie sehen dann keine Tiere mehr.' },
  { g: 'Haustiere', id: 'automat', name: 'Futterautomat', icon: '🥣', preis: 200, tier: 1, text: 'Füllt Näpfe per Regel und merkt, wenn einer leer ist.' },
  { g: 'Haustiere', id: 'klappe', name: 'Smarte Katzenklappe', icon: '🚪', preis: 180, braucht: 'katze', text: 'Die Katze geht allein raus und rein. Weiß, welches Tier draußen ist.' },
  { g: 'Licht', id: 'lampe_bad', name: 'Smarte Lampe Bad', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_schlaf', name: 'Smarte Lampe Schlafzimmer', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_kueche', name: 'Smarte Lampe Küche', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_wohn', name: 'Smarte Lampe Wohnzimmer', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_flur', get name() { return 'Smarte Lampe ' + RAUM.flur.name; }, icon: '💡', preis: 90, text: 'Der Flur hat kein Fenster. Ein Nachtlicht rettet Zehen.' },
  { g: 'Sensoren', id: 'melder_bad', name: 'Bewegungsmelder Bad', icon: '👁️', preis: 35, text: 'Sieht Bewegung – aber niemanden, der still sitzt.' },
  { g: 'Sensoren', id: 'melder_schlaf', name: 'Bewegungsmelder Schlafzimmer', icon: '👁️', preis: 35, text: 'Achtung: Umdrehen im Schlaf ist auch Bewegung.' },
  { g: 'Sensoren', id: 'melder_kueche', name: 'Bewegungsmelder Küche', icon: '👁️', preis: 35, text: 'Sieht Bewegung – aber niemanden, der still sitzt.' },
  { g: 'Sensoren', id: 'melder_wohn', name: 'Bewegungsmelder Wohnzimmer', icon: '👁️', preis: 35, text: 'Wer lange still liest, wird leicht übersehen.' },
  { g: 'Sensoren', id: 'melder_flur', get name() { return 'Bewegungsmelder ' + RAUM.flur.name; }, icon: '👁️', preis: 110, text: 'Hier kommt jeder vorbei, der nach oben oder ins Bad will.' },
  { g: 'Sensoren', id: 'uhr', name: 'Zeitplan-Modul', icon: '🕖', preis: 30, text: 'Uhrzeiten als Auslöser und Zeitfenster als Bedingung.' },
  { g: 'Sensoren', id: 'helligkeit', name: 'Helligkeitssensor außen', icon: '🌗', preis: 45, text: 'Weiß, ob es draußen hell oder dunkel ist – auch wenn die Tage kürzer werden.' },
  { g: 'Sensoren', id: 'wecker', name: 'Smarter Wecker', icon: '⏰', preis: 55, text: 'Löst Regeln aus und weiß, ob jemand schläft.' },
  { g: 'Sensoren', id: 'praesenz', name: 'Präsenzmelder-Set', icon: '📡', preis: 400, text: 'Für jeden Raum einer. Merkt auch, wenn jemand ganz still sitzt oder schläft.' },
  { g: 'Sensoren', id: 'klingel', name: 'Smarte Türklingel', icon: '🔔', preis: 160, text: 'Erkennt an der Haustür, wer geht und wer heimkommt.' },
  { g: 'Rollos', id: 'rollo_schlaf', name: 'Rollomotor Schlafzimmer', icon: '🪟', preis: 80, text: 'Fährt das Rollo per Regel.' },
  { g: 'Rollos', id: 'rollo_wohn', name: 'Rollomotor Wohnzimmer', icon: '🪟', preis: 80, text: 'Fährt das Rollo per Regel.' },
  { g: 'Rollos', id: 'rollo_kueche', name: 'Rollomotor Küche', icon: '🪟', preis: 80, text: 'Fährt das Rollo per Regel.' },
  { g: 'Rollos', id: 'rollo_bad', name: 'Rollomotor Bad', icon: '🪟', preis: 80, text: 'Sichtschutz beim Duschen – hoffentlich.' },
  ...WARM.map(r => ({ g: 'Klima', id: 'therm_' + r, name: 'Thermostat ' + RAUM[r].name, icon: '🌡️', preis: 160, text: 'Misst die Temperatur und hält sie auf Wunsch.' })),
  { g: 'Klima', id: 'kontakt', name: 'Fensterkontakte', icon: '🪟', preis: 200, text: 'Melden, wenn ein Fenster auf- oder zugeht.' },
  ...WARM.map(r => ({ g: 'Lüftung', id: 'fmotor_' + r, name: 'Fenstermotor ' + RAUM[r].name, icon: '⚙️', preis: 300, text: 'Öffnet und schließt das Fenster per Regel. Messen kann er nichts.' })),
  ...LUEFTER.map(r => ({ g: 'Lüftung', id: 'luefter_' + r, name: 'Lüfter ' + RAUM[r].name, icon: '🌬️', preis: 180, braucht: r === 'keller' ? 'keller' : 'dach', text: 'Bläst verbrauchte Luft nach draußen. Schaltet nur, misst nichts.' })),
  ...LUFTRAUM.map(r => ({ g: 'Lüftung', id: 'luft_' + r, name: 'Luftsensor ' + RAUM[r].name, icon: '🍃', preis: 120, ...(RAUM[r].dach ? { braucht: 'dach' } : r === 'keller' ? { braucht: 'keller' } : {}), text: r === 'keller' ? 'Merkt, wenn es im Keller zu feucht wird.' : 'Merkt, wenn die Luft verbraucht ist.' })),
  { g: 'Unterhaltung', id: 'tv', name: 'Smart-TV', icon: '📺', preis: 350, text: 'Hört auf Zuruf und auf Regeln. Nie wieder Fernbedienung suchen.' },
  { g: 'Unterhaltung', id: 'musik', name: 'Musikanlage', icon: '🎶', preis: 500, text: 'Lautsprecher in jedem Raum. Die Musik kann deiner Figur folgen.' },
  { g: 'Zentrale', id: 'szenen', name: 'Szenen', icon: '🎬', preis: 300, text: 'Fasst mehrere Aktionen unter einem Namen zusammen.' },
  { g: 'Küche', id: 'kaffee', name: 'Smarte Kaffeemaschine', icon: '☕', preis: 120, text: 'Brüht auf Befehl. Kaffee wird nach 90 Minuten kalt.' },
  { g: 'Keller', id: 'keller', name: 'Waschkeller', icon: '🏚️', preis: 400, text: 'Neuer Raum mit einfacher Waschmaschine und Trockner. Nie wieder Waschsalon.' },
  { g: 'Keller', id: 'lampe_keller', name: 'Smarte Lampe Keller', icon: '💡', preis: 120, braucht: 'keller', text: 'Im Keller ist es immer dunkel, auch mittags.' },
  { g: 'Keller', id: 'melder_keller', name: 'Bewegungsmelder Keller', icon: '👁️', preis: 140, braucht: 'keller', text: 'Sieht, wenn jemand mit dem Wäschekorb kommt.' },
  { g: 'Keller', id: 'wm', name: 'Smarte Waschmaschine', icon: '🧺', preis: 250, braucht: 'keller', text: 'Startet per Regel und meldet, wenn sie fertig ist.' },
  { g: 'Keller', id: 'tr', name: 'Smarter Trockner', icon: '🌀', preis: 250, braucht: 'keller', text: 'Startet per Regel und meldet, wenn er fertig ist.' },
  { g: 'Haushalt', id: 'sm', name: 'Smarte Spülmaschine', icon: '🍽️', preis: 300, text: 'Schluss mit Abwasch von Hand. Startet per Regel.' },
  { g: 'Haushalt', id: 'robo', name: 'Saugroboter-Duo', icon: '🤖', preis: 450, text: 'Einer je Etage, eine Runde dauert 60 Minuten. Bewegungsmelder sehen ihn auch.' },
  { g: 'Haushalt', id: 'mess', name: 'Messsteckdosen', icon: '🔌', preis: 120, text: 'Messen den Verbrauch und machen auch einfache Maschinen schlau.' },
  { g: 'Haushalt', id: 'muell', name: 'Müllkalender', icon: '🗑️', preis: 150, text: 'Meldet um 18 Uhr, wenn am nächsten Morgen eine Tonne abgeholt wird.' },
  { g: 'Haushalt', id: 'laut', name: 'Lautsprecher', icon: '🔊', preis: 180, text: 'Durchsagen im ganzen Haus. Wirklich im ganzen Haus.' },
  { g: 'Zentrale', id: 'oder', name: 'Baustein ODER', icon: '🔀', preis: 40, text: 'Verknüpft Bedingungen: Es reicht, wenn eine stimmt.' },
  { g: 'Zentrale', id: 'nicht', name: 'Baustein NICHT', icon: '🚫', preis: 40, text: 'Dreht eine Bedingung um.' },
  { g: 'Schaltplan', id: 'plan', name: 'Schaltplan', icon: '🔗', preis: 400, text: 'Bausteine frei anordnen und mit Linien verbinden. UND ist schon dabei.' },
  { g: 'Schaltplan', id: 'g_nand', name: 'Baustein NAND', icon: '⊼', preis: 60, braucht: 'plan', text: 'Nur aus, wenn alle Eingänge an sind.' },
  { g: 'Schaltplan', id: 'g_nor', name: 'Baustein NOR', icon: '⊽', preis: 60, braucht: 'plan', text: 'Nur an, wenn kein Eingang an ist.' },
  { g: 'Schaltplan', id: 'g_xor', name: 'Baustein XOR', icon: '⊻', preis: 80, braucht: 'plan', text: 'An, wenn genau ein Eingang an ist.' },
  { g: 'Schaltplan', id: 'g_ein', name: 'Einschaltverzögerung', icon: '⏳', preis: 90, braucht: 'plan', text: 'Geht erst an, wenn das Signal eine Weile anliegt.' },
  { g: 'Schaltplan', id: 'g_aus', name: 'Ausschaltverzögerung', icon: '⌛', preis: 90, braucht: 'plan', text: 'Bleibt nach dem Signal noch eine Weile an.' },
  { g: 'Schaltplan', id: 'g_impuls', name: 'Impuls', icon: '⚡', preis: 80, braucht: 'plan', text: 'Macht aus jedem Einschalten ein kurzes Signal.' },
  { g: 'Schaltplan', id: 'g_merker', name: 'Merker', icon: '📌', preis: 120, braucht: 'plan', text: 'Setzen schaltet an, Rücksetzen schaltet aus.' },
  { g: 'Schaltplan', id: 'g_zaehler', name: 'Zähler', icon: '🔢', preis: 120, braucht: 'plan', text: 'Geht nach einer bestimmten Zahl von Signalen an.' },
  { g: 'Schaltplan', id: 'g_hyst', name: 'Hysterese', icon: '🌡️', preis: 150, braucht: 'plan', text: 'Getrennte Temperaturen für an und aus, damit nichts flattert.' },
  { g: 'Zentrale', id: 'bed', name: 'Weitere Bedingung je Regel', icon: '🧩', preis: 45, max: 3, mal: 1.6, text: 'Mehr Karten im Und-Teil einer Regel.' },
  { g: 'Zentrale', id: 'platz', name: 'Weiterer Regelplatz', icon: '📋', preis: 20, max: 34, mal: 1.14, text: 'Platz für eine Regel mehr.' }
];

const DIMM = [[100, '100 %'], [40, '40 %'], [10, '10 % (Nachtlicht)'], [0, 'aus']];
const GER = { wm: 'Waschmaschine', tr: 'Trockner', sm: 'Spülmaschine', robo: 'Saugroboter' };
const GRAD = [10, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28];
const LAUT = [[20, 'leise'], [50, 'normal'], [90, 'laut'], [0, 'aus']];
const ORTE = [['folgt', 'folgt der Figur'], ['haus', 'ganzes Haus'], ...RAEUME.filter(r => r !== 'keller' && !istFlur(r)).map(r => [r, RAUM[r].name])];
const WATT = [2, 5, 10, 50];
const WARTE = [5, 10, 15, 30, 60, 120, 240, 480];
const TONNEN = { bio: ['Bio', '#7a5a3a'], gelb: ['Gelbe Tonne', '#d9b23c'], rest: ['Restmüll', '#55595d'], papier: ['Papier', '#4c7396'] };
const RUHE = [2, 5, 10, 15, 20, 30, 45, 60];

/* Bausteine: neue Auslöser/Bedingungen/Aktionen hier ergänzen. raum = Gerätepräfix für die Raumauswahl */
const WENN = {
  bew:    { name: 'Bewegung erkannt', raum: 'melder' },
  ruhe:   { name: 'Keine Bewegung seit …', raum: 'melder', min: 1 },
  zeit:   { name: 'Uhrzeit erreicht', hat: 'uhr', zeit: 1 },
  dunkel: { name: 'Draußen wird es dunkel', hat: 'helligkeit' },
  hell:   { name: 'Draußen wird es hell', hat: 'helligkeit' },
  wecker: { name: 'Der Wecker klingelt', hat: 'wecker' },
  beladen: { name: 'Maschine ist beladen', ger: ['wm', 'tr', 'sm'] },
  fertig: { name: 'Gerät ist fertig', ger: ['wm', 'tr', 'sm'] },
  watt:   { name: 'Verbrauch fällt unter …', ger: ['wm', 'tr', 'sm'], mess: 1 },
  muell:  { name: 'Morgen ist Müllabfuhr (18 Uhr)', hat: 'muell' },
  temp:   { name: 'Temperatur wird …', raum: 'therm', grad: 1 },
  fenster:{ name: 'Fenster geht auf oder zu', hat: 'kontakt', fr: 1, zw: [[1, 'geht auf'], [0, 'geht zu']] },
  luft:   { name: 'Luft wird schlecht oder gut', raum: 'luft', zw: [[1, 'wird schlecht'], [0, 'wird wieder gut']] },
  tv:     { name: 'Fernseher geht an oder aus', hat: 'tv', zw: [[1, 'geht an'], [0, 'geht aus']] },
  kommt:  { name: 'Person kommt heim', hat: 'klingel', pers: 1 },
  geht:   { name: 'Person geht aus dem Haus', hat: 'klingel', pers: 1 },
  betritt:{ name: 'Leerer Raum wird betreten', hat: 'praesenz', rr: 1 },
  leer:   { name: 'Raum wird leer', hat: 'praesenz', rr: 1 },
  napf:   { name: 'Napf wird leer', hat: 'automat', tier: 'alle' },
  szene:  { name: 'Szene startet', hat: 'szenen', sz: 1 }
};
const UND = {
  dunkel:   { name: 'Draußen ist es dunkel', hat: 'helligkeit' },
  zwischen: { name: 'Uhrzeit liegt zwischen …', hat: 'uhr', von: 1 },
  werktag:  { name: 'Es ist Montag bis Freitag', hat: 'uhr' },
  bewegung: { name: 'Gerade Bewegung (letzte 5 Min)', raum: 'melder' },
  lampean:  { name: 'Lampe ist an', raum: 'lampe' },
  rollozu:  { name: 'Rollo ist unten', raum: 'rollo' },
  wach:     { name: 'Niemand schläft', hat: 'wecker' },
  daheim:   { name: 'Jemand ist zu Hause', hat: 'laut' },
  jemand:   { name: 'Jemand ist im Raum', hat: 'praesenz', rr: 1 },
  zuhaus:   { name: 'Person ist zu Hause', hat: 'klingel', pers: 2 },
  alleschl: { name: 'Alle schlafen', hat: 'wecker', hat2: 'partner' },
  napf:     { name: 'Napf ist leer', hat: 'automat', tier: 'alle' },
  tierraus: { name: 'Tier ist draußen', hat: 'klappe', tier: 'raus' },
  voll:     { name: 'Maschine ist beladen', ger: ['wm', 'tr', 'sm'] },
  muell:    { name: 'Morgen ist Müllabfuhr', hat: 'muell' },
  temp:     { name: 'Temperatur ist …', raum: 'therm', grad: 1 },
  fenster:  { name: 'Fenster ist offen', hat: 'kontakt', fr: 1 },
  luft:     { name: 'Luft ist verbraucht', raum: 'luft' },
  tv:       { name: 'Fernseher läuft', hat: 'tv' },
  musik:    { name: 'Musik läuft', hat: 'musik' }
};
const DANN = {
  lampe:  { name: 'Lampe schalten', raum: 'lampe', dimm: 1 },
  rollo:  { name: 'Rollo fahren', raum: 'rollo', rz: 1 },
  kaffee: { name: 'Kaffee brühen', hat: 'kaffee' },
  start:  { name: 'Gerät starten', ger: ['wm', 'tr', 'sm', 'robo'] },
  sagen:  { name: 'Durchsage machen', hat: 'laut' },
  blink:  { name: 'Lampe blinken lassen', raum: 'lampe' },
  warten: { name: 'Warten, dann weiter', wart: 1 },
  heiz:   { name: 'Heizung einstellen', raum: 'therm', soll: 1 },
  fmotor: { name: 'Fenster öffnen oder schließen', raum: 'fmotor', zw: [[1, 'auf'], [0, 'zu']] },
  luefter:{ name: 'Lüfter schalten', raum: 'luefter', zw: [[1, 'an'], [0, 'aus']] },
  tv:     { name: 'Fernseher schalten', hat: 'tv', zw: [[1, 'an'], [0, 'aus']] },
  musik:  { name: 'Musik spielen', hat: 'musik', laut: 1 },
  futter: { name: 'Tiere füttern', hat: 'automat', tier: 'alle' },
  klappe: { name: 'Katzenklappe', hat: 'klappe', zw: [[0, 'verriegeln'], [1, 'entriegeln']] },
  szene:  { name: 'Szene starten', hat: 'szenen', sz: 1 }
};

/* Kurze Erklärungen hinter dem Fragezeichen */
const HILFE = {
  wenn: {
    bew: 'Löst aus, wenn der Melder nach einer Pause wieder Bewegung sieht. Beispiel: Licht an beim Reinkommen.',
    ruhe: 'Löst einmal aus, wenn der Melder so lange nichts gesehen hat. Wer still sitzt, zählt als weg.',
    zeit: 'Löst jeden Tag genau zu dieser Uhrzeit aus.',
    dunkel: 'Löst abends aus, sobald es draußen dunkel wird. Passt sich der Jahreszeit an.',
    hell: 'Löst morgens aus, sobald es draußen hell wird. Passt sich der Jahreszeit an.',
    wecker: 'Löst Montag bis Freitag aus, wenn der Wecker klingelt.',
    beladen: 'Löst aus, sobald die Maschine gefüllt ist. Gut, um sie gleich zu starten.',
    fertig: 'Löst aus, wenn das Programm durch ist. Eine Durchsage weiß dann, worum es geht.',
    watt: 'Löst aus, wenn der Verbrauch unter den Wert sinkt. Beim Einweichen sind es 4 W, fertig ist die Maschine bei 1 W.',
    muell: 'Löst um 18 Uhr aus, wenn am nächsten Morgen eine Tonne geleert wird.',
    temp: 'Löst in dem Moment aus, in dem die Temperatur den Wert kreuzt.',
    fenster: 'Löst aus, wenn das Fenster geöffnet oder geschlossen wird.',
    luft: 'Löst aus, wenn der Luftsensor umschlägt. Schlecht wird sie durchs Schlafen, Duschen, Kochen und Arbeiten, im Keller durch nasse Wäsche.',
    tv: 'Löst aus, wenn der Fernseher an- oder ausgeht, egal durch wen.',
    kommt: 'Löst aus, wenn jemand von draußen heimkommt. Kurz die Tonne rausbringen zählt nicht.',
    geht: 'Löst aus, wenn jemand das Haus verlässt. Vorsicht: Vielleicht ist noch jemand da.',
    betritt: 'Löst aus, wenn jemand in einen Raum kommt, in dem vorher niemand war.',
    leer: 'Löst aus, sobald die letzte Person den Raum verlässt. Der Saugroboter zählt nicht.',
    napf: 'Löst aus, sobald ein Napf fast leer ist. Dann den Futterautomaten starten.',
    szene: 'Löst aus, wenn diese Szene startet. So kannst du eine Szene erweitern.'
  },
  und: {
    dunkel: 'Stimmt, solange es draußen dunkel ist. Fensterlose Räume sind auch tagsüber dunkel, das merkt der Sensor nicht.',
    zwischen: 'Stimmt in diesem Zeitfenster. Es darf über Mitternacht gehen, zum Beispiel 22:00 bis 06:00.',
    werktag: 'Stimmt Montag bis Freitag.',
    bewegung: 'Stimmt, wenn in den letzten 5 Minuten Bewegung war.',
    lampean: 'Stimmt, solange die Lampe an ist, egal wie hell.',
    rollozu: 'Stimmt, wenn das Rollo ganz unten ist.',
    wach: 'Stimmt, solange niemand schläft. Schützt vor lauten Geräten bei Nacht.',
    daheim: 'Stimmt, solange jemand im Haus ist.',
    jemand: 'Stimmt, solange jemand im Raum ist, auch beim Lesen und Schlafen. Der Saugroboter zählt nicht.',
    zuhaus: 'Stimmt, solange genau diese Person im Haus ist.',
    alleschl: 'Stimmt, wenn alle schlafen, die zu Hause sind. Sicherer als eine feste Uhrzeit.',
    napf: 'Stimmt, solange der Napf fast leer ist. Schützt vor doppeltem Füttern.',
    tierraus: 'Stimmt, solange das Tier draußen ist. Prüfe das, bevor du die Klappe verriegelst.',
    voll: 'Stimmt, wenn die Maschine beladen ist. Bei der Spülmaschine ab 60 % voll.',
    muell: 'Stimmt am Tag vor einer Abholung.',
    temp: 'Stimmt, solange die Temperatur unter oder über dem Wert liegt.',
    fenster: 'Stimmt, solange das Fenster offen ist.',
    luft: 'Stimmt, sobald die Luft schlecht ist, und bleibt so, bis wirklich gut gelüftet wurde. Da flattert nichts.',
    tv: 'Stimmt, solange der Fernseher läuft.',
    musik: 'Stimmt, solange irgendwo Musik läuft.'
  },
  dann: {
    lampe: 'Schaltet oder dimmt die Lampe. 10 % reichen als Nachtlicht, zum Lesen braucht es 40 %.',
    rollo: 'Fährt das Rollo hoch, halb oder runter. Unten bleibt im Sommer die Hitze draußen.',
    kaffee: 'Brüht eine Tasse. Nach 90 Minuten ist sie kalt.',
    start: 'Startet das Gerät. Maschinen müssen vorher beladen sein.',
    sagen: 'Sagt im ganzen Haus an, was ausgelöst hat. Wer schläft, wird davon wach.',
    blink: 'Lässt die Lampe 10 Minuten blinken. Das sieht nur, wer im Raum ist.',
    warten: 'Hält die Regel an und macht danach mit der nächsten Aktion weiter.',
    heiz: 'Stellt das Thermostat ein. Aufheizen dauert, also früh genug starten.',
    fmotor: 'Fährt das Fenster auf oder zu. Denk an die Heizung und daran, wer gerade im Raum ist. Gut gelüftet ist nach etwa 10 Minuten.',
    luefter: 'Schaltet den Lüfter. Nach etwa 20 Minuten ist die Luft wieder gut.',
    tv: 'Schaltet den Fernseher. Läuft er abends, setzt sich die Figur gern davor.',
    musik: 'Spielt Musik. Leise und normal heben die Laune, laut stört nachts alle.',
    futter: 'Füllt den Napf ganz auf. War er noch gut gefüllt, wird das Tier kugelrund.',
    klappe: 'Verriegelt oder entriegelt die Klappe. Wer draußen ist, bleibt dann draußen.',
    szene: 'Führt alle Aktionen der Szene aus.'
  },
  shop: {
    lampe: 'Beispiel: Wenn Bewegung im Raum, dann Lampe an. Ohne smarte Lampe muss die Figur zum Schalter.',
    melder: 'Beispiel: 20 Minuten keine Bewegung, dann Licht aus. Auch Umdrehen im Bett und der Saugroboter lösen ihn aus.',
    rollo: 'Beispiel: Wenn es draußen dunkel wird, Rollo runter. Spart jedes Mal 4 Minuten Kurbeln.',
    therm: 'Beispiel: Um 5:30 Uhr auf 21 °C, um 20 Uhr auf 17 °C. Ohne Thermostat gibt es nur auf oder zu.',
    uhr: 'Schaltet Uhrzeit, Zeitfenster und Werktage frei.', helligkeit: 'Schaltet „wird dunkel“, „wird hell“ und „ist dunkel“ frei. Besser als feste Uhrzeiten.',
    wecker: 'Schaltet „Wecker klingelt“ und „Niemand schläft“ frei. Wochenenden bleiben ruhig.', kaffee: 'Beispiel: Wenn der Wecker klingelt, Kaffee brühen. Dann ist er nach Dusche und Anziehen noch heiß.',
    praesenz: 'Beispiel im Schaltplan: Jemand ist im Wohnzimmer UND draußen dunkel, dann Lampe an. Beim Lesen bleibt es hell.', klingel: 'Beispiel: Person kommt heim, dann Licht im Wohnzimmer an und Heizung höher.',
    dach: 'Der Schreibtisch zieht nach oben. Beide Räume haben anfangs normale Lichtschalter. Im Hobbyraum gibt es Malen und Eisenbahn als Freizeit.', partner: 'Arbeitet Montag bis Freitag auswärts, geht später ins Bett und mag es wärmer. Handgriffe von beiden zählen zusammen, Freizeit auch.',
    katze: 'Ohne Klappe steht sie vor der Haustür und wartet, bis jemand öffnet. Fährt gern auf dem Saugroboter mit.', hund: 'Morgens, nachmittags und abends geht jemand mit ihm raus. Das zählt nicht als Handgriff und hebt die Laune.', papagei: 'Wenn ihm langweilig ist, ruft er dem Lautsprecher Befehle zu. Dafür braucht es Lautsprecher und smarte Lampe im Wohnzimmer.',
    hamster: 'Steht im Hobbyraum, ohne Dachgeschoss im Schlafzimmer. Sein Rad löst nachts den Bewegungsmelder aus.', fische: 'Das Aquarium steht im Wohnzimmer. Unter 17 °C wird es ihnen dort zu kalt.', immun: 'Den Saugroboter sehen die Melder weiterhin. Menschen natürlich auch.',
    automat: 'Beispiel: Wenn ein Napf leer wird, alle Tiere füttern. Spart Handgriffe und nächtliche Weckrufe.', klappe: 'Beispiel im Schaltplan: NICHT Katze draußen UND zwischen 21 und 7 Uhr, dann verriegeln. Um 7 Uhr wieder entriegeln.',
    fmotor: 'Öffnet eine Regel das Fenster, lüftet in diesem Raum niemand mehr selbst. Ob es offen ist, wissen nur die Fensterkontakte.', luefter: 'Beispiel im Schaltplan: Luft ist verbraucht, dann Lüfter an. Er geht von selbst wieder aus, wenn die Luft gut ist.', luft: 'Beispiel: Luft im Bad wird schlecht, dann Fenster auf. Wird wieder gut, dann Fenster zu. Ohne Motor hilft eine Durchsage.',
    kontakt: 'Beispiel: Fenster geht auf, dann Heizung auf 10 °C. Geht es zu, wieder auf 21 °C.', tv: 'Beispiel: Wenn der Fernseher angeht und es dunkel ist, Licht auf 40 % und Rollo runter.',
    musik: 'Beispiel: Um 16 Uhr leise Musik, die der Figur folgt. Vorher prüfen, ob der Fernseher läuft.', szenen: 'Beispiel: „Gute Nacht“ schaltet alle Lampen aus, fährt die Rollos runter und senkt die Heizung.',
    keller: 'Spart den Waschsalon, also rund zwei Stunden je Wäsche.', wm: 'Schaltet „beladen“, „fertig“ und „starten“ für die Waschmaschine frei.', tr: 'Schaltet „beladen“, „fertig“ und „starten“ für den Trockner frei.',
    sm: 'Spart den Abwasch von Hand. Starten lohnt sich ab 60 % Füllung.', robo: 'Beispiel: Um 11 Uhr starten. Fährt auf beiden Etagen, aber nicht im Keller.',
    mess: 'Schaltet „Verbrauch fällt unter“ frei, auch für Maschinen, die selbst nichts melden.', muell: 'Beispiel: Morgen ist Müllabfuhr, dann Durchsage. So steht immer die richtige Tonne draußen.',
    laut: 'Schaltet Durchsagen und „Jemand ist zu Hause“ frei. Das Thema kommt aus dem Auslöser.', oder: 'Beispiel: draußen dunkel ODER Rollo unten. Gilt für Karten und Schaltplan.', nicht: 'Beispiel: NICHT zwischen 22 und 6 Uhr. Gilt für Karten und Schaltplan.',
    bed: 'Jede Regelkarte bekommt Platz für eine Bedingung mehr.', platz: 'Karten und Schaltpläne belegen je einen Platz.', plan: 'Für alles, was mit Karten umständlich wird. Ein Plan belegt einen Regelplatz, egal wie groß er ist.'
  }
};
/* Logikbausteine: z = Zeichen, p = Eingänge, hat = nötiger Kauf */
const LOGIK = {
  und:     { name: 'UND', z: '&', p: [''], kurz: 'An, wenn alle Eingänge an sind.', bsp: 'Bewegung UND draußen dunkel: Licht nur, wenn man es braucht.' },
  oder:    { name: 'ODER', z: '≥1', p: [''], hat: 'oder', kurz: 'An, wenn mindestens ein Eingang an ist.', bsp: 'Bewegung im Bad ODER im Flur.' },
  nicht:   { name: 'NICHT', z: '1', p: [''], hat: 'nicht', neg: 1, kurz: 'Dreht das Signal um: aus „an“ wird „aus“ und umgekehrt.', bsp: 'NICHT Fernseher läuft.' },
  nand:    { name: 'NAND', z: '&', p: [''], hat: 'g_nand', neg: 1, kurz: 'Nur aus, wenn alle Eingänge an sind.', bsp: 'Heizung an, außer Fenster offen und Sommer zugleich.' },
  nor:     { name: 'NOR', z: '≥1', p: [''], hat: 'g_nor', neg: 1, kurz: 'Nur an, wenn kein Eingang an ist.', bsp: 'Weder Bewegung unten noch oben: alles aus.' },
  xor:     { name: 'XOR', z: '=1', p: [''], hat: 'g_xor', kurz: 'An, wenn genau ein Eingang an ist.', bsp: 'Fernseher oder Musik, aber nicht beides.' },
  ein:     { name: 'Ein-Verzögerung', z: '⏳', p: [''], hat: 'g_ein', zeit: 1, kurz: 'Geht erst an, wenn das Signal so lange anliegt.', bsp: 'Fenster 15 Minuten offen: Durchsage.' },
  aus:     { name: 'Aus-Verzögerung', z: '⌛', p: [''], hat: 'g_aus', zeit: 1, kurz: 'Bleibt nach dem Signal noch so lange an.', bsp: 'Treppenlicht: 5 Minuten nach der letzten Bewegung aus.' },
  impuls:  { name: 'Impuls', z: '⚡', p: [''], hat: 'g_impuls', kurz: 'Macht aus jedem Einschalten ein Signal von einer Minute.', bsp: 'Den Roboter nur einmal starten, auch wenn das Signal anliegt.' },
  merker:  { name: 'Merker', z: 'SR', p: ['S', 'R'], hat: 'g_merker', kurz: 'S schaltet an und bleibt an, bis R kommt. R gewinnt.', bsp: 'S: Fernseher an. R: Schlafenszeit.' },
  zaehler: { name: 'Zähler', z: '123', p: ['+', 'R'], hat: 'g_zaehler', zahl: 1, kurz: 'Geht an, wenn an + genug Signale kamen. R stellt auf 0.', bsp: 'Nach 3 Mal Bewegung in der Nacht: Nachtlicht an.' },
  hyst:    { name: 'Hysterese', z: '⇅', p: [], hat: 'g_hyst', hyst: 1, kurz: 'Unter dem ersten Wert an, über dem zweiten aus. Dazwischen bleibt es, wie es ist.', bsp: 'Unter 18 °C heizen, erst über 21 °C aufhören.' }
};
const VERZ = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 120, 240];

const PANNEN = {
  klo_dunkel:   ['🚽', 'Sitzung im Dunkeln', '{n} sitzt still auf dem Klo. Das Haus meint: niemand da. Licht aus.', 'Längere Wartezeit bei „Keine Bewegung“.'],
  dusche_dunkel:['🚿', 'Blindes Duschen', 'Hinter der Duschwand sieht der Melder nichts. {n} sucht das Shampoo jetzt nach Gefühl.', 'Duschen dauert rund 12 Minuten.'],
  nachtlicht:   ['🌃', 'Guten Morgen um halb Nacht', '{n} dreht sich im Schlaf um – und das Schlafzimmer wird taghell.', 'Ein Zeitfenster als Bedingung hilft.'],
  umziehen:     ['👋', 'Die Nachbarn winken', 'Das Rollo fährt hoch, während {n} in Unterwäsche vor dem Schrank steht.', 'Wann zieht {n} sich morgens um?'],
  duschrollo:   ['🫣', 'Duschen mit Publikum', 'Rollo hoch, Seife im Gesicht, Bus voller Leute vor dem Fenster.', 'Das Bad braucht eigene Zeiten.'],
  frueh:        ['🌅', 'Sonnenaufgang mit Gewalt', 'Das Rollo fährt hoch und die Sonne trifft {n} mitten ins Gesicht. Der Wecker hätte noch Zeit gehabt.', 'Der smarte Wecker ist der bessere Auslöser.'],
  kaltkaffee:   ['🧊', 'Eiskaffee wider Willen', 'Der Kaffee war pünktlich. Nur {n} nicht. Er ist kalt.', 'Kaffee später brühen lassen.'],
  mitternacht:  ['🦉', 'Espresso um Mitternacht', 'Die Maschine brummt, das ganze Haus duftet. Es ist mitten in der Nacht.', 'Zeitfenster als Bedingung.'],
  ueberlauf:    ['🌊', 'Kaffeesee', 'Die Tasse war noch voll. Die Maschine hat trotzdem noch einen gebrüht.', 'Nicht zu oft auslösen.'],
  festlicht:    ['☀️', 'Festbeleuchtung', 'Strahlender Sonnenschein – und die Lampe leuchtet tapfer dagegen an.', 'Bedingung „Draußen ist es dunkel“.'],
  flutlicht:    ['🔦', 'Stadionflutlicht', '{n} wollte nur kurz aufs Klo. Mit 100 % Licht ist jetzt an Einschlafen nicht zu denken.', 'Nachts 10 % reichen völlig.'],
  lesedunkel:   ['📖', 'Spannend bis zur letzten …', 'Mitten im Satz geht das Licht aus. {n} fuchtelt mit dem Buch.', 'Wer liest, bewegt sich kaum.'],
  kochdunkel:   ['🧂', 'Zucker statt Salz', 'In der Küche geht das Licht aus. Was auch immer jetzt im Topf ist: Es ist süß.', 'Ist die Regel vielleicht nur zeitgesteuert?'],
  hoehle:       ['🦇', 'Höhlenmensch', 'Heller Tag, das Rollo fährt runter. {n} blinzelt in die Finsternis.', 'Uhrzeit prüfen – oder den Helligkeitssensor nehmen.'],
  disco:        ['🪩', 'Disco, Disco', 'Zwei Regeln streiten sich um dieselbe Lampe. {n} tanzt notgedrungen mit.', 'Im Protokoll steht, welche Regeln sich streiten.'],
  zeh:          ['🦶', 'Der kleine Zeh', 'Dunkler Raum, harte Bettkante. {n} hat den kleinen Zeh gefunden.', 'Ein Nachtlicht mit 10 % rettet Zehen.'],
  schleuder:    ['🌪️', 'Schleudergang bei Nacht', 'Im Keller hebt die Waschmaschine ab. {n} steht senkrecht im Bett.', 'Waschen dauert 90 Minuten, geschleudert wird am Ende.'],
  muff:         ['🦨', 'Muffelwäsche', 'Die Wäsche lag stundenlang nass in der Trommel. {n} schnuppert und wäscht alles noch mal.', 'Lass dir melden, wenn die Maschine fertig ist.'],
  socke:        ['🧦', 'Socke gefressen', 'Der Saugroboter hat eine Socke gefunden. Es war die Lieblingssocke.', 'Bei vollem Wäschekorb liegt gern etwas herum.'],
  robonacht:    ['🤖', 'Nachtschicht', 'Rumms, brumm, rumms. Der Saugroboter putzt gründlich, während {n} schlafen will.', 'Bedingung „Niemand schläft“.'],
  geisterlicht: ['👻', 'Es spukt', 'In einem leeren Raum geht das Licht an. Kein Geist, nur der Saugroboter vor dem Melder.', 'Lass den Roboter fahren, wenn es draußen hell ist.'],
  durchsage:    ['📢', 'Achtung, Achtung', '„DIE WÄSCHE IST FERTIG!“ {n} auch, und zwar mit den Nerven. Es war mitten im Schlaf.', 'Erst prüfen, ob jemand schläft.'],
  leerhaus:     ['🏠', 'Publikum gesucht', 'Der Lautsprecher macht eine schöne Durchsage. Es ist nur niemand zu Hause.', 'Bedingung „Jemand ist zu Hause“ oder später noch mal melden.'],
  zufrueh:      ['⏳', 'Falscher Alarm', '{n} rennt los, aber die Maschine läuft noch. Sie hat nur kurz Pause gemacht.', 'Beim Einweichen braucht sie nur 4 Watt, fertig ist sie bei 1 Watt.'],
  halbleer:     ['🥄', 'Ein Löffel, ein Programm', 'Die Spülmaschine startet mit großem Ernst. Drin sind kaum drei Teller.', 'Bedingung „Maschine ist beladen“.'],
  falschetonne: ['🗑️', 'Falsche Tonne', 'Der Müllwagen kommt, sieht die Tonne, schüttelt den Kopf und fährt weiter.', 'Mit dem Müllkalender steht die richtige draußen.'],
  ueberquillt:  ['🪰', 'Der Deckel geht nicht zu', 'Eine Tonne quillt über. Die Fliegen haben schon Freunde eingeladen.', 'Der Müllkalender vergisst nichts.'],
  fensterheiz:  ['💸', 'Heizen für die Straße', 'Das Fenster steht offen und die Heizung gibt alles. Vor dem Haus taut der Gehweg.', 'Fenster auf, Heizung runter. Fenster zu, Heizung wieder hoch.'],
  sauna:        ['🧖', 'Sauna im Schlafzimmer', '{n} liegt ohne Decke da und träumt von der Wüste. Die Heizung läuft auf vollen Touren.', 'Zum Schlafen reichen 17 Grad.'],
  eisbad:       ['🥶', 'Eisbad', 'Das Bad ist eiskalt. {n} duscht in Rekordzeit und singt dabei sehr hoch.', 'Die Heizung braucht Vorlauf, starte sie vor dem Wecker.'],
  schlager:     ['🎤', 'Schlager um drei', '„Atemberaubend!“, findet die Musikanlage. {n} findet das um diese Zeit nicht.', 'Bedingung „Niemand schläft“.'],
  finale:       ['🍿', 'Licht an im Finale', 'Der Täter wird gerade enttarnt, da geht das große Licht an. {n} sieht nur noch sich selbst im Bildschirm.', 'Bedingung NICHT „Fernseher läuft“.'],
  cliffhanger:  ['📺', 'Cliffhanger', 'Mitten im Satz ist der Fernseher aus. {n} wird nie erfahren, wer es war.', 'Schalte den Fernseher nicht nach der Uhr aus.'],
  kakofonie:    ['🎺', 'Krimi mit Blasmusik', 'Fernseher und Musik laufen gleichzeitig. Der Kommissar muss gegen eine Trompete anreden.', 'Wenn der Fernseher angeht, Musik aus.'],
  tvleer:       ['🪴', 'Fernsehen für die Pflanze', 'Seit einer Stunde läuft eine Serie, und niemand schaut zu. Nur die Pflanze kennt jetzt alle Folgen.', 'Schalte ihn nur an, wenn auch jemand da und wach ist.'],
  rueckkopplung:['🔁', 'Rückkopplung', 'Der Schaltplan schaltet sich selbst an und aus und an und aus. Die Sicherung hat Mitleid und fliegt raus.', 'Eine Lampe darf sich nicht über „Lampe ist an“ selbst ausschalten. Eine Verzögerung dazwischen hilft.'],
  ewig:         ['🕯️', 'Ewiges Licht', 'Seit einem ganzen Tag brennt die Lampe. Der Merker hat sich alles gemerkt, nur nicht das Ausschalten.', 'Ein Merker braucht auch ein Signal an R.'],
  zweichefs:    ['🥊', 'Zwei Chefs, eine Lampe', 'Der Schaltplan sagt an, die Regelkarte sagt aus. {n} schaut dem Streit zu.', 'Je Lampe nur Karten oder nur Schaltplan.'],
  badbesetzt:   ['🚪', 'Bad besetzt', '{n} steht mit Handtuch vor der Badtür und klopft. Von drinnen kommt nur Gesang.', 'Stell unter Figur die Wecker versetzt ein.'],
  heizstreit:   ['🔥', 'Der Heizungsstreit', 'Der Automatik ist es warm genug. {n} trägt zwei Pullover und dreht heimlich auf.', 'Heize etwas höher, solange beide wach und zu Hause sind.'],
  partnerlicht: ['🔆', 'Guten Morgen, Schatz', 'Einer schleicht durchs Schlafzimmer, der Melder gibt volles Licht. {n} hat bis eben geschlafen.', 'Licht im Schlafzimmer nur, wenn niemand schläft.'],
  serie:        ['💔', 'Die Lieblingsserie', 'Folge 8, sie wollten sich gerade küssen. Bildschirm schwarz. {n} schaut dich sehr lange an.', 'Vor dem Ausschalten prüfen, ob noch jemand im Wohnzimmer ist.'],
  allesaus:     ['🌑', 'Und tschüss', 'Einer geht aus dem Haus, die Automatik macht alles aus. {n} ist noch da.', 'Bedingung NICHT „Jemand ist zu Hause“.'],
  feierabend:   ['🕯️', 'Feierabend für alle', 'Einer schläft schon, also macht das Haus dunkel. {n} war aber noch beschäftigt.', '„Alle schlafen“ ist sicherer als eine feste Uhrzeit, und Präsenzmelder sehen auch, wer still sitzt.'],
  eisdusche:    ['🥶', 'Eisdusche', 'Das Bad lüftet sich. {n} steht noch unter der Dusche und singt plötzlich eine Oktave höher.', 'Fenster erst öffnen, wenn keine Bewegung mehr im Bad ist.'],
  nordpol:      ['🛌', 'Bettzipfel am Nordpol', 'Frische Winterluft direkt am Kopfkissen. {n} träumt kurz von Pinguinen und ist dann wach.', 'Bedingung „Niemand schläft“.'],
  offenetuer:   ['🪟', 'Tag des offenen Fensters', 'Alle sind weg, unten steht das Fenster weit auf. Eine Taube hat sich schon umgesehen.', 'Wenn die letzte Person geht, alle Fenster zu.'],
  tropfstein:   ['🦇', 'Tropfsteinhöhle', 'Im Keller ist es seit Stunden klatschnass. An der Decke hängt die erste Fledermaus zur Probe.', 'Lüfter an, solange die Luft im Keller verbraucht ist.'],
  dauerluefter: ['🌪️', 'Dauerlüfter', 'Der Lüfter läuft seit Stunden, dabei ist die Luft längst wunderbar. Er weiß nur nicht, wann Schluss ist.', 'Lass ihn über den Luftsensor auch wieder ausgehen.'],
  tierlicht:    ['🐾', 'Vier Pfoten, volles Licht', 'Der Melder sieht Bewegung und macht hell. Es war keine Person, sondern jemand mit Schwanz.', 'Tierimmune Melder oder Präsenzmelder sehen keine Tiere.'],
  hamsterrad:   ['🎡', 'Marathon um Mitternacht', 'Kilometer 12, die Scheinwerfer gehen an. Der Hamster hält das für Applaus.', 'Melder im Hamsterzimmer nachts ausklammern oder tierimmun machen.'],
  papagei:      ['🦜', '„Licht an! Licht aus!“', 'Der Papagei hat gelernt, wie man mit dem Lautsprecher spricht. Er findet sich sehr witzig.', 'Ihm ist langweilig. Leise Musik oder der Fernseher im Wohnzimmer lenkt ihn ab.'],
  katzenrobo:   ['🏇', 'Freie Fahrt', 'Die Katze sitzt auf dem Saugroboter und fährt durchs Haus wie eine Königin. Gesaugt wird nur noch die Hälfte.', 'Schick den Roboter los, wenn die Katze draußen ist.'],
  hundklingel:  ['🔔', 'Es hat geklingelt', 'Der Hund drückt mit der Nase auf die Türklingel. Das Haus begrüßt ihn wie ein Familienmitglied.', 'Nimm bei „Person kommt heim“ eine bestimmte Person statt „egal wer“.'],
  maus:         ['🐁', 'Ein Geschenk für dich', 'Die Katze kommt nachts durch die Klappe und legt {n} etwas aufs Kissen. Es bewegt sich noch.', 'Verriegle die Klappe abends, wenn die Katze drinnen ist.'],
  ausgesperrt:  ['🙀', 'Ausgesperrt', 'Die Klappe ist zu, die Katze sitzt davor. Den Blick wird {n} nicht so schnell vergessen.', 'Vor dem Verriegeln prüfen: NICHT „Tier ist draußen“.'],
  kugelrund:    ['🎈', 'Kugelrund', 'Der Napf war noch voll, der Automat hat trotzdem nachgelegt. Rollen geht jetzt schneller als laufen.', 'Bedingung „Napf ist leer“.'],
  tatze:        ['🐾', 'Tatze im Gesicht', 'Es ist noch dunkel, der Napf ist leer. Die Katze weckt {n} mit viel Gefühl und wenig Geduld.', 'Ein Futterautomat ist nachts wach, damit du es nicht sein musst.'],
  eisfisch:     ['🧊', 'Fischstäbchen', 'Im Wohnzimmer ist es so kalt, dass die Fische zusammenrücken und nach einer Decke schauen.', 'Heize das Wohnzimmer auch nachts auf mindestens 18 °C.'],
  pfuetze:      ['💧', 'Kleiner See im Flur', 'Der Hund hat lange gewartet. Sehr lange. Jetzt schaut er unbeteiligt aus dem Fenster.', 'Lass Zeit für die drei Hunderunden, vor allem am Wochenende. Unter Figur schickst du jemanden selbst los.'],
  zuspaet:      ['💦', 'Zu spät', 'Es war dringend. Jetzt nicht mehr.', '{n} rechtzeitig aufs Klo lassen.']
};

const ZIELE = [
  ['regel1', 'Baue deine erste Regel', 25],
  ['spar1', 'Spare den ersten Handgriff', 25],
  ['aus1', 'Ein Licht geht von allein aus', 30],
  ['kauf3', 'Kaufe drei Dinge im Shop', 30],
  ['spar10', 'Spare 10 Handgriffe an einem Tag', 50],
  ['morgen', 'Ein Morgen ohne Lichtschalter (5–10 Uhr)', 60],
  ['rollo1', 'Ein Rollo ist schon in der richtigen Stellung', 50],
  ['kaffee1', 'Der Kaffee wartet schon', 60],
  ['pannen5', 'Sammle 5 verschiedene Pannen', 60],
  ['frei6', '6 Stunden Freizeit an einem Werktag', 80],
  ['hand3', 'Ein Tag mit höchstens 3 Handgriffen', 120],
  ['hand0', 'Ein ganzer Tag ohne einen Handgriff', 250],
  ['keller', 'Schalte den Waschkeller frei', 50],
  ['melde1', 'Lass dir melden, dass die Wäsche fertig ist', 60],
  ['robo1', 'Der Roboter saugt, bevor es {n} tun muss', 60],
  ['frisch3', 'Drei Ladungen Wäsche ohne Muffeln', 100],
  ['muell4', 'Vier Abholungen in Folge nicht verpasst', 120],
  ['nacht1', 'Nachts sicher durch den beleuchteten Flur', 60],
  ['warm1', 'Ein Raum ist schon warm, bevor {n} kommt', 80],
  ['luft3', 'Dreimal gelüftet, ohne die Straße zu heizen', 100],
  ['film', 'Ein perfekter Filmabend', 120],
  ['szene1', 'Baue deine erste Szene', 60],
  ['plan1', 'Schalte deinen ersten Schaltplan ein', 60],
  ['plan5', 'Ein laufender Schaltplan mit 5 Logikbausteinen', 100],
  ['merker1', 'Ein Merker wird gesetzt und wieder zurückgesetzt', 80],
  ['hand0h', 'Ein Tag ohne Handgriff, trotz Haushalt', 300],
  ['dach', 'Baue das Dachgeschoss aus', 60],
  ['willk', 'Licht an, wenn jemand im Dunkeln heimkommt', 100],
  ['hand0z', 'Ein Tag ohne Handgriff, obwohl ihr zu zweit seid', 400],
  ['tier1', 'Das erste Haustier zieht ein', 40],
  ['futter3', 'Drei Tage lang füllt nur der Automat die Näpfe', 120],
  ['zoo', 'Alle fünf Tierarten leben bei dir', 150],
  ['lueft3', 'Drei Tage lang lüftet nur die Automatik', 150]
];

const ZIELHILFE = {
  regel1: 'Unter Regeln eine Karte mit WENN und DANN anlegen und speichern.',
  spar1: 'Eine Regel muss etwas erledigen, bevor {n} es selbst tun muss, zum Beispiel Licht an beim Reinkommen.',
  aus1: 'Eine Regel muss ein Licht ausschalten, nachdem {n} den Raum verlassen hat.',
  kauf3: 'Egal was, auch Regelplätze und Bausteine zählen.',
  spar10: 'Gezählt wird von 4 Uhr bis 4 Uhr. Den Stand siehst du auf der Hausseite unter „gespart“.',
  morgen: 'Zwischen 5 und 10 Uhr darf {n} keinen Lichtschalter drücken. Andere Handgriffe sind erlaubt.',
  rollo1: 'Ein Rollomotor muss das Rollo schon richtig gestellt haben, bevor {n} ins Zimmer kommt.',
  kaffee1: 'Die Maschine muss per Regel gebrüht haben, und der Kaffee darf höchstens 90 Minuten alt sein.',
  pannen5: 'Es zählen verschiedene Pannen. Welche du hast, steht im Pannen-Album.',
  frei6: 'Montag bis Freitag. Freizeit sind Lesen, Serie, Gitarre, Sport und Pflanzen.',
  hand3: 'Gezählt wird von 4 Uhr bis 4 Uhr. Im Protokoll unter „Von Hand“ siehst du, was noch fehlt.',
  hand0: 'Ein Tag von 4 Uhr bis 4 Uhr, an dem unter „Von Hand“ nichts dazukommt.',
  keller: 'Den Waschkeller gibt es im Shop.',
  melde1: 'Durchsage oder blinkende Lampe muss melden, dass Waschmaschine oder Trockner fertig ist. {n} muss wach und zu Hause sein.',
  robo1: 'Eine Regel startet den Saugroboter, und er saugt eine ganze Runde, wenn sich genug Staub gesammelt hat.',
  frisch3: 'Dreimal waschen, trocknen und falten, ohne dass nasse Wäsche länger als 4 Stunden liegen bleibt.',
  muell4: 'Viermal nacheinander muss am Abholtag um 6:30 Uhr die richtige Tonne draußen stehen.',
  nacht1: 'Zählt nur, wenn {n} nachts wegen der Blase aufwacht und der Flur dann per Regel beleuchtet ist. Ein Kaffee am Abend hilft nach.',
  warm1: 'Draußen unter 15 °C, und eine Regel hat die Heizung so gestellt, dass der Raum passt, wenn {n} kommt.',
  luft3: 'In einem Raum mit Thermostat lüften, während die Heizung heruntergestellt ist. Dreimal nacheinander.',
  film: '30 Minuten Serie am Stück: draußen dunkel, Rollo im Wohnzimmer unten, Lampe dort auf 10 oder 40 %.',
  szene1: 'Unter Regeln eine Szene anlegen. Szenen gibt es im Shop.',
  plan1: 'Einen Schaltplan mit mindestens einer Linie und einem Ausgang einschalten.',
  plan5: 'Fünf verbundene Logikbausteine in einem Plan, der eingeschaltet wird.',
  merker1: 'Ein Merker muss über S angehen und später über R wieder ausgehen.',
  hand0h: 'Ein Tag ohne Handgriff, an dem {n} trotzdem etwas im Haushalt erledigt, zum Beispiel Wäsche oder Geschirr. Der Keller muss da sein.',
  dach: 'Das Dachgeschoss gibt es im Shop unter Ausbau.',
  willk: 'Die Lampe im Wohnzimmer muss per Automatik angehen, wenn jemand zur Haustür reinkommt und es draußen dunkel ist.',
  hand0z: 'Ein Tag von 4 Uhr bis 4 Uhr ohne Handgriff, wenn der Partner schon eingezogen ist.',
  tier1: 'Haustiere gibt es im Shop.',
  futter3: 'Mindestens ein Tier, jeden Tag füllt der Automat per Regel nach, und niemand füttert von Hand. Gezählt wird von 4 Uhr bis 4 Uhr.',
  zoo: 'Katze, Hund, Papagei, Hamster und Fische.',
  lueft3: 'Jeden Tag lüftet ein Fenstermotor per Regel, und niemand macht selbst ein Fenster auf. Von Hand gelüftet werden sonst Schlafzimmer und Bad.'
};

const HAARE = [['kurz', 'Kurz'], ['locken', 'Locken'], ['lang', 'Lang'], ['dutt', 'Dutt'], ['glatze', 'Glatze']];
const HAARFARBEN = ['#3b2a22', '#6b4429', '#a8683a', '#d9ae6a', '#b7482f', '#8f8a86', '#4d6b78'];
const HAUT = ['#f6d3b8', '#e8b68f', '#c98d62', '#9a623f', '#6b4230'];
const SHIRTS = ['#b8573a', '#7f9a78', '#d9a441', '#54788a', '#8a5a7a', '#e9dcc4'];
const HOSEN = ['#3f4a5a', '#6b5444', '#4c5a48', '#2f3136'];
