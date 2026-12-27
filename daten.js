'use strict';
/* SmartHome 4.0 – Daten: Räume, Geräte, Bausteine, Pannen, Ziele */
const VERSION = '1.1';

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
  wecker: 420,        // Minuten ab Mitternacht (420 = 07:00)
  bett: 1350,         // 1350 = 22:30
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
  ['socke', 'Roboter frisst Socke (%)', 0, 100, 1]
];
/* ===== ENDE HIER ANPASSEN ===== */

const RAUM = {
  schlaf: { name: 'Schlafzimmer', im: 'im Schlafzimmer', f: 0, x0: 16, x1: 250, win: [76, 130], sw: 238, lampe: 150 },
  bad:    { name: 'Bad',          im: 'im Bad',          f: 0, x0: 258, x1: 424, win: [326, 360], sw: 268, lampe: 306 },
  wohn:   { name: 'Wohnzimmer',   im: 'im Wohnzimmer',   f: 1, x0: 16, x1: 250, win: [92, 150], sw: 238, lampe: 122 },
  kueche: { name: 'Küche',        im: 'in der Küche',    f: 1, x0: 258, x1: 424, win: [306, 352], sw: 268, lampe: 296 },
  keller: { name: 'Keller',       im: 'im Keller',       f: 2, x0: 16, x1: 424, sw: 176, lampe: 290 }
};
const RAEUME = Object.keys(RAUM);
const BODEN = [226, 406, 514];
const TUER = 171; // Haustür im Wohnzimmer
const TREPPE = { u: 184, o: 228 };

/* still = Bewegungsmelder sieht kaum etwas; frei = zählt als Freizeit; licht = nötige Helligkeit */
const AKT = {
  schlafen:     { raum: 'schlaf', x: 96,  dur: 9999, licht: 0, still: 1, pose: 'liegt', text: 'schläft' },
  umziehen:     { raum: 'schlaf', x: 36,  dur: 6,  licht: .28, text: 'zieht sich um' },
  arbeiten:     { raum: 'schlaf', x: 166, dur: 50, licht: .45, still: 1, pose: 'sitzt', text: 'arbeitet im Homeoffice' },
  klo:          { raum: 'bad', x: 341, dur: 6,  licht: .28, still: 1, pose: 'sitzt', text: 'sitzt auf dem Klo' },
  dusche:       { raum: 'bad', x: 396, dur: 12, licht: .28, still: 2, pose: 'dusche', text: 'duscht' },
  zaehne:       { raum: 'bad', x: 296, dur: 4,  licht: .28, text: 'putzt Zähne' },
  rasieren:     { raum: 'bad', x: 296, dur: 10, licht: .45, text: 'rasiert sich' },
  haare:        { raum: 'bad', x: 296, dur: 20, licht: .45, text: 'schneidet sich die Haare' },
  kochen:       { raum: 'kueche', x: 342, dur: 25, licht: .45, text: 'kocht' },
  fruehstueck:  { raum: 'kueche', x: 326, dur: 8,  licht: .4, text: 'macht Frühstück' },
  essen:        { raum: 'kueche', x: 282, dur: 15, licht: .28, still: 1, pose: 'sitzt', text: 'isst' },
  kaffeekochen: { raum: 'kueche', x: 372, dur: 10, licht: .28, text: 'kocht Kaffee von Hand' },
  kaffeetrinken:{ raum: 'kueche', x: 282, dur: 10, licht: .28, still: 1, pose: 'sitzt', text: 'trinkt Kaffee' },
  aufraeumen:   { raum: 'wohn', x: 160, dur: 40, licht: .4, text: 'räumt auf' },
  lesen:        { raum: 'wohn', x: 134, dur: 40, licht: .45, still: 1, pose: 'sitzt', frei: 1, text: 'liest ein Buch' },
  tv:           { raum: 'wohn', x: 108, dur: 45, licht: 0, still: 1, pose: 'sitzt', frei: 1, text: 'schaut eine Serie' },
  sport:        { raum: 'wohn', x: 170, dur: 25, licht: .28, frei: 1, text: 'macht Sport' },
  gitarre:      { raum: 'wohn', x: 108, dur: 30, licht: .28, pose: 'sitzt', frei: 1, text: 'spielt Gitarre' },
  waschladen:   { raum: 'keller', x: 318, dur: 8,  licht: .28, text: 'füllt die Waschmaschine' },
  umladen:      { raum: 'keller', x: 344, dur: 7,  licht: .28, text: 'räumt Wäsche in den Trockner' },
  falten:       { raum: 'keller', x: 246, dur: 20, licht: .4,  text: 'legt Wäsche zusammen' },
  schauen:      { raum: 'keller', x: 318, dur: 2,  licht: .28, text: 'sieht nach der Wäsche' },
  spuelen:      { raum: 'kueche', x: 322, dur: 20, licht: .28, text: 'spült von Hand ab' },
  einraeumen:   { raum: 'kueche', x: 326, dur: 5,  licht: .28, text: 'räumt die Spülmaschine ein' },
  ausraeumen:   { raum: 'kueche', x: 326, dur: 6,  licht: .28, text: 'räumt die Spülmaschine aus' },
  saugen:       { raum: 'wohn', x: 130, dur: 35, licht: .28, text: 'saugt Staub' },
  befreien:     { raum: 'wohn', x: 120, dur: 5,  licht: .28, text: 'zieht eine Socke aus dem Roboter' },
  pflanzen:     { raum: 'wohn', x: 72,  dur: 10, licht: .28, frei: 1, text: 'gießt die Pflanze' }
};
const BEFEHLE = [
  ['klo', '🚽', 'Aufs Klo'], ['dusche', '🚿', 'Duschen'], ['kochen', '🍲', 'Kochen'], ['kaffee', '☕', 'Kaffee'],
  ['schlafen', '🛏️', 'Schlafen'], ['lesen', '📖', 'Lesen'], ['tv', '📺', 'Serie'], ['sport', '🏋️', 'Sport'],
  ['gitarre', '🎸', 'Gitarre'], ['rasieren', '🪒', 'Rasieren'], ['haare', '✂️', 'Haare schneiden'], ['zaehne', '🪥', 'Zähne putzen'],
  ['waesche', '🧺', 'Wäsche'], ['abwasch', '🍽️', 'Abwasch'], ['saugen', '🧹', 'Staubsaugen']
];

/* Shop: neue Geräte einfach als Zeile ergänzen */
const SHOP = [
  { g: 'Licht', id: 'lampe_bad', name: 'Smarte Lampe Bad', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_schlaf', name: 'Smarte Lampe Schlafzimmer', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_kueche', name: 'Smarte Lampe Küche', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Licht', id: 'lampe_wohn', name: 'Smarte Lampe Wohnzimmer', icon: '💡', preis: 30, text: 'Lässt sich über Regeln schalten und dimmen.' },
  { g: 'Sensoren', id: 'melder_bad', name: 'Bewegungsmelder Bad', icon: '👁️', preis: 35, text: 'Sieht Bewegung – aber niemanden, der still sitzt.' },
  { g: 'Sensoren', id: 'melder_schlaf', name: 'Bewegungsmelder Schlafzimmer', icon: '👁️', preis: 35, text: 'Achtung: Umdrehen im Schlaf ist auch Bewegung.' },
  { g: 'Sensoren', id: 'melder_kueche', name: 'Bewegungsmelder Küche', icon: '👁️', preis: 35, text: 'Sieht Bewegung – aber niemanden, der still sitzt.' },
  { g: 'Sensoren', id: 'melder_wohn', name: 'Bewegungsmelder Wohnzimmer', icon: '👁️', preis: 35, text: 'Wer lange still liest, wird leicht übersehen.' },
  { g: 'Sensoren', id: 'uhr', name: 'Zeitplan-Modul', icon: '🕖', preis: 30, text: 'Uhrzeiten als Auslöser und Zeitfenster als Bedingung.' },
  { g: 'Sensoren', id: 'helligkeit', name: 'Helligkeitssensor außen', icon: '🌗', preis: 45, text: 'Weiß, ob es draußen hell oder dunkel ist – auch wenn die Tage kürzer werden.' },
  { g: 'Sensoren', id: 'wecker', name: 'Smarter Wecker', icon: '⏰', preis: 55, text: 'Löst Regeln aus und weiß, ob jemand schläft.' },
  { g: 'Rollos', id: 'rollo_schlaf', name: 'Rollomotor Schlafzimmer', icon: '🪟', preis: 80, text: 'Fährt das Rollo per Regel.' },
  { g: 'Rollos', id: 'rollo_wohn', name: 'Rollomotor Wohnzimmer', icon: '🪟', preis: 80, text: 'Fährt das Rollo per Regel.' },
  { g: 'Rollos', id: 'rollo_kueche', name: 'Rollomotor Küche', icon: '🪟', preis: 80, text: 'Fährt das Rollo per Regel.' },
  { g: 'Rollos', id: 'rollo_bad', name: 'Rollomotor Bad', icon: '🪟', preis: 80, text: 'Sichtschutz beim Duschen – hoffentlich.' },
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
  { g: 'Zentrale', id: 'bed', name: 'Weitere Bedingung je Regel', icon: '🧩', preis: 45, max: 3, mal: 1.6, text: 'Mehr Karten im Und-Teil einer Regel.' },
  { g: 'Zentrale', id: 'platz', name: 'Weiterer Regelplatz', icon: '📋', preis: 20, max: 34, mal: 1.14, text: 'Platz für eine Regel mehr.' }
];

const DIMM = [[100, '100 %'], [40, '40 %'], [10, '10 % (Nachtlicht)'], [0, 'aus']];
const GER = { wm: 'Waschmaschine', tr: 'Trockner', sm: 'Spülmaschine', robo: 'Saugroboter' };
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
  muell:  { name: 'Morgen ist Müllabfuhr (18 Uhr)', hat: 'muell' }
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
  voll:     { name: 'Maschine ist beladen', ger: ['wm', 'tr', 'sm'] },
  muell:    { name: 'Morgen ist Müllabfuhr', hat: 'muell' }
};
const DANN = {
  lampe:  { name: 'Lampe schalten', raum: 'lampe', dimm: 1 },
  rollo:  { name: 'Rollo fahren', raum: 'rollo', rz: 1 },
  kaffee: { name: 'Kaffee brühen', hat: 'kaffee' },
  start:  { name: 'Gerät starten', ger: ['wm', 'tr', 'sm', 'robo'] },
  sagen:  { name: 'Durchsage machen', hat: 'laut' },
  blink:  { name: 'Lampe blinken lassen', raum: 'lampe' },
  warten: { name: 'Warten, dann weiter', wart: 1 }
};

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
  ['hand0h', 'Ein Tag ohne Handgriff, trotz Haushalt', 300]
];

const HAARE = [['kurz', 'Kurz'], ['locken', 'Locken'], ['lang', 'Lang'], ['dutt', 'Dutt'], ['glatze', 'Glatze']];
const HAARFARBEN = ['#3b2a22', '#6b4429', '#a8683a', '#d9ae6a', '#b7482f', '#8f8a86', '#4d6b78'];
const HAUT = ['#f6d3b8', '#e8b68f', '#c98d62', '#9a623f', '#6b4230'];
const SHIRTS = ['#b8573a', '#7f9a78', '#d9a441', '#54788a', '#8a5a7a', '#e9dcc4'];
const HOSEN = ['#3f4a5a', '#6b5444', '#4c5a48', '#2f3136'];
