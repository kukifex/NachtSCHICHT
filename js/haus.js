/* The house as data: rooms, devices, sockets, slots, pipes. No three.js in here, the rules and the picture both read it.
   Units: metres of a doll's house. x to the right, y up (0 = ground floor), z to the viewer. */
export const RW = 6.2, RH = 3.7, SW = 2.4, ZH = -2.6, ZV = 1.0;
export const MEER = -0.55, GRUND = -7.2, LINKS = -13.6, RECHTS = 13.6, DACH = 11.1;
export const SPALTE = [-10.5, -4.3, 4.3, 10.5];
export const KY = -4.85;                          // floor of the two capsules under water

// e = floor (-1 capsule), s = column; symbol = sign beside the door and on the switchboard
export const RAEUME = [
    { id: 0, e: 0, s: 0, name: 'Empfang', symbol: 'anker' },
    { id: 1, e: 0, s: 1, name: 'Werkstatt', symbol: 'mutter' },
    { id: 2, e: 0, s: 2, name: 'Serverraum links', symbol: 'wuerfel' },
    { id: 3, e: 0, s: 3, name: 'Serverraum rechts', symbol: 'flocke' },
    { id: 4, e: 1, s: 0, name: 'Buchhaltung', symbol: 'muenze' },
    { id: 5, e: 1, s: 1, name: 'Druckerraum', symbol: 'blatt' },
    { id: 6, e: 1, s: 2, name: 'Großraum', symbol: 'blase' },
    { id: 7, e: 1, s: 3, name: 'Kaffeeküche', symbol: 'tasse' },
    { id: 8, e: 2, s: 0, name: 'Direktor', symbol: 'krone' },
    { id: 9, e: 2, s: 1, name: 'Archiv', symbol: 'ordner' },
    { id: 10, e: 2, s: 2, name: 'Funkzimmer', symbol: 'welle' },
    { id: 11, e: 2, s: 3, name: 'Wintergarten', symbol: 'palme' },
    { id: 12, e: -1, s: 0, name: 'Stromkapsel', symbol: 'blitz' },
    { id: 13, e: -1, s: 3, name: 'Lagerkapsel', symbol: 'kiste' }
];
export const SCHACHT = 99;
export function rx(r) { return SPALTE[RAEUME[r].s]; }
export function ry(r) { const e = RAEUME[r].e; return e < 0 ? KY : e * RH; }
export function raumBei(x, y) {
    if (x < LINKS || x > RECHTS) { return -1; }
    const s = x < -7.4 ? 0 : x < -1.2 ? 1 : x <= 1.2 ? -1 : x < 7.4 ? 2 : 3;
    if (y >= -0.12 && y < DACH) { const e = Math.min(2, Math.floor((y + 0.12) / RH)); return s < 0 ? SCHACHT : e * 4 + s; }
    if (y > KY - 0.2 && y < KY + RH) { if (s === 0) { return 12; } if (s === 3) { return 13; } }
    return -1;
}

/* Devices. dx from the middle of the room, dy from its floor (point where the hand grips the switch).
   last = load on the fuse, p / n = position of the socket for power / network (from the middle of the room) */
export const GERAETE = [
    { id: 'telE', typ: 'telefon', r: 0, dx: 1.15, dy: 1.35, last: 0 },
    { id: 'aqua', typ: 'aquarium', r: 0, dx: -1.75, dy: 1.52, last: 1, p: [-0.55, 0.62] },
    { id: 'radio', typ: 'radio', r: 1, dx: -0.35, dy: 1.42, last: 1, p: [0.45, 0.62], schalter: 1 },
    { id: 'kuehler', typ: 'kuehler', r: 3, dx: 1.9, dy: 2.0, last: 2, p: [0.95, 0.5], schalter: 1 },
    { id: 'pcK', typ: 'pc', r: 4, dx: 0.35, dy: 1.75, last: 1, p: [1.15, 0.62], n: [1.95, 0.62], schalter: 1 },
    { id: 'drucker', typ: 'drucker', r: 5, dx: 0.35, dy: 1.45, last: 2, p: [1.75, 0.62], schalter: 1 },
    { id: 'pcR', typ: 'pc', r: 6, dx: -0.45, dy: 1.75, last: 1, p: [-0.95, 0.62], n: [-1.75, 0.62], schalter: 1 },
    { id: 'telR', typ: 'telefon', r: 6, dx: 2.2, dy: 1.35, last: 0 },
    { id: 'kaffee', typ: 'kaffee', r: 7, dx: -1.35, dy: 1.9, last: 2, p: [-2.45, 1.5], schalter: 1 },
    { id: 'telC', typ: 'telefon', r: 8, dx: 1.0, dy: 1.2, last: 0 },
    { id: 'wal', typ: 'spieluhr', r: 8, dx: 2.2, dy: 1.55, last: 1, p: [1.7, 0.55], schalter: 1 },
    { id: 'fax', typ: 'fax', r: 9, dx: 1.7, dy: 1.25, last: 1, p: [0.75, 0.62], schalter: 1 },
    { id: 'funk', typ: 'funk', r: 10, dx: 2.0, dy: 1.6, last: 1, p: [1.0, 0.62], schalter: 1 },
    { id: 'uvlampe', typ: 'uvlampe', r: 11, dx: 1.5, dy: 2.2, last: 1, p: [2.3, 0.62], schalter: 1 },
    { id: 'pumpe', typ: 'pumpe', r: 13, dx: -1.95, dy: 1.3, last: 1, p: [-1.0, 0.5], schalter: 1 }
];
export const GI = {}; GERAETE.forEach((g, i) => { GI[g.id] = i; });

// Slots for server modules: four cabinets with three drawers each
export const PLAETZE = [];
[[2, -1.9], [2, 0], [2, 1.9], [3, -1.7]].forEach(([r, dx], k) => { for (let j = 0; j < 3; j++) { PLAETZE.push({ r, dx, dy: 0.62 + j * 0.78, schrank: k }); } });

// Fuses: one lever per floor, in the capsule; e -1 supplies the capsules themselves and never trips
export const SICHERUNGEN = [{ e: 0, dx: -1.95 }, { e: 1, dx: -1.25 }, { e: 2, dx: -0.55 }];
export const SICHERUNG_Y = 1.75;
export const KURBEL = { r: 12, dx: 1.15, dy: 1.15 };
export const SCHALTER = { r: 12, dx: 2.45, dy: 1.75 };          // DO NOT SWITCH OFF
export const SPENDER = { typ: 'klebeband', r: 13, dx: 0.35, dy: 1.55 };           // endless tape
export const VORRAT = { r: 13, dx: 1.9, dy: 1.0 };              // spare modules arrive here
export const HAKEN = [{ r: 0, dx: 2.65, dy: 1.2 }, { r: 5, dx: -2.65, dy: 1.2 }, { r: 2, dx: 2.75, dy: 1.2 }, { r: 11, dx: -2.65, dy: 1.2 }]; // extinguishers
export const SIEGEL = [{ r: 3, dx: 0.2, dy: 2.35 }, { r: 10, dx: 0.2, dy: 2.45 }, { r: 0, dx: -0.2, dy: 2.55 }];   // certificates
// Pipes: places where they can leak (dx, dy in the room)
export const ROHRE = [
    { r: 2, dx: 0.95, dy: 3.05 }, { r: 3, dx: -0.4, dy: 3.05 }, { r: 1, dx: 1.6, dy: 3.05 }, { r: 0, dx: 0.4, dy: 3.05 }, { r: 5, dx: -1.2, dy: 3.05 },
    { r: 7, dx: 0.9, dy: 3.05 }, { r: 6, dx: -0.6, dy: 3.05 }, { r: 4, dx: 1.7, dy: 3.05 }, { r: 9, dx: -0.8, dy: 3.05 }, { r: 10, dx: -1.6, dy: 3.05 }, { r: 11, dx: -0.3, dy: 3.05 }
];
// Switchboard ("name service"): four jacks and the rooms they belong to
export const PULT = { r: 10, dx: [-2.35, -1.75, -1.15, -0.55], oben: 1.95, unten: 1.2, raum: [4, 6, 0, 8] };
export const ANTENNE = { x: 4.3, y: DACH + 3.0 };
export const STELZEN = [{ x: -6.2, y: -3.2 }, { x: -2.6, y: -4.9 }, { x: 2.6, y: -4.9 }, { x: 6.2, y: -3.2 }];
export const BETT = { r: 8, dx: -1.35, dy: 0.95 };
export const DOCK = { r: 1, dx: 2.4 };
export const KAFFEE_AUSGABE = { r: 7, dx: -1.35, dy: 1.32 };
export const ARM_X = [-5.0, -3.6, -2.2, -0.8, 0.8, 2.2, 3.6, 5.0];

// Hidden objects (40): every one can be gripped once; fest = stays where it is
export const FUNDE = [
    { id: 'ente', r: 6, dx: 0.93, dy: 1.27 }, { id: 'zettel', r: 4, dx: -1.6, dy: 2.35, fest: 1 }, { id: 'matte', r: 0, dx: -0.3, dy: 0.06, fest: 1 },
    { id: 'pferd', r: 0, dx: -2.6, dy: 0.45 }, { id: 'teekanne', r: 7, dx: 0.35, dy: 1.33 }, { id: 'wolke', r: 2, dx: 0.95, dy: 2.55, fest: 1 },
    { id: 'diskette', r: 9, dx: 0.62, dy: 1.32 }, { id: 'taste', r: 5, dx: 2.55, dy: 1.75, fest: 1 }, { id: 'motte', r: 1, dx: -1.8, dy: 2.55, fest: 1 },
    { id: 'honig', r: 7, dx: 2.55, dy: 2.48 }, { id: 'mauer', r: 3, dx: -2.75, dy: 0.45, fest: 1 }, { id: 'kabelsalat', r: 7, dx: 1.2, dy: 1.3 },
    { id: 'eimer', r: 1, dx: -2.6, dy: 0.3 }, { id: 'keks', r: 7, dx: 1.95, dy: 1.4 }, { id: 'angel', r: 11, dx: -1.75, dy: 1.3 },
    { id: 'kugel8', r: 8, dx: 0.45, dy: 1.16 }, { id: 'kalender', r: 9, dx: -2.35, dy: 2.35, fest: 1 }, { id: 'tuer404', r: 9, dx: 2.6, dy: 2.75, fest: 1 },
    { id: 'pokal', r: 10, dx: -2.5, dy: 3.02 }, { id: 'usb', r: 6, dx: 0.42, dy: 1.14 }, { id: 'hamster', r: 1, dx: 1.42, dy: 1.66 },
    { id: 'ring', r: 9, dx: -0.02, dy: 1.93 }, { id: 'sicherung', r: 13, dx: 1.36, dy: 2.52 }, { id: 'pingpong', r: 6, dx: -2.45, dy: 1.1 },
    { id: 'klappe', r: 12, dx: 0.3, dy: 2.5, fest: 1 }, { id: 'handbuch', r: 1, dx: 0.35, dy: 2.56 }, { id: 'schein', r: 4, dx: 2.55, dy: 2.45, fest: 1 },
    { id: 'schaf', r: 8, dx: 2.55, dy: 0.34 }, { id: 'lochkarte', r: 9, dx: -1.6, dy: 1.2 }, { id: 'kaktus', r: 11, dx: -1.6, dy: 0.37 },
    { id: 'rakete', r: 10, dx: 2.7, dy: 2.43 }, { id: 'schloss', r: 3, dx: 0.35, dy: 0.26 }, { id: 'flasche', x: -9.2, y: GRUND + 0.35 },
    { id: 'anker', x: 8.8, y: GRUND + 0.55, fest: 1 }, { id: 'toast', r: 4, dx: -2.6, dy: 1.2 }, { id: 'zauber', r: 2, dx: -2.75, dy: 0.28 },
    { id: 'brille', r: 11, dx: 0.75, dy: 0.12 }, { id: 'loch', r: 12, dx: -2.75, dy: 0.45, fest: 1 }, { id: 'boje', x: 14.45, y: -0.1, fest: 1 }, { id: 'mond', x: 11.4, y: 12.55, fest: 1 }
];
export function fundOrt(f) { return f.r === undefined ? { x: f.x, y: f.y } : { x: rx(f.r) + f.dx, y: ry(f.r) + f.dy }; }
