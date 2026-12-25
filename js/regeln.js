/* Rules of the night, without any picture: state S (plain data, can be saved as JSON), step(S), and the hands (press, move, let go).
   Everything that happens is reported in S.ev (not saved): pictures, sounds and slips of paper listen there.
   Every problem remembers what caused it - the chains at the end of the night come from here, none is written by hand. */
import * as H from './haus.js';
import { plane, waehle, NAECHTE, TAKT_ENDLOS } from './naechte.js';

export const DT = 1 / 30;
export const STUFEN = [
    { name: 'Leicht', trocken: 0.6, unruhe: 0.6, dichte: 0.75, voll: 5, extra: 9 },
    { name: 'Normal', trocken: 1, unruhe: 1, dichte: 1, voll: 7, extra: 3.2 },
    { name: 'Bereitschaft', trocken: 1.3, unruhe: 1.25, dichte: 1.25, voll: 12, extra: 2 }
];
// mass, radius, burns, weight in arms
export const DINGE = {
    klebeband: { m: 0.3, r: 0.3 }, modul: { m: 1.2, r: 0.5 }, loescher: { m: 1.3, r: 0.42 }, tasse: { m: 0.3, r: 0.26 }, papier: { m: 0.1, r: 0.34, brennt: 1 },
    heizer: { m: 1.4, r: 0.45 }, waffel: { m: 0.8, r: 0.35 }, stempel: { m: 0.7, r: 0.36 }, drucker: { m: 3, r: 0.8 }, paket: { m: 6, r: 1 }, fund: { m: 0.5, r: 0.36 }
};
// what a problem costs per second (noise that reaches the bed), what solving it is worth
export const ARTEN = {
    stecker: { laerm: 0.3, punkte: 60 }, netz: { laerm: 0.3, punkte: 60 }, haenger: { laerm: 0.4, punkte: 70 }, telefon: { laerm: 1.25, punkte: 50 }, leck: { laerm: 0.35, punkte: 90 },
    hitze: { laerm: 0.55, punkte: 110 }, feuer: { laerm: 1.5, punkte: 140 }, stau: { laerm: 0.7, punkte: 80 }, wild: { laerm: 1.5, punkte: 200 }, sicherung: { laerm: 0.6, punkte: 90 },
    ueberlast: { laerm: 0.1, punkte: 80 }, marder: { laerm: 0.3, punkte: 90 }, siegel: { laerm: 0.6, punkte: 100 }, namen: { laerm: 0.6, punkte: 120 }, aufzug: { laerm: 0.7, punkte: 130 },
    stelze: { laerm: 0.8, punkte: 200 }, schlafwandeln: { laerm: 0.5, punkte: 150 }, paket: { laerm: 0.5, punkte: 300 }, strom: { laerm: 0.7, punkte: 120 }, wunsch: { laerm: 0, punkte: 70 }, wasser: { laerm: 0.15, punkte: 60 }
};

function rnd(S) { S.rz = (S.rz + 0x6D2B79F5) | 0; let t = Math.imul(S.rz ^ S.rz >>> 15, 1 | S.rz); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function klemm(x, a, b) { return x < a ? a : x > b ? b : x; }
function hin(a, b, d) { return a < b ? Math.min(b, a + d) : Math.max(b, a - d); }
function abst(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function sag(S, typ, d) { const e = Object.assign({}, d); if (e.typ !== undefined) { e.was = e.typ; } e.typ = typ; e.t = S.t; S.ev.push(e); }

// ---------------------------------------------------------------- start
export function mitEreignissen(S) { Object.defineProperty(S, 'ev', { value: [], writable: true, enumerable: false, configurable: true }); return S; }
export function neueNacht(opt) {
    const st = STUFEN[opt.stufe === undefined ? 1 : opt.stufe], p = plane(opt, st.dichte);
    const S = mitEreignissen({
        v: 3, modus: opt.modus, nacht: opt.nacht || 0, seed: opt.seed | 0, stufe: opt.stufe === undefined ? 1 : opt.stufe, rz: (opt.seed ^ 0x5bd1e995) | 0,
        t: 0, dauer: p.dauer, wetter: p.wetter, plan: p.plan, wellen: p.wellen, typen: p.typen, pi: 0, nid: 1, leerT: 0,
        raeume: H.RAEUME.map(() => ({ wasser: 0, rauch: 0, feuer: 0, strom: true, nassT: 0, rauchT: 0, sprinkler: 0, spreizT: 6, qW: null, qF: null, licht: 1 })),
        haupt: true, hauptT: 0, kurbel: 0, fuse: [true, true, true], fuseQ: [null, null, null], fuseT: [0, 0, 0], ueber: [0, 0, 0],
        geraete: H.GERAETE.map(g => ({ p: true, n: true, haengt: false, klingelt: 0, stau: 0, weg: 0, aus: 0, boot: 0, q: null, px: 0, py: 0, nx: 0, ny: 0, laeuft: true })),
        dinge: [], lecks: [], wesen: [], arme: [], probleme: [], akte: [],
        siegel: H.SIEGEL.map(() => true), pult: [0, 1, 2, 3], stelzen: H.STELZEN.map(() => ({ ok: true, band: 0 })),
        kuehl: 1, netz: true, rechner: 1, aufzug: { y: 0, klemmt: 0, gast: -1, warte: 0 }, blitz: 0, blitzW: 0, neigung: 0, neigV: 0,
        unruhe: 0, maxUnruhe: 0, streichel: 8, schnurrt: 0, disco: 0, stille: 0, ruheBonus: 0,
        punkte: 0, kombo: 0, komboT: 0, geloest: 0, verfSumme: 0, verfZeit: 0, verlauf: [], gefunden: [], ende: null,
        zahl: { geworfen: 0, gehalten: 0, getragen: 0, gestreichelt: 0, schreck: 0, kaffee: 0, neustart: 0, klebeband: 0, getaucht: 0, gewischt: 0, feuer: 0, hoerer: 0, meer: 0, drucker: 0 }, schuld: {}
    });
    H.PLAETZE.forEach((pl, i) => { if (i !== 7 || S.nacht === 0) { neuDing(S, 'modul', H.rx(pl.r) + pl.dx, H.ry(pl.r) + pl.dy, { platz: i, hitze: 0.1, drall: 0 }); } });
    H.HAKEN.forEach((h, i) => neuDing(S, 'loescher', H.rx(h.r) + h.dx, H.ry(h.r) + h.dy, { haken: i, voll: 1 }));
    neuDing(S, 'stempel', H.rx(9) - 0.15, H.ry(9) + 1.25, { ruht: 1 });
    neuDing(S, 'modul', H.rx(13) + 1.9, H.ry(13) + 0.45, { platz: -1, hitze: 0, drall: 0 });
    H.FUNDE.forEach(f => { if (!f.fest) { const o = H.fundOrt(f); neuDing(S, 'fund', o.x, o.y, { fid: f.id, ruht: 1 }); } });
    H.ARM_X.forEach((x, i) => S.arme.push({ i, z: 'heim', x: x * 1.15, y: -3.4 - (i % 2) * 0.8, fx: 0, fy: 0, feuchte: 1, art: null, ref: null, gezogen: false, fest: false, seit: 0, still: 0, weg: 0, tipp: false, lx: 0, ly: 0 }));
    S.wesen.push({ typ: 'chef', x: H.rx(8) + H.BETT.dx, y: H.ry(8) + H.BETT.dy, z: 'bett', blick: 1, t: 0 });
    p.gaeste.forEach(g => gast(S, g));
    return S;
}
function neuDing(S, typ, x, y, mehr) {
    const d = Object.assign({ id: S.nid++, typ, x, y, vx: 0, vy: 0, wo: 'lose', arm: -1, alter: 0 }, mehr);
    S.dinge.push(d); return d;
}
function gast(S, typ) {
    const n = { knut: [4, -0.55], rosalie: [6, 0.45], kater: [11, 0], robo: [1, 2.4], wackel: [0, 1.9] }[typ];
    S.wesen.push({ typ, x: H.rx(n[0]) + n[1], y: H.ry(n[0]), z: typ === 'knut' || typ === 'rosalie' ? 'arbeit' : typ === 'robo' ? 'laden' : 'steht', blick: 1, t: 2, aerger: 0, wunsch: null, wunschT: 0, wach: 0, akku: 1, zielX: 0, zielE: H.RAEUME[n[0]].e, tun: null, vx: 0, vy: 0 });
}

// ---------------------------------------------------------------- problems
export function finde(S, typ, ref) { return S.probleme.find(p => p.typ === typ && p.ref === ref); }
export function problem(S, typ, ref, x, y, ursache) {
    let p = finde(S, typ, ref); if (p) { return p; }
    if (ursache === undefined) { ursache = 'zufall'; }
    p = { id: S.nid++, typ, ref, x, y, r: H.raumBei(x, y), seit: S.t, ursache, tat: 0 };
    S.probleme.push(p);
    S.akte.push({ id: p.id, typ, ref, r: p.r, t: S.t, ursache, ende: 0 }); if (S.akte.length > 400) { S.akte.shift(); }
    if (typeof ursache === 'string') { S.schuld[ursache] = (S.schuld[ursache] || 0) + 1; }
    if (typ !== 'wunsch' && typ !== 'wasser') { unruhe(S, 1.1 * STUFEN[S.stufe].unruhe, typ, true); }
    sag(S, 'problem', { p }); return p;
}
function idVon(S, typ, ref, sonst) { const p = finde(S, typ, ref); return p ? p.id : sonst; }
function istOffen(S, p) {
    const g = S.geraete[p.ref], d = p.typ === 'hitze' || p.typ === 'ueberlast' || p.typ === 'wild' || p.typ === 'paket' ? S.dinge.find(q => q.id === p.ref) : null;
    switch (p.typ) {
        case 'stecker': return !g.p && !g.weg;
        case 'netz': return !g.n;
        case 'haenger': return g.haengt && !g.weg;
        case 'telefon': return g.klingelt > 0;
        case 'stau': return g.stau > 0 && !g.weg;
        case 'leck': { const l = S.lecks.find(q => q.id === p.ref); return !!l; }
        case 'hitze': return !!d && d.wo !== 'meer' && !d.kaputt && d.hitze > 0.3;
        case 'feuer': return S.raeume[p.ref].feuer > 0;
        case 'wasser': return S.raeume[p.ref].wasser > 0.12;
        case 'wild': return !!d && d.wild > 0 && d.wo !== 'meer';
        case 'ueberlast': return !!d && d.an && d.wo !== 'meer';
        case 'paket': return !!d && d.wo !== 'meer';
        case 'sicherung': return !S.fuse[p.ref];
        case 'marder': return S.wesen.some(w => w.id === p.ref);
        case 'siegel': return !S.siegel[p.ref];
        case 'namen': return S.pult.some((v, i) => v !== i);
        case 'aufzug': return S.aufzug.gast >= 0 && S.aufzug.klemmt > 0;
        case 'stelze': return !S.stelzen[p.ref].ok;
        case 'schlafwandeln': return S.wesen[0].z !== 'bett';
        case 'strom': return !S.haupt;
        case 'wunsch': { const w = S.wesen.find(q => q.typ === p.ref); return !!w && !!w.wunsch; }
    }
    return false;
}
function gedaempft(S, p) {                                  // held provisionally: costs (almost) nothing while an arm is on it
    return S.arme.some(a => a.z === 'greift' && ((a.art === 'leck' && p.typ === 'leck' && a.ref === p.ref) || (a.art === 'stelze' && p.typ === 'stelze' && a.ref === p.ref) || (a.art === 'siegel' && p.typ === 'siegel' && a.ref === p.ref) ||
        (a.art === 'wesen' && (p.typ === 'schlafwandeln' && a.ref === 0 || p.typ === 'marder' && S.wesen[a.ref] && S.wesen[a.ref].id === p.ref)) || (a.art === 'ding' && a.ref === p.ref) || (a.art === 'kurbel' && p.typ === 'strom')));
}
function punkte(S, n, x, y, was) {
    if (S.t - S.komboT < 6) { S.kombo = Math.min(8, S.kombo + 1); } else { S.kombo = 1; }
    S.komboT = S.t; const g = Math.round(n * (1 + (S.kombo - 1) * 0.25)); S.punkte += g;
    sag(S, 'punkte', { n: g, x, y, kombo: S.kombo, was });
}
function pflegeProbleme(S, dt) {
    let laerm = 0, schlimm = null, wert = 0;
    for (let i = S.probleme.length - 1; i >= 0; i--) {
        const p = S.probleme[i];
        if (!istOffen(S, p)) {
            S.probleme.splice(i, 1); const a = S.akte.find(q => q.id === p.id); if (a) { a.ende = S.t; }
            const alter = S.t - p.seit;
            if (p.tat) { S.geloest++; punkte(S, ARTEN[p.typ].punkte * (1 + klemm(1 - alter / 22, 0, 1)), p.x, p.y, p.typ); }
            sag(S, 'geloest', { p, tat: p.tat }); continue;
        }
        if (p.typ === 'marder') { const w = S.wesen.find(q => q.id === p.ref); p.x = w.x; p.y = w.y + 0.3; }
        else if (p.typ === 'schlafwandeln') { p.x = S.wesen[0].x; p.y = S.wesen[0].y + 1; }
        else if (p.typ === 'aufzug') { p.x = 0; p.y = S.aufzug.y + 1.4; }
        else if (p.typ === 'wunsch') { const w = S.wesen.find(q => q.typ === p.ref); p.x = w.x; p.y = w.y + 2; }
        else if (p.typ === 'hitze' || p.typ === 'wild' || p.typ === 'ueberlast' || p.typ === 'paket') { const d = S.dinge.find(q => q.id === p.ref); p.x = d.x; p.y = d.y; }
        p.r = H.raumBei(p.x, p.y);
        let l = ARTEN[p.typ].laerm * (0.55 + Math.min(1.1, (S.t - p.seit) / 28)); if (p.typ === 'feuer') { l *= 0.6 + S.raeume[p.ref].feuer; }
        if (p.typ === 'telefon' && H.GERAETE[p.ref].id === 'telC') { l *= 2.6; }
        p.gehalten = gedaempft(S, p); if (p.gehalten) { l *= 0.12; }
        if (S.stille > 0) { l = 0; }
        laerm += l; if (l > wert) { wert = l; schlimm = p; }
    }
    const r8 = S.raeume[8]; if (r8.wasser > 0.25) { laerm += 1.2; } if (r8.rauch > 0.3 || r8.feuer > 0) { laerm += 2; }
    if (!S.geraete[H.GI.wal].laeuft) { laerm += 0.45; }
    laerm += Math.max(0, Math.abs(S.neigung) - 4) * 0.14;
    const mild = S.modus === 'kampagne' ? [0.62, 0.68, 0.76, 0.82, 0.84, 0.82, 0.84][S.nacht] : 0.84;
    let d = Math.pow(laerm, 0.72) * 0.66 * mild * STUFEN[S.stufe].unruhe - 0.8 - S.schnurrt * 1.1;
    if (S.modus === 'endlos') { d += 0.0011 * S.t; }
    if (d < 0 && S.unruhe < 12) { d *= 0.6; }
    S.laerm = laerm; unruhe(S, d * dt, schlimm ? schlimm.typ : null, true);
    if (S.schuldig && S.t - S.schuldig.t > 12) { S.schuldig = null; }
    if (schlimm && d > 0) { S.schuldig = { typ: schlimm.typ, r: schlimm.r, seit: schlimm.seit, t: S.t, id: schlimm.id }; }
}
function unruhe(S, n, typ, leise) {
    if (S.ende) { return; }
    S.unruhe = klemm(S.unruhe + n, 0, 100); S.maxUnruhe = Math.max(S.maxUnruhe, S.unruhe);
    if (!leise) { sag(S, 'unruhe', { n }); if (n > 3) { S.schuldig = { typ, r: 8, seit: S.t, t: S.t }; } }
    if (S.unruhe >= 100) { beende(S, S.modus === 'kampagne' && S.nacht === 6 && S.wesen[0].z === 'getragen' ? 'held' : 'wach'); }
}
function beende(S, art) { if (S.ende) { return; } S.ende = { art, t: S.t, grund: S.schuldig || null }; sag(S, 'ende', { art }); }

// ---------------------------------------------------------------- events of the plan
const mitP = H.GERAETE.map((g, i) => g.p ? i : -1).filter(i => i >= 0), mitS = H.GERAETE.map((g, i) => g.schalter && g.typ !== 'pumpe' ? i : -1).filter(i => i >= 0);
const telefone = H.GERAETE.map((g, i) => g.typ === 'telefon' ? i : -1).filter(i => i >= 0);
function nimm(liste, w, ok) { const n = liste.length, s = Math.floor(w * n) % n; for (let k = 0; k < n; k++) { const e = liste[(s + k) % n]; if (ok(e)) { return e; } } return null; }
function ort(g) { const G = H.GERAETE[g]; return { x: H.rx(G.r) + G.dx, y: H.ry(G.r) + G.dy }; }
export function dose(g, art) { const G = H.GERAETE[g], q = art === 'N' ? G.n : G.p; return { x: H.rx(G.r) + q[0], y: H.ry(G.r) + q[1] }; }
export function ziehStecker(S, g, art, ursache, wucht) {
    const G = S.geraete[g], d = dose(g, art), w = rnd(S);
    if (G.weg || (art === 'N' ? !G.n : !G.p)) { return null; }
    const m = H.rx(H.GERAETE[g].r), weit = 0.95 + (wucht || 0) + w * 0.5, stelle = s => klemm(d.x + s * weit, m - 2.8, m + 2.8), sicht = s => Math.abs(schein(stelle(s), d.y, -0.15).x - schein(d.x, d.y, -2.36).x);      // one must SEE that it is out: never in front of its own socket
    let seite = w < 0.5 ? -1 : 1; if (sicht(seite) < 0.95 && sicht(-seite) > sicht(seite)) { seite = -seite; } const x = stelle(seite), y = H.ry(H.GERAETE[g].r) + 0.18;
    if (art === 'N') { G.n = false; G.nx = x; G.ny = y; } else { G.p = false; G.px = x; G.py = y; }
    sag(S, 'funken', { x: d.x, y: d.y, klein: 1 });
    return problem(S, art === 'N' ? 'netz' : 'stecker', g, d.x, d.y, ursache);
}
function haengeAuf(S, g, ursache) { const G = S.geraete[g]; if (G.haengt || G.weg || !G.p) { return null; } G.haengt = true; const o = ort(g); return problem(S, 'haenger', g, o.x, o.y, ursache); }
function klingle(S, g, ursache) { const G = S.geraete[g]; if (G.klingelt > 0 || G.stumm > 0) { return null; } G.klingelt = 16; const o = ort(g); sag(S, 'klingeln', { g }); return problem(S, 'telefon', g, o.x, o.y, ursache); }
function neuesLeck(S, i, ursache, stark) {
    const R = H.ROHRE[i], x = H.rx(R.r) + R.dx, y = H.ry(R.r) + R.dy, l = { id: S.nid++, i, r: R.r, x, y, stark: stark || 1 };
    S.lecks.push(l); const p = problem(S, 'leck', l.id, x, y, ursache); sag(S, 'leck', { l }); return p;
}
function zuende(S, r, stark, ursache) {                     // set a room on fire
    const R = S.raeume[r]; if (R.wasser > 0.35) { return null; }
    if (R.feuer <= 0) { R.feuer = stark; R.spreizT = 7; const p = problem(S, 'feuer', r, H.rx(r) + (rnd(S) - 0.5) * 2.4, H.ry(r) + 0.6, ursache); R.qF = p.id; sag(S, 'entzuendet', { r, x: p.x, y: p.y }); return p; }
    R.feuer = Math.max(R.feuer, stark); return finde(S, 'feuer', r);
}
function sicherungRaus(S, e, ursache) {
    if (!S.fuse[e]) { return null; }
    S.fuse[e] = false; const F = H.SICHERUNGEN[e]; sag(S, 'sicherung', { e }); return problem(S, 'sicherung', e, H.rx(12) + F.dx, H.ry(12) + H.SICHERUNG_Y, ursache);
}
function neuerMarder(S, w, ursache) {
    const links = w < 0.5, id = S.nid++;
    S.wesen.push({ id, typ: 'marder', x: links ? H.LINKS + 0.3 : H.RECHTS - 0.3, y: H.RH * (1 + Math.floor(w * 4) % 2), z: 'sucht', blick: links ? 1 : -1, t: 0.6, ziel: -1, angst: 0, zielX: 0, zielE: 0, vx: 0, vy: 0, wutz: w });
    problem(S, 'marder', id, links ? H.LINKS : H.RECHTS, 4, ursache || 'marder'); sag(S, 'marder', { id });
}
export function ereignis(S, e) {
    const w = e.w; let g, u = 'zufall';
    switch (e.typ) {
        case 'steckerP': g = e.ziel ? H.GI[e.ziel] : nimm(mitP, w, i => S.geraete[i].p && !S.geraete[i].weg); if (g !== null) { ziehStecker(S, g, 'P', H.GERAETE[g].r === 4 ? 'knut' : H.GERAETE[g].r === 6 ? 'rosalie' : u); } break;
        case 'steckerN': g = nimm([H.GI.pcK, H.GI.pcR], w, i => S.geraete[i].n); if (g !== null) { ziehStecker(S, g, 'N', u); } break;
        case 'haenger': g = e.ziel ? H.GI[e.ziel] : nimm(mitS, w, i => S.geraete[i].laeuft); if (g !== null) { haengeAuf(S, g, u); } break;
        case 'telefon': g = e.ziel ? H.GI[e.ziel] : nimm(telefone, w, i => S.geraete[i].klingelt <= 0 && (w > 0.86 || H.GERAETE[i].id !== 'telC')); if (g !== null) { klingle(S, g, u); } break;
        case 'leck': { const i = nimm(H.ROHRE.map((q, k) => k), w, k => !S.lecks.some(l => l.i === k)); if (i !== null) { neuesLeck(S, i, S.wetter === 'sturm' ? 'sturm' : u); } break; }
        case 'rohrbruch': [w, w + 0.21, w + 0.44, w + 0.7].forEach((q, k) => { const i = nimm(H.ROHRE.map((a, n) => n), q % 1, n => !S.lecks.some(l => l.i === n)); if (i !== null) { neuesLeck(S, i, k ? idVon(S, 'leck', S.lecks[S.lecks.length - 1].id, u) : u, 1.5); } }); sag(S, 'gross', { was: 'rohrbruch' }); beben(S, 0.5); break;
        case 'hitze': { const d = nimm(S.dinge.filter(q => q.typ === 'modul' && q.platz >= 0), w, q => q.wo === 'lose' && q.hitze < 0.5 && !q.kaputt); if (d) { d.drall = 1; d.hitze = Math.max(d.hitze, 0.42); d.q = u; } break; }
        case 'pumpe': haengeAuf(S, H.GI.pumpe, u); break;
        case 'stau': g = H.GI.drucker; if (S.geraete[g].laeuft && !S.geraete[g].stau) { S.geraete[g].stau = 1; const o = ort(g); problem(S, 'stau', g, o.x, o.y, 'drucker'); } break;
        case 'wild': g = H.GI.drucker; if (!S.geraete[g].weg) {
            const o = ort(g); S.geraete[g].weg = 1; S.geraete[g].stau = 0; S.geraete[g].haengt = false; S.geraete[g].p = true;
            const d = neuDing(S, 'drucker', o.x, o.y - 0.3, { wild: 1, hopp: 0.4 }); problem(S, 'wild', d.id, o.x, o.y, 'drucker'); sag(S, 'gross', { was: 'wild', x: o.x, y: o.y });
        } break;
        case 'feuer': { const r = nimm([1, 4, 5, 6, 7, 9, 11], w, q => S.raeume[q].feuer <= 0); if (r !== null) { zuende(S, r, 0.2, u); } break; }
        case 'katzenmusik': sag(S, 'miau', {}); break;
        case 'marder': neuerMarder(S, w); break;
        case 'marderfamilie': for (let k = 0; k < 5; k++) { neuerMarder(S, (w + k * 0.27) % 1); } sag(S, 'gross', { was: 'marderfamilie' }); break;
        case 'kaffee': { const l = S.wesen.filter(q => (q.typ === 'knut' || q.typ === 'rosalie') && q.z === 'arbeit' && !q.wunsch); if (l.length) { const p = l[Math.floor(w * l.length)]; p.wunsch = 'kaffee'; p.wunschT = 34; problem(S, 'wunsch', p.typ, p.x, p.y + 2, p.typ); } break; }
        case 'heizer': { const r = nimm([6, 4, 9, 11], w, q => !S.dinge.some(d => d.typ === 'heizer' && d.an && H.raumBei(d.x, d.y) === q)); if (r !== null) { const d = neuDing(S, 'heizer', H.rx(r) - 1.55, H.ry(r) + 0.45, { an: true }); problem(S, 'ueberlast', d.id, d.x, d.y, r === 4 ? 'knut' : 'rosalie'); } break; }
        case 'sicherung': sicherungRaus(S, Math.floor(w * 3) % 3, u); break;
        case 'stromausfall': S.haupt = false; S.hauptT = 38; problem(S, 'strom', 0, H.rx(12) + H.KURBEL.dx, H.ry(12) + H.KURBEL.dy, u); sag(S, 'gross', { was: 'stromausfall' }); break;
        case 'siegel': { const i = nimm([0, 1, 2], w, k => S.siegel[k]); if (i !== null) { S.siegel[i] = false; const q = H.SIEGEL[i]; problem(S, 'siegel', i, H.rx(q.r) + q.dx, H.ry(q.r) + q.dy, u); } break; }
        case 'namen': verdrehe(S, w, u); break;
        case 'paket': case 'hotfix': neuesPaket(S, e.typ === 'hotfix' ? 3 : 1); break;
        case 'aufzug': S.aufzug.klemmt = 60; { const p = S.wesen.find(q => (q.typ === 'knut' || q.typ === 'rosalie') && q.z === 'arbeit'); if (p && S.aufzug.gast < 0) { p.zielE = 2; p.zielX = H.rx(9); p.z = 'geht'; p.tun = 'zurueck'; } } break;
        case 'blitz': if (S.blitz <= 0) { S.blitz = 4.2; S.blitzW = w; sag(S, 'blitzLaden', {}); } break;
        case 'stelze': { const i = nimm([0, 1, 2, 3], w, k => S.stelzen[k].ok); if (i !== null) { S.stelzen[i] = { ok: false, band: 0 }; problem(S, 'stelze', i, H.STELZEN[i].x, H.STELZEN[i].y, S.wetter === 'sturm' ? 'sturm' : u); beben(S, 0.8); sag(S, 'gross', { was: 'stelze', x: H.STELZEN[i].x, y: H.STELZEN[i].y }); } break; }
        case 'schlafwandeln': { const c = S.wesen[0]; if (c.z === 'bett') { c.z = 'wandelt'; c.y = H.ry(8); c.x += 0.9; c.t = 1; c.zielE = [2, 1, 0][Math.floor(w * 3) % 3]; c.zielX = H.SPALTE[1 + Math.floor(w * 11) % 3]; problem(S, 'schlafwandeln', 0, c.x, c.y + 1, 'chef'); sag(S, 'gross', { was: 'schlafwandeln' }); } break; }
    }
}
function verdrehe(S, w, u) {
    const a = Math.floor(w * 4) % 4, b = (a + 1 + Math.floor(w * 97) % 3) % 4, q = S.pult[a]; S.pult[a] = S.pult[b]; S.pult[b] = q;
    if (S.pult.some((v, i) => v !== i)) { problem(S, 'namen', 0, H.rx(10) + H.PULT.dx[1], H.ry(10) + H.PULT.oben, u); } sag(S, 'namen', {});
}
function neuesPaket(S, gr) {
    if (S.dinge.some(d => d.typ === 'paket' && d.wo !== 'meer')) { return; }
    const d = neuDing(S, 'paket', H.rx(9) + 0.6, H.ry(9) + 1.2, { groesse: gr, takt: 9, halter: [], hotfix: gr > 1 }); problem(S, 'paket', d.id, d.x, d.y, 'paket'); sag(S, 'gross', { was: gr > 1 ? 'hotfix' : 'paket', x: d.x, y: d.y });
}
function beben(S, n) { sag(S, 'beben', { n }); }

/* The plan is fixed, but nobody drowns: with a full house the ordinary events are dropped (never the fixed moments).
   And whoever has everything under control gets extra work inside a wave - never in the breathers. */
const FEST = { wild: 1, rohrbruch: 1, marderfamilie: 1, stromausfall: 1, paket: 1, hotfix: 1, schlafwandeln: 1, stelze: 1, katzenmusik: 1 };
function direktor(S, dt) {
    const T = STUFEN[S.stufe], offen = S.probleme.filter(p => !p.gehalten && p.typ !== 'wunsch').length, voll = T.voll - (S.modus === 'kampagne' && S.nacht === 0 ? 2 : 0) + (S.modus === 'endlos' ? Math.floor(S.t / 60) : 0);
    while (S.pi < S.plan.length && S.plan[S.pi].t <= S.t) { const e = S.plan[S.pi++]; if (offen < voll || FEST[e.typ] || e.ziel) { ereignis(S, e); } }
    if (offen <= 1 && S.wellen.some(w => S.t > w[0] && S.t < w[1])) { S.leerT += dt; if (S.leerT > T.extra) { S.leerT = 0; ereignis(S, { typ: waehle(S.typen, rnd(S)), w: rnd(S) }); } } else { S.leerT = 0; }
}

// ---------------------------------------------------------------- one step
export function strom(S, r) { return r === 12 || r === 13 ? true : S.raeume[r].strom; }
export function schritt(S) {
    const dt = DT;
    if (S.ende) { S.t += dt; return S; }
    S.t += dt;
    direktor(S, dt);
    stromnetz(S, dt); zimmer(S, dt); geraete(S, dt); dinge(S, dt); wesen(S, dt); arme(S, dt); wetter(S, dt); pflegeProbleme(S, dt);
    if (S.disco > 0) { S.disco -= dt; } if (S.stille > 0) { S.stille -= dt; }
    // availability: share of the things that work right now
    const da = S.geraete.reduce((n, g, i) => n + (g.laeuft ? 1 : 0), 0) + S.rechner * 6 + (S.netz ? 4 : 0) + S.fuse.filter(Boolean).length; S.verf = da / (S.geraete.length + 13);
    S.verfSumme += S.verf * dt; S.verfZeit += dt;
    if (S.verlauf.length * 4 < S.t) { S.verlauf.push([Math.round(S.unruhe), S.probleme.length]); }
    if (S.t >= S.dauer) { beende(S, 'morgen'); }
    return S;
}
export function uhr(S) {                                     // minutes since 22:00 (480 = 6:00)
    if (S.modus === 'endlos') { return S.t / TAKT_ENDLOS * 480; }
    return Math.min(480, S.t / S.dauer * 480);
}
function stromnetz(S, dt) {
    S.kurbel = Math.max(0, S.kurbel - dt * 0.7);
    if (!S.haupt) { S.hauptT -= dt * (S.kurbel > 0.2 ? 1.6 : 1); if (S.hauptT <= 0) { S.haupt = true; const p = finde(S, 'strom', 0); if (p && S.kurbel > 0) { p.tat = 1; } sag(S, 'stromDa', {}); } }
    const da = S.haupt || S.kurbel > 0.2;
    for (let e = 0; e < 3; e++) {
        let last = 0;
        H.GERAETE.forEach((G, i) => { if (H.RAEUME[G.r].e === e && S.geraete[i].laeuft) { last += G.last; } });
        let schuld = null;
        S.dinge.forEach(d => { if (d.an && d.wo === 'lose') { const r = H.raumBei(d.x, d.y); if (r >= 0 && r < 12 && H.RAEUME[r].e === e) { last += 5; schuld = d; } } });
        if (e === 0) { last += S.rechner * 2; }
        S.last = S.last || [0, 0, 0]; S.last[e] = last / 8;
        if (S.fuse[e] && da && last > 8) { S.ueber[e] += dt; if (S.ueber[e] > 9) { S.ueber[e] = 0; sicherungRaus(S, e, schuld ? idVon(S, 'ueberlast', schuld.id, 'zufall') : 'zufall'); } } else { S.ueber[e] = 0; }
    }
    S.raeume.forEach((R, r) => { const e = H.RAEUME[r].e; R.strom = e < 0 ? true : da && S.fuse[e]; R.licht = hin(R.licht, R.strom ? 1 : 0, dt * (R.strom ? 3 : 5)); });
}
function zimmer(S, dt) {
    S.raeume.forEach((R, r) => {
        const e = H.RAEUME[r].e;
        if (R.wasser > 0) { R.wasser = Math.max(0, R.wasser - 0.0035 * dt); }
        // through the ceiling into the room below
        if (R.wasser > 0.7 && e > 0) { const u = S.raeume[r - 4]; const f = 0.05 * dt; R.wasser -= f; if (u.wasser < 1) { u.wasser += f * 0.9; u.qW = u.qW || R.qW; } }
        if (R.wasser > 1) { R.wasser = 1; }
        if (R.wasser > 0.2 && e >= 0 && !finde(S, 'wasser', r)) { problem(S, 'wasser', r, H.rx(r), H.ry(r) + 0.25, R.qW || 'zufall'); }
        if (R.wasser < 0.05) { R.qW = null; }
        // water and power
        if (e >= 0 && R.wasser > 0.42 && R.strom) { R.nassT += dt; if (R.nassT > 4.5) { R.nassT = 1.5; sag(S, 'funken', { x: H.rx(r), y: H.ry(r) + 0.5 }); const q = idVon(S, 'wasser', r, 'zufall'); sicherungRaus(S, e, q); unruhe(S, 2.5, 'sicherung'); } } else { R.nassT = Math.max(0, R.nassT - dt); }
        // fire, smoke, sprinkler
        if (R.feuer > 0) {
            R.feuer += (R.wasser > 0.3 ? -0.14 : 0.021) * dt; R.rauch = Math.min(1, R.rauch + 0.1 * (0.4 + R.feuer) * dt); R.spreizT -= dt;
            if (R.feuer > 0.8 && R.spreizT <= 0) {
                R.spreizT = 9; const k = [], s = H.RAEUME[r].s; if (e >= 0) { if (s > 0) { k.push(r - 1); } if (s < 3) { k.push(r + 1); } if (e < 2) { k.push(r + 4); } }
                const z = nimm(k, rnd(S), q => S.raeume[q].feuer <= 0 && S.raeume[q].wasser < 0.3); if (z !== null) { zuende(S, z, 0.15, idVon(S, 'feuer', r, 'zufall')); }
            }
            if (R.feuer > 0.55) { H.GERAETE.forEach((G, i) => { if (G.r === r && G.schalter && !S.geraete[i].haengt && rnd(S) < 0.06 * dt) { haengeAuf(S, i, idVon(S, 'feuer', r, 'zufall')); } }); }
            if (R.feuer <= 0) { R.feuer = 0; sag(S, 'geloescht', { r }); } if (R.feuer > 1) { R.feuer = 1; }
        } else { R.rauch = Math.max(0, R.rauch - 0.07 * dt); }
        if (R.sprinkler > 0) { R.sprinkler -= dt; R.wasser = Math.min(1, R.wasser + 0.085 * dt); if (R.feuer > 0) { R.feuer = Math.max(0.0001, R.feuer - 0.13 * dt); if (R.feuer < 0.02) { R.feuer = 0; } } if (!R.qW) { R.qW = R.qS || 'zufall'; } }
        else if (R.rauch > 0.62 && R.strom && e >= 0) { R.rauchT += dt; if (R.rauchT > 3) { R.rauchT = 0; R.sprinkler = 7; R.qS = idVon(S, 'feuer', r, R.qF || 'zufall'); if (!R.qW) { R.qW = R.qS; } sag(S, 'sprinkler', { r }); } } else { R.rauchT = 0; }
    });
    S.lecks.forEach(l => { l.zu = S.arme.some(a => a.z === 'greift' && a.art === 'leck' && a.ref === l.id); if (!l.zu) { const R = S.raeume[l.r]; if (R.wasser < 1) { R.wasser += 0.021 * l.stark * dt; } if (!R.qW) { R.qW = idVon(S, 'leck', l.id, 'zufall'); } } });
    // water also runs through the doors
    for (let e = 0; e < 3; e++) { [[0, 1], [2, 3]].forEach(([a, b]) => { const A = S.raeume[e * 4 + a], B = S.raeume[e * 4 + b], f = (A.wasser - B.wasser) * 0.03 * dt; if (Math.abs(A.wasser - B.wasser) > 0.15) { A.wasser -= f; B.wasser += f; if (f > 0 && !B.qW) { B.qW = A.qW; } if (f < 0 && !A.qW) { A.qW = B.qW; } } }); }
}
function geraete(S, dt) {
    const offen = S.lecks.filter(l => !l.zu).length;
    S.geraete.forEach((g, i) => {
        const G = H.GERAETE[i], st = strom(S, G.r) && g.p;
        if (g.boot > 0) { g.boot -= dt; if (g.boot <= 0) { sag(S, 'hochgefahren', { g: i }); } }
        if (g.stumm > 0) { g.stumm -= dt; }
        g.laeuft = !g.weg && !g.haengt && g.aus <= 0 && g.boot <= 0 && !g.stau && (G.p ? st : true);
        if (g.klingelt > 0) { g.klingelt -= dt; if (g.klingelt <= 0) { const p = finde(S, 'telefon', i); if (G.id !== 'telC') { S.geraete[i].stumm = 6; } unruhe(S, 2, 'telefon'); if (p) { p.tat = 0; } sag(S, 'aufgelegt', { g: i }); } }
    });
    const L = id => S.geraete[H.GI[id]].laeuft;
    S.kuehl = klemm((L('pumpe') ? 0.62 : 0) + (L('kuehler') ? 0.45 : 0) - 0.11 * offen, 0, 1);
    const n = S.dinge.filter(d => d.typ === 'modul' && d.platz >= 0 && d.wo === 'lose' && !d.kaputt && d.hitze < 1 && S.raeume[H.PLAETZE[d.platz].r].strom).length;
    S.rechner = n / 12; const netzVor = S.netz; S.netz = n >= 6 && L('funk') && S.siegel[1];
    if (netzVor !== S.netz) { sag(S, S.netz ? 'netzDa' : 'netzWeg', {}); }
    // coffee machine
    if (L('kaffee')) { S.kaffeeT = (S.kaffeeT || 0) + dt; const o = H.KAFFEE_AUSGABE, x = H.rx(o.r) + o.dx, y = H.ry(o.r) + o.dy; if (S.kaffeeT > 7 && S.dinge.filter(d => d.typ === 'tasse' && d.wo !== 'meer').length < 4 && !S.dinge.some(d => d.typ === 'tasse' && abst(d.x, d.y, x, y) < 0.45)) { S.kaffeeT = 0; neuDing(S, 'tasse', x, y, { voll: true, ruht: 1 }); sag(S, 'tasse', { x, y }); } }
}
export function pcGeht(S, g) {                               // a desk computer needs power, plug, cable, network and its own name
    const G = S.geraete[g]; if (!G.laeuft || !G.n || !S.netz) { return false; }
    const k = H.PULT.raum.indexOf(H.GERAETE[g].r); return k < 0 || S.pult[k] === k;
}
function warum(S, g) {                                       // which open problem stops this computer?
    const G = S.geraete[g], r = H.GERAETE[g].r, e = H.RAEUME[r].e;
    if (!G.p) { return idVon(S, 'stecker', g); } if (G.haengt) { return idVon(S, 'haenger', g); } if (!G.n) { return idVon(S, 'netz', g); }
    if (!S.raeume[r].strom) { return S.haupt ? idVon(S, 'sicherung', e, 'zufall') : idVon(S, 'strom', 0, 'zufall'); }
    if (S.pult.some((v, i) => v !== i)) { return idVon(S, 'namen', 0, 'zufall'); }
    if (!S.netz) { if (!S.siegel[1]) { return idVon(S, 'siegel', 1, 'zufall'); } const f = H.GI.funk; if (!S.geraete[f].laeuft) { return idVon(S, 'haenger', f, idVon(S, 'stecker', f, idVon(S, 'sicherung', 2, 'zufall'))); } return idVon(S, 'sicherung', 0, (S.probleme.find(p => p.typ === 'hitze') || { id: 'zufall' }).id); }
    return 'zufall';
}

// ---------------------------------------------------------------- things
function imMeer(x, y) { return y < H.MEER && H.raumBei(x, y) < 0; }
export function boden(x, y) {                                // simple physics without picture: floor below this point
    const r = H.raumBei(x, y + 0.05); if (r === H.SCHACHT) { return Math.max(0, Math.floor((y + 0.12) / H.RH) * H.RH); } if (r >= 0) { return H.ry(r); }
    if (x > H.LINKS && x < H.RECHTS && y >= H.DACH) { return H.DACH; } return H.GRUND;
}
function dinge(S, dt) {
    if (Math.abs(S.neigung) > 5) { const d = S.dinge[Math.floor(rnd(S) * S.dinge.length)]; if (d && d.ruht && d.wo === 'lose' && rnd(S) < 0.12) { d.ruht = 0; d.vx = S.neigung > 0 ? -2 : 2; } }
    for (let i = S.dinge.length - 1; i >= 0; i--) {
        const d = S.dinge[i], D = DINGE[d.typ]; d.alter += dt;
        if (d.typ === 'modul') { modul(S, d, dt); } else if (d.typ === 'drucker') { drucker(S, d, dt); } else if (d.typ === 'paket') { paket(S, d, dt); }
        if (d.wo === 'arm') { d.ruht = 0; d.haken = undefined; continue; }
        if (d.wo === 'meer') {
            d.meerT = (d.meerT || 0) + dt; if (!S.phys) { d.y = Math.max(H.GRUND + 0.25, d.y - 1.5 * dt); d.vx *= 0.96; d.x += d.vx * dt; }
            // what is needed comes back: spare parts are delivered to the store
            if (d.meerT > 14 && !d.ersetzt && (d.typ === 'loescher' || d.typ === 'stempel' || (d.typ === 'modul' && S.dinge.filter(q => q.typ === 'modul' && !q.kaputt && q.wo !== 'meer').length < 11))) {
                d.ersetzt = true; const v = H.VORRAT; neuDing(S, d.typ, H.rx(v.r) + v.dx, H.ry(v.r) + v.dy, d.typ === 'modul' ? { platz: -1, hitze: 0, drall: 0 } : { voll: 1 }); sag(S, 'lieferung', { x: H.rx(v.r) + v.dx, y: H.ry(v.r) + v.dy });
            }
            if (d.meerT > 25 && S.dinge.filter(q => q.wo === 'meer').length > 26 && d.typ !== 'fund') { S.dinge.splice(i, 1); }
            continue;
        }
        if (d.platz >= 0 || d.ruht || d.haken !== undefined) { continue; }
        if (!S.phys) {
            d.vy -= 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; const b = boden(d.x, d.y - d.vy * dt) + D.r * 0.8;
            if (d.y < b) { if (d.vy < -6) { aufprall(S, d, -d.vy); } d.y = b; d.vy = 0; d.vx *= 0.7; }
        }
        if (imMeer(d.x, d.y)) { insMeer(S, d); }
        else if (D.brennt && d.alter > 1) { const r = H.raumBei(d.x, d.y); if (r >= 0 && r < 14 && S.raeume[r].feuer > 0.1) { S.raeume[r].feuer = Math.min(1, S.raeume[r].feuer + 0.05); sag(S, 'verbrannt', { x: d.x, y: d.y }); S.dinge.splice(i, 1); continue; } }
        if (d.typ === 'papier' && d.alter > 40 && S.dinge.filter(q => q.typ === 'papier').length > 14) { S.dinge.splice(i, 1); }
        if (d.typ === 'tasse' && !d.voll && d.alter > 30) { S.dinge.splice(i, 1); }
        if (d.typ === 'loescher' && d.voll <= 0 && d.wo === 'lose') { d.leerT = (d.leerT || 0) + dt; if (d.leerT > 8) { S.dinge.splice(i, 1); const k = Math.floor(rnd(S) * 4), h = H.HAKEN[k]; neuDing(S, 'loescher', H.rx(h.r) + h.dx, H.ry(h.r) + h.dy, { haken: k, voll: 1 }); } }
    }
}
export function aufprall(S, d, v) {                          // called by the physics too: something hits the ground
    if (v < 5) { return; }
    sag(S, 'krach', { x: d.x, y: d.y, v, typ: d.typ }); const r = H.raumBei(d.x, d.y), D = DINGE[d.typ];
    if (r < 0) { return; }
    if (d.typ !== 'papier' && d.typ !== 'klebeband') { unruhe(S, Math.min(3, v * 0.09 * D.m), 'krach'); }
    if (d.typ === 'loescher' && d.voll > 0 && v > 9) { d.voll = 0; const R = S.raeume[r]; if (R) { if (R.feuer > 0) { const p = finde(S, 'feuer', r); if (p) { p.tat = 1; } R.feuer = Math.max(0, R.feuer - 0.7); } sag(S, 'schaumbombe', { x: d.x, y: d.y, r }); } }
    if (d.typ === 'tasse' && d.voll) { d.voll = false; sag(S, 'klecks', { x: d.x, y: d.y }); H.GERAETE.forEach((G, i) => { if (G.typ === 'pc' && G.r === r && abst(d.x, d.y, H.rx(r) + G.dx, H.ry(r) + G.dy) < 1.5) { haengeAuf(S, i, 'kaffee'); } }); }
}
function insMeer(S, d) {
    d.wo = 'meer'; d.meerT = 0; d.ersetzt = false; S.zahl.meer++; sag(S, 'platsch', { x: d.x, y: H.MEER, typ: d.typ, heiss: d.hitze > 0.35 || d.brennt });
    if (d.typ === 'modul') { abkuehlen(S, d); d.platz = -1; }
    if (d.typ === 'drucker') { const p = finde(S, 'wild', d.id); if (p) { p.tat = 1; } S.zahl.drucker = 1; d.wild = 0; }
    if (d.typ === 'heizer' || d.typ === 'waffel') { const p = finde(S, 'ueberlast', d.id); if (p) { p.tat = 1; } d.an = false; }
    if (d.typ === 'paket') { const p = finde(S, 'paket', d.id); if (p) { p.tat = 1; } S.pult = [0, 1, 2, 3]; S.siegel = [true, true, true]; S.probleme.forEach(q => { if (q.typ === 'siegel' || q.typ === 'namen') { q.tat = 1; } }); sag(S, 'rollback', { x: d.x, frueh: d.groesse < 1.9 }); unruhe(S, -15, null, true); }
}
function abkuehlen(S, d) { if (d.hitze > 0.35 || d.brennt) { S.zahl.getaucht++; const p = finde(S, 'hitze', d.id); if (p) { p.tat = 1; } sag(S, 'zisch', { x: d.x, y: d.y }); } d.hitze = 0; d.drall = 0; d.brennt = false; }
function modul(S, d, dt) {
    if (d.kaputt) { return; }
    if (d.wo === 'arm' && imMeer(d.x, d.y)) { abkuehlen(S, d); }
    const steckt = d.platz >= 0 && d.wo === 'lose', r = steckt ? H.PLAETZE[d.platz].r : -1;
    if (steckt && S.raeume[r].strom) {
        let h = 0.05 * Math.max(0, 0.5 - S.kuehl) + (d.drall ? 0.021 : 0) + (d.warm > 0 ? 0.03 : 0); if (h <= 0) { h = -0.02; }
        const kalt = S.arme.some(a => a.z === 'greift' && a.art === 'modulhalt' && a.ref === d.id); if (kalt) { h = -0.12; }
        d.hitze = klemm(d.hitze + h * dt, 0.08, 1);
        if (d.warm > 0) { d.warm -= dt; }
        if (d.hitze > 0.55 && !finde(S, 'hitze', d.id)) { const q = d.warm > 0 ? 'kater' : d.drall ? (d.q || 'zufall') : S.lecks.some(l => !l.zu) ? idVon(S, 'leck', S.lecks.find(l => !l.zu).id, 'zufall') : idVon(S, 'haenger', H.GI.pumpe, idVon(S, 'stecker', H.GI.kuehler, idVon(S, 'haenger', H.GI.kuehler, 'zufall'))); problem(S, 'hitze', d.id, d.x, d.y, q); }
        if (d.hitze >= 1) { d.brennt = true; d.platz = -1; d.brandT = 0; d.vy = 2.5; d.vx = rnd(S) < 0.5 ? -1.5 : 1.5; sag(S, 'geplatzt', { x: d.x, y: d.y }); unruhe(S, 5, 'hitze'); zuende(S, r, 0.28, idVon(S, 'hitze', d.id, 'zufall')); }
    } else if (d.hitze > 0 && !d.brennt) { d.hitze = Math.max(0, d.hitze - 0.012 * dt); }
    if (d.brennt) { d.brandT += dt; if (d.brandT > 16) { d.kaputt = true; d.brennt = false; sag(S, 'schrott', { x: d.x, y: d.y }); if (S.dinge.filter(q => q.typ === 'modul' && !q.kaputt).length < 11) { const v = H.VORRAT; neuDing(S, 'modul', H.rx(v.r) + v.dx, H.ry(v.r) + v.dy, { platz: -1, hitze: 0, drall: 0 }); sag(S, 'lieferung', { x: H.rx(v.r) + v.dx, y: H.ry(v.r) + v.dy }); } } }
}
function drucker(S, d, dt) {
    if (d.wild <= 0 || d.wo === 'meer') { return; }
    if (d.wo === 'arm') { d.ruhigT = (d.ruhigT || 0) + dt; if (d.ruhigT > 5) { d.wild = 0; const p = finde(S, 'wild', d.id); if (p) { p.tat = 1; } sag(S, 'beruhigt', { x: d.x, y: d.y }); } }
    else { d.ruhigT = Math.max(0, (d.ruhigT || 0) - dt * 0.5); d.hopp -= dt; if (d.hopp <= 0) { d.hopp = 0.9 + rnd(S) * 0.8; const r = rnd(S), links = d.x > 0 ? r < 0.62 : r < 0.38; d.vx = (links ? -1 : 1) * (2.5 + rnd(S) * 2.5); d.vy = 7 + rnd(S) * 1.5; d.hoppN = 1; sag(S, 'hopp', { id: d.id, vx: d.vx, vy: d.vy, x: d.x, y: d.y }); } }
    d.spuck = (d.spuck || 1) - dt; if (d.spuck <= 0) { d.spuck = 0.8 + rnd(S) * 1.3; const r = rnd(S); neuDing(S, 'papier', d.x + 0.4, d.y + 0.6, { vx: (r - 0.4) * 7, vy: 5 + r * 3 }); sag(S, 'spuckt', { x: d.x, y: d.y }); }
}
export function traeger(d) { return Math.min(5, Math.ceil(d.groesse)); }
function paket(S, d, dt) {
    if (d.wo === 'meer') { return; }
    if (d.wo !== 'arm') { d.groesse = Math.min(5, d.groesse + dt * (d.hotfix ? 0.03 : 0.0145)); d.takt -= dt; }
    if (d.takt <= 0) {
        d.takt = 17 - d.groesse * 1.4; const w = rnd(S), q = idVon(S, 'paket', d.id, 'paket'), k = Math.floor(rnd(S) * 5); sag(S, 'paketWirkt', { x: d.x, y: d.y, k });
        if (k === 0) { verdrehe(S, w, q); } else if (k === 1) { const i = nimm([0, 1, 2], w, n => S.siegel[n]); if (i !== null) { S.siegel[i] = false; const s = H.SIEGEL[i]; problem(S, 'siegel', i, H.rx(s.r) + s.dx, H.ry(s.r) + s.dy, q); } }
        else if (k === 2) { const g = nimm(mitS, w, i => S.geraete[i].laeuft); if (g !== null) { haengeAuf(S, g, q); } } else if (k === 3) { const g = nimm(telefone, w, i => S.geraete[i].klingelt <= 0); if (g !== null) { klingle(S, g, q); } } else { sicherungRaus(S, Math.floor(w * 3), q); }
    }
}
function platzFrei(S, i) { return !S.dinge.some(d => d.typ === 'modul' && d.platz === i && d.wo === 'lose'); }
function steckEin(S, d, i) { const p = H.PLAETZE[i]; d.platz = i; d.wo = 'lose'; d.arm = -1; d.x = H.rx(p.r) + p.dx; d.y = H.ry(p.r) + p.dy; d.vx = d.vy = 0; sag(S, 'eingesteckt', { x: d.x, y: d.y, modul: 1 }); }

// Something is laid down, thrown or held at (x, y): does it belong there? Returns true when the thing has been used.
function benutze(S, d, x, y, loslassen) {
    if (d.typ === 'klebeband') {
        const l = S.lecks.find(q => nah(x, y, q.x, q.y, -2) < (loslassen ? 1.9 : 0.95));
        if (l) { const p = finde(S, 'leck', l.id); if (p) { p.tat = 1; } S.lecks.splice(S.lecks.indexOf(l), 1); S.zahl.klebeband++; S.arme.forEach(a => { if (a.art === 'leck' && a.ref === l.id) { fertig(S, a); } }); sag(S, 'geklebt', { x: l.x, y: l.y, i: l.i }); weg(S, d); return true; }
        const s = S.stelzen.findIndex((q, i) => !q.ok && abst(H.STELZEN[i].x, H.STELZEN[i].y, x, y) < 1.7);
        if (s >= 0) { const q = S.stelzen[s]; q.band++; S.zahl.klebeband++; sag(S, 'geklebt', { x: H.STELZEN[s].x, y: H.STELZEN[s].y, stelze: s }); if (q.band >= 2) { q.ok = true; const p = finde(S, 'stelze', s); if (p) { p.tat = 1; } S.arme.forEach(a => { if (a.art === 'stelze' && a.ref === s) { fertig(S, a); } }); } weg(S, d); return true; }
        if (loslassen) { const t = telefone.find(g => { const o = ort(g); return S.geraete[g].klingelt > 0 && abst(o.x, o.y, x, y) < 1; }); if (t !== undefined) { S.geraete[t].klingelt = 0; S.geraete[t].stumm = 80; const p = finde(S, 'telefon', t); if (p) { p.tat = 1; } const o = ort(t); sag(S, 'geklebt', { x: o.x, y: o.y, telefon: t }); weg(S, d); return true; } }
        const wd = S.dinge.find(q => q.typ === 'drucker' && q.wild > 0 && abst(q.x, q.y, x, y) < 1); if (wd) { wd.wild = 0; wd.band = 1; const p = finde(S, 'wild', wd.id); if (p) { p.tat = 1; } sag(S, 'geklebt', { x: wd.x, y: wd.y, drucker: 1 }); weg(S, d); return true; }
    }
    if (d.typ === 'modul' && !d.kaputt && (loslassen || d.weit)) {
        let b = -1, bd = loslassen ? 1.5 : 0.55; H.PLAETZE.forEach((p, i) => { const a = abst(H.rx(p.r) + p.dx, H.ry(p.r) + p.dy, x, y); if (a < bd && platzFrei(S, i)) { bd = a; b = i; } });
        if (b >= 0 && !d.brennt) { steckEin(S, d, b); return true; }
    }
    if (d.typ === 'tasse' && d.voll) {
        const w = S.wesen.find(q => (q.typ === 'knut' || q.typ === 'rosalie' || q.typ === 'wackel') && q.z !== 'getragen' && q.z !== 'meer' && anMensch(q, x, y) < (loslassen ? 1.4 : 0.6));
        if (w) { if (w.wunsch) { const p = finde(S, 'wunsch', w.typ); if (p) { p.tat = 1; } w.wunsch = null; } w.wach = 70; w.aerger = 0; S.zahl.kaffee++; sag(S, 'kaffee', { x: w.x, y: w.y + 1.6, wer: w.typ }); weg(S, d); return true; }
        const c = S.wesen[0]; if (loslassen && abst(c.x, c.y + 0.4, x, y) < 1.2) { sag(S, 'kaffee', { x: c.x, y: c.y + 1, wer: 'chef' }); unruhe(S, 45, 'kaffee'); weg(S, d); return true; }
    }
    if (d.typ === 'stempel') { const s = S.siegel.findIndex((q, i) => !q && nah(x, y, H.rx(H.SIEGEL[i].r) + H.SIEGEL[i].dx, H.ry(H.SIEGEL[i].r) + H.SIEGEL[i].dy, -2.34) < (loslassen ? 1.8 : 1.0)); if (s >= 0) { S.siegel[s] = true; const p = finde(S, 'siegel', s); if (p) { p.tat = 1; } S.arme.forEach(a => { if (a.art === 'siegel' && a.ref === s) { fertig(S, a); } }); sag(S, 'gestempelt', { x: H.rx(H.SIEGEL[s].r) + H.SIEGEL[s].dx, y: H.ry(H.SIEGEL[s].r) + H.SIEGEL[s].dy, i: s }); return false; } }
    if (d.typ === 'drucker' && loslassen && d.wild <= 0) { const g = H.GI.drucker, o = ort(g); if (abst(o.x, o.y - 0.3, x, y) < 1.4 && S.geraete[g].weg) { S.geraete[g].weg = 0; S.geraete[g].boot = 1; S.geraete[g].band = d.band; sag(S, 'eingesteckt', { x: o.x, y: o.y }); weg(S, d); return true; } }
    return false;
}
function weg(S, d) { const i = S.dinge.indexOf(d); if (i >= 0) { S.dinge.splice(i, 1); } S.arme.forEach(a => { if (a.art === 'ding' && a.ref === d.id) { fertig(S, a); } }); }

// ---------------------------------------------------------------- people and animals
function tempo(w) { return { knut: 1.5, rosalie: 1.7, wackel: 1.15, kater: w.z === 'flieht' ? 5 : 2.4, marder: w.angst > 0 ? 6 : 3.1, robo: 1.5, chef: 0.75 }[w.typ]; }
function gehe(S, w, dt) {                                    // true when there. People ride the lift, animals climb the shaft
    const e = Math.round(w.y / H.RH), v = tempo(w) * dt, tier = w.typ === 'kater' || w.typ === 'marder';
    if (w.imAufzug) { return false; }
    if (e === w.zielE && Math.abs(w.y - e * H.RH) < 0.05) { w.y = e * H.RH; const d = w.zielX - w.x; if (Math.abs(d) < 0.08) { return true; } w.blick = d > 0 ? 1 : -1; w.x += klemm(d, -v, v); return false; }
    if (Math.abs(w.x) > 0.12) { w.blick = w.x > 0 ? -1 : 1; w.x += klemm(-w.x, -v, v); return false; }
    if (tier) { w.y = hin(w.y, w.zielE * H.RH, v * 1.3); return false; }
    const A = S.aufzug, i = S.wesen.indexOf(w);
    if (A.gast < 0) { if (Math.abs(A.y - w.y) > 0.05) { if (hausStrom(S) && A.klemmt <= 0) { A.y = hin(A.y, w.y, 3.2 * dt); } else if (A.klemmt > 0) { A.y = w.y; } } else { A.gast = i; A.ziel = w.zielE; w.imAufzug = true; sag(S, 'aufzug', { i }); } }
    return false;
}
function hausStrom(S) { return S.haupt || S.kurbel > 0.2; }
function aufzug(S, dt) {
    const A = S.aufzug, gehalten = S.arme.some(a => a.z === 'greift' && a.art === 'aufzug');
    if (A.klemmt > 0 && A.gast < 0) { A.klemmt -= dt; }
    if (A.gast < 0) { return; }
    const w = S.wesen[A.gast]; if (!w || !w.imAufzug) { A.gast = -1; return; }
    if (!gehalten && A.klemmt <= 0) {
        if (hausStrom(S)) { A.y = hin(A.y, A.ziel * H.RH, 2 * dt); } else { A.klemmt = 60; }
        if (Math.abs(A.y - A.ziel * H.RH) < 0.01) { w.imAufzug = false; w.y = A.y; A.gast = -1; sag(S, 'pling', {}); }
    } else {
        if (A.klemmt > 0 && !finde(S, 'aufzug', 0)) { problem(S, 'aufzug', 0, 0, A.y + 1.4, hausStrom(S) ? 'zufall' : idVon(S, 'strom', 0, 'zufall')); if (!gehalten) { A.y += Math.abs(A.y / H.RH - Math.round(A.y / H.RH)) < 0.2 ? 1.2 : 0; } }
        const e = Math.round(A.y / H.RH);
        if (gehalten && Math.abs(A.y - e * H.RH) < 0.3) { A.warte += dt; if (A.warte > 0.35) { A.warte = 0; A.klemmt = 0; const p = finde(S, 'aufzug', 0); if (p) { p.tat = 1; } A.y = e * H.RH; w.imAufzug = false; w.y = A.y; w.x = 0.13; A.gast = -1; S.arme.forEach(a => { if (a.art === 'aufzug') { fertig(S, a); } }); sag(S, 'pling', {}); } } else { A.warte = 0; }
    }
    if (w.imAufzug) { w.y = A.y; w.x = 0; }
}
function schicke(w, r, dx) { w.zielE = H.RAEUME[r].e; w.zielX = H.rx(r) + dx; }
function wesen(S, dt) {
    aufzug(S, dt); S.schnurrt = 0;
    for (let i = S.wesen.length - 1; i >= 0; i--) {
        const w = S.wesen[i]; w.t -= dt;
        if (w.z === 'getragen') { if (w.imAufzug) { w.imAufzug = false; S.aufzug.gast = -1; } if (imMeer(w.x, w.y)) { if (w.typ === 'marder') { continue; } } continue; }
        if (w.z === 'faellt') {
            w.vy -= 20 * dt; w.x += w.vx * dt; w.y += w.vy * dt; if (H.raumBei(w.x, w.y + 0.3) >= 0) { w.vx *= 0.97; }
            const b = boden(w.x, w.y - w.vy * dt + 0.1);
            if (imMeer(w.x, w.y + 0.3)) { w.z = 'meer'; w.t = 5; w.y = H.MEER; sag(S, 'platsch', { x: w.x, y: H.MEER, typ: w.typ, wesen: 1 }); S.zahl.meer++; if (w.typ === 'marder') { raus(S, i, true); } continue; }
            if (w.y <= b && b > H.GRUND) { const v = -w.vy; w.y = b; w.vx = w.vy = 0; if (H.raumBei(w.x, w.y + 0.2) === H.SCHACHT) { w.x = w.x < 0 ? -1.5 : 1.5; } gelandet(S, w, v); }
            continue;
        }
        if (w.z === 'meer') { if (w.t <= 0) { w.z = 'geht'; w.x = H.LINKS + 0.5; w.y = 0; w.nass = 12; S.raeume[0].wasser = Math.min(1, S.raeume[0].wasser + 0.1); heimweg(w); if (w.typ === 'chef') { w.z = 'wandelt'; } } continue; }
        if (w.nass > 0) { w.nass -= dt; }
        ({ knut: mensch, rosalie: mensch, wackel: wache, kater, robo, marder, chef })[w.typ](S, w, dt, i);
    }
}
function heimweg(w) { if (w.typ === 'knut') { schicke(w, 4, -0.55); w.tun = 'arbeit'; } else if (w.typ === 'rosalie') { schicke(w, 6, 0.45); w.tun = 'arbeit'; } else if (w.typ === 'chef') { schicke(w, 9, 0); } else { schicke(w, 0, 0.5); w.tun = null; } }
function gelandet(S, w, v) {
    if (v > 7) { sag(S, 'plumps', { x: w.x, y: w.y, typ: w.typ }); }
    if (w.typ === 'knut' || w.typ === 'rosalie') { w.z = 'geht'; heimweg(w); w.t = 1.2; } else if (w.typ === 'wackel') { w.z = 'schreck'; w.t = 6; }
    else if (w.typ === 'kater') { w.z = 'steht'; w.t = 1.5; const c = S.wesen[0]; if (c.z === 'bett' && abst(w.x, w.y, c.x, H.ry(8)) < 2) { w.z = 'schnurrt'; w.t = 26; w.x = c.x + 0.9; sag(S, 'schnurren', {}); } }
    else if (w.typ === 'chef') { if (H.raumBei(w.x, w.y + 0.3) === 8 && Math.abs(w.x - H.rx(8) - H.BETT.dx) < 1.7) { insBett(S, w); } else { w.z = 'wandelt'; w.t = 2; w.zielE = Math.round(w.y / H.RH); unruhe(S, Math.max(0, v - 5) * 2.2, 'schlafwandeln'); } }
    else if (w.typ === 'robo') { w.z = 'steht'; w.t = 1; if (Math.abs(w.x - H.rx(1) - H.DOCK.dx) < 1.2 && w.y < 0.2) { w.z = 'laden'; w.x = H.rx(1) + H.DOCK.dx; } } else { w.z = 'sucht'; w.t = 0.3; }
}
function insBett(S, w) { w.z = 'bett'; w.x = H.rx(8) + H.BETT.dx; w.y = H.ry(8) + H.BETT.dy; const p = finde(S, 'schlafwandeln', 0); if (p) { p.tat = 1; } sag(S, 'zugedeckt', {}); }
function raus(S, i, tat) { const w = S.wesen[i], p = finde(S, 'marder', w.id); if (p && tat) { p.tat = 1; } S.wesen.splice(i, 1); S.arme.forEach(a => { if (a.art === 'wesen') { if (a.ref === i) { fertig(S, a); } else if (a.ref > i) { a.ref--; } } }); if (S.aufzug.gast === i) { S.aufzug.gast = -1; } else if (S.aufzug.gast > i) { S.aufzug.gast--; } }
function mensch(S, w, dt) {
    const g = w.typ === 'knut' ? H.GI.pcK : H.GI.pcR, G = H.GERAETE[g];
    if (w.wach > 0) { w.wach -= dt; }
    if (w.z === 'arbeit') {
        w.blick = w.typ === 'knut' ? 1 : -1; const r = G.r;
        if (S.raeume[r].feuer > 0.35 || S.raeume[r].wasser > 0.85) { w.z = 'geht'; schicke(w, 0, -1 + (w.typ === 'knut' ? 0 : 1.2)); w.tun = 'warten'; sag(S, 'schrei', { x: w.x, y: w.y, leise: 1, wer: w.typ }); return; }
        if (pcGeht(S, g)) { w.aerger = Math.max(0, w.aerger - dt); } else {
            w.aerger += dt * (w.wach > 0 ? 0.4 : 1);
            if (w.aerger > 12) { w.aerger = -8; const t = nimm([H.GI.telE, H.GI.telR, H.GI.telC], w.typ === 'knut' ? 0.1 : 0.4, k => S.geraete[k].klingelt <= 0 && !(S.geraete[k].stumm > 0)), falsch = S.pult[3] !== 3; if (t !== null) { klingle(S, falsch ? H.GI.telC : t, warum(S, g)); sag(S, 'beschwerde', { wer: w.typ }); } }
        }
        if (w.wunsch) { w.wunschT -= dt; if (w.wunschT <= 0) { w.wunsch = null; w.z = 'geht'; schicke(w, 7, 0.3); w.tun = 'waffel'; } }
        return;
    }
    if (w.z === 'geht') {
        if (w.t > 0 && !w.tun) { return; }
        if (gehe(S, w, dt)) {
            if (w.tun === 'waffel') { if (!S.dinge.some(d => d.typ === 'waffel' && d.wo !== 'meer')) { const d = neuDing(S, 'waffel', w.x + 0.5, w.y + 1.3, { an: true, ruht: 1 }); problem(S, 'ueberlast', d.id, d.x, d.y, w.typ); } w.wach = 40; heimweg(w); }
            else if (w.tun === 'warten') { w.z = 'wartet'; w.t = 8; } else if (w.tun === 'zurueck') { heimweg(w); } else { w.z = 'arbeit'; }
        }
        return;
    }
    if (w.z === 'wartet' && w.t <= 0) { const R = S.raeume[G.r]; if (R.feuer <= 0 && R.wasser < 0.6) { w.z = 'geht'; heimweg(w); } else { w.t = 4; } }
}
function wache(S, w, dt) {
    if (w.z === 'schreck') { if (w.t <= 0) { w.z = 'steht'; w.t = 1; w.ruhig = 9; } return; }
    if (w.ruhig > 0) { w.ruhig -= dt; }
    if (w.z === 'steht') { if (w.t <= 0) { const r = Math.floor(rnd(S) * 12); schicke(w, r === 8 ? 9 : r, (rnd(S) - 0.5) * 3); w.z = 'geht'; } }
    else if (gehe(S, w, dt)) { w.z = 'steht'; w.t = 2 + rnd(S) * 3; w.blick = rnd(S) < 0.5 ? 1 : -1; }
    // torch: a moving arm in the beam is seen, one that keeps still is a pot plant
    if (!(w.ruhig > 0) && !w.imAufzug) { const r = H.raumBei(w.x, w.y + 0.5); w.sieht = false;
        for (const a of S.arme) { if (a.z !== 'heim' && a.y > H.MEER && H.raumBei(a.x, a.y) === r && (a.x - w.x) * w.blick > -0.2 && Math.abs(a.x - w.x) < 5) { w.sieht = true; if (a.still < 0.35 && S.t > (w.gnade || 0)) { w.verdacht = (w.verdacht || 0) + dt; if (w.verdacht > 0.4) { w.verdacht = 0; w.z = 'schreck'; w.t = 7; S.zahl.schreck++; sag(S, 'schrei', { x: w.x, y: w.y, wer: 'wackel' }); unruhe(S, 7, 'schreck'); return; } return; } } }
        w.verdacht = Math.max(0, (w.verdacht || 0) - dt * 0.5);
    }
}
function kater(S, w, dt) {
    const r = H.raumBei(w.x, w.y + 0.3), c = S.wesen[0];
    if (r >= 0 && r < 12 && (S.raeume[r].wasser > 0.22 || S.raeume[r].feuer > 0.1) && w.z !== 'flieht') { w.z = 'flieht'; const z = nimm([11, 9, 7, 4, 1, 6], rnd(S), q => q !== r && S.raeume[q].wasser < 0.15 && S.raeume[q].feuer <= 0); schicke(w, z === null ? 11 : z, 0); sag(S, 'miau', { x: w.x, y: w.y, wuetend: 1 }); return; }
    if (w.z === 'schnurrt') { if (c.z === 'bett' && w.t > 0) { S.schnurrt = 1; return; } w.z = 'steht'; w.t = 1; }
    if (w.z === 'liegt') { if (w.tun === 'server') { S.dinge.forEach(d => { if (d.typ === 'modul' && d.platz >= 0 && d.wo === 'lose' && Math.abs(d.x - w.x) < 0.5 && Math.abs(d.y - w.y) < 3 && H.PLAETZE[d.platz].dy > 2) { d.warm = 1; } }); } if (w.t <= 0) { if (w.y % H.RH > 0.1) { w.y = Math.floor(w.y / H.RH) * H.RH; } w.z = 'steht'; w.t = 1; } return; }
    const m = S.wesen.find(q => q.typ === 'marder' && q.z !== 'getragen' && q.z !== 'faellt');
    if (m && w.z !== 'flieht') { w.z = 'jagt'; w.zielE = Math.round(m.y / H.RH); w.zielX = m.x; if (gehe(S, w, dt) || (Math.abs(m.y - w.y) < 0.5 && Math.abs(m.x - w.x) < 1.6)) { if (m.angst <= 0) { sag(S, 'miau', { x: w.x, y: w.y, wuetend: 1 }); } m.angst = 6; m.gejagt = 1; } return; }
    const licht = S.arme.find(a => a.z === 'greift' && a.art === 'leer' && a.y > 0 && Math.abs(a.y - w.y - 1) < 2.2 && H.raumBei(a.x, a.y) >= 0); if (licht && w.z !== 'flieht') { w.z = 'spielt'; w.zielE = Math.round(w.y / H.RH); w.zielX = klemm(licht.x, H.LINKS + 0.5, H.RECHTS - 0.5); gehe(S, w, dt); return; }
    if (w.z === 'spielt' || w.z === 'jagt') { w.z = 'steht'; w.t = 1; }
    if (w.z === 'steht') { if (w.t <= 0) { const k = rnd(S); w.z = 'geht'; if (k < 0.34) { w.tun = 'server'; const s = H.PLAETZE[Math.floor(rnd(S) * 4) * 3]; schicke(w, s.r, s.dx); } else if (k < 0.62) { w.tun = 'tastatur'; const g = rnd(S) < 0.5 ? 4 : 6; schicke(w, g, g === 4 ? 0.2 : -0.3); } else if (k < 0.8) { w.tun = 'schubsen'; schicke(w, [7, 9, 6][Math.floor(rnd(S) * 3)], 0.4); } else { w.tun = 'dösen'; schicke(w, 11, -0.8); } } return; }
    if (gehe(S, w, dt)) {
        if (w.z === 'flieht') { w.z = 'steht'; w.t = 3; return; }
        if (w.tun === 'server') { w.z = 'liegt'; w.y += 2.78; w.t = 11; } else if (w.tun === 'tastatur') { w.z = 'liegt'; w.y += 1.12; w.t = 7; haengeAuf(S, r === 4 ? H.GI.pcK : H.GI.pcR, 'kater'); sag(S, 'tippt', { x: w.x, y: w.y }); }
        else if (w.tun === 'schubsen') { const d = S.dinge.find(q => q.wo === 'lose' && q.ruht && !(q.platz >= 0) && Math.abs(q.x - w.x) < 2.6 && Math.abs(q.y - w.y - 1.2) < 1.2); if (d) { d.ruht = 0; d.vx = d.x > w.x ? 2 : -2; d.vy = 1; sag(S, 'geschubst', { id: d.id, x: d.x, y: d.y }); } w.z = 'liegt'; w.y += 1.12; w.t = 4; } else { w.z = 'liegt'; w.t = 9; }
    }
}
function robo(S, w, dt) {
    const r = H.raumBei(w.x, w.y + 0.3), R = r >= 0 && r < 12 ? S.raeume[r] : null;
    if (R && R.wasser > 0.05 && w.z !== 'laden') { R.wasser = Math.max(0, R.wasser - 0.045 * dt); w.wischt = 1; } else { w.wischt = 0; }
    if (w.z === 'laden') { w.akku = Math.min(1, w.akku + 0.05 * dt); if (w.akku >= 1 && w.t <= 0) { w.z = 'steht'; w.t = 1; } return; }
    w.akku -= dt / 55;
    if (w.akku < 0.22 && w.z !== 'klaut') {
        w.z = 'klaut'; w.ziel = nimm(mitP, rnd(S), g => S.geraete[g].p && H.RAEUME[H.GERAETE[g].r].e === Math.round(w.y / H.RH)); if (w.ziel === null) { schicke(w, 1, H.DOCK.dx); w.ziel = -1; } else { const d = dose(w.ziel, 'P'); w.zielE = Math.round(w.y / H.RH); w.zielX = d.x; }
    }
    if (w.z === 'steht') { if (w.t <= 0) { const e = Math.round(w.y / H.RH); let b = -1, bw = 0.12; for (let s = 0; s < 4; s++) { if (S.raeume[e * 4 + s].wasser > bw) { bw = S.raeume[e * 4 + s].wasser; b = e * 4 + s; } } if (b < 0) { b = Math.floor(rnd(S) * 12); } schicke(w, b, (rnd(S) - 0.5) * 3.5); w.z = 'geht'; } return; }
    if (gehe(S, w, dt)) {
        if (w.z === 'klaut') { if (w.ziel >= 0) { ziehStecker(S, w.ziel, 'P', 'robo'); sag(S, 'geklaut', { x: w.x, y: w.y }); } w.z = 'laden'; w.t = 9; } else { w.z = 'steht'; w.t = R && R.wasser > 0.05 ? 2 : 1.5; }
    }
}
function marder(S, w, dt, i) {
    // an arm close by scares it
    if (w.angst > 0) {
        w.angst -= dt; w.z = 'flieht'; w.zielE = Math.round(w.y / H.RH); w.zielX = w.x < 0 ? H.LINKS - 0.6 : H.RECHTS + 0.6;
        const v = tempo(w) * dt; w.y = w.zielE * H.RH; w.blick = w.zielX > w.x ? 1 : -1; w.x += w.blick * v;
        if (w.x < H.LINKS || w.x > H.RECHTS) { if (w.gejagt) { S.zahl.kater = (S.zahl.kater || 0) + 1; } sag(S, 'marderWeg', { x: w.x, y: w.y }); raus(S, i, true); } return;
    }
    if (w.z === 'flieht') { w.z = 'sucht'; }
    if (w.z === 'sucht') { if (w.t <= 0) { const g = nimm(mitP.filter(q => H.RAEUME[H.GERAETE[q].r].e >= 0), rnd(S), q => S.geraete[q].p && !S.geraete[q].weg); if (g === null) { w.angst = 6; return; } w.ziel = g; const d = dose(g, 'P'); w.zielE = H.RAEUME[H.GERAETE[g].r].e; w.zielX = d.x; w.z = 'geht'; } return; }
    if (w.z === 'nagt') { if (!S.geraete[w.ziel].p) { w.z = 'sucht'; w.t = 0.5; } else if (w.t <= 0) { ziehStecker(S, w.ziel, 'P', idVon(S, 'marder', w.id, 'marder'), 0.6); sag(S, 'genagt', { x: w.x, y: w.y }); w.z = 'sucht'; w.t = 2.5; w.satt = (w.satt || 0) + 1; if (w.satt >= 4) { w.angst = 6; } } return; }
    if (gehe(S, w, dt)) { w.z = 'nagt'; w.t = 3.2; }
}
function chef(S, w, dt) {
    if (w.z === 'bett') { return; }
    const r = H.raumBei(w.x, w.y + 0.3); if (r >= 0 && r < 12) { const R = S.raeume[r]; if (R.wasser > 0.2 || R.feuer > 0) { unruhe(S, 2.4 * dt, 'schlafwandeln', true); } }
    if (w.t > 0 && w.z === 'wandelt' && !gehe(S, w, dt)) { return; }
    if (w.z === 'wandelt') {
        if (gehe(S, w, dt)) {                                // switches things off, saves electricity
            const g = nimm(mitS, rnd(S), q => H.GERAETE[q].r === r && S.geraete[q].laeuft); if (g !== null) { ziehStecker(S, g, 'P', idVon(S, 'schlafwandeln', 0, 'chef')); sag(S, 'murmelt', { x: w.x, y: w.y }); }
            const z = Math.floor(rnd(S) * 12); schicke(w, z, (rnd(S) - 0.5) * 2); w.t = 1.5;
        }
    }
}

// ---------------------------------------------------------------- weather, lightning, leaning house
function wetter(S, dt) {
    let ziel = 0; S.stelzen.forEach((s, i) => { if (!s.ok) { const h = S.arme.some(a => a.z === 'greift' && a.art === 'stelze' && a.ref === i), k = (Math.abs(H.STELZEN[i].x) > 4 ? 5.5 : 3.2) * (h ? 0.1 : 1) * (s.band ? 0.55 : 1); ziel += H.STELZEN[i].x < 0 ? k : -k; } });
    if (S.wetter === 'sturm') { ziel += Math.sin(S.t * 0.37) * 0.9 + Math.sin(S.t * 0.91) * 0.5; }
    S.neigV += ((ziel - S.neigung) * 1.6 - S.neigV * 1.5) * dt; S.neigung = klemm(S.neigung + S.neigV * dt, -11, 11);
    if (S.blitz > 0) {
        S.blitz -= dt;
        if (S.blitz <= 0) {
            const a = S.arme.find(q => q.z === 'greift' && q.art === 'antenne');
            if (a) { a.feuchte = Math.max(0.15, a.feuchte - 0.45); S.kribbeln = 6; punkte(S, 150, H.ANTENNE.x, H.ANTENNE.y, 'blitz'); S.zahl.blitz = (S.zahl.blitz || 0) + 1; sag(S, 'blitz', { x: H.ANTENNE.x, y: H.ANTENNE.y, krake: a.i }); fertig(S, a); }
            else { const r = [8, 9, 10, 11, 4, 7][Math.floor(S.blitzW * 6) % 6]; sag(S, 'blitz', { x: H.rx(r), y: H.DACH, r }); unruhe(S, 4, 'blitz'); sicherungRaus(S, H.RAEUME[r].e, 'blitz'); if (r !== 8) { zuende(S, r, 0.22, 'blitz'); } }
        }
    }
    if (S.kribbeln > 0) { S.kribbeln -= dt; }
}

// ---------------------------------------------------------------- arms
export const AT = { leer: 1 };
/* A thing is touched where it is DRAWN. The rules know only x and y; whatever stands in front of or behind the plane of the rules
   (z = -1.2, camera 31 away at height 6.5, see buehne.js) looks shifted, in the outer rooms by half a unit. */
export const SICHT = { tiefe: null };                         // the stage says at which depth it draws a loose thing
export function schein(x, y, z) { if (z === undefined || (y < -0.5 && H.raumBei(x, y) < 12)) { return { x, y }; } const f = 32.2 / (31 - z); return { x: x * f, y: 6.5 + (y - 6.5) * f }; }
export function nah(x, y, zx, zy, z) { const p = schein(zx, zy, z); return Math.min(abst(x, y, zx, zy), abst(x, y, p.x, p.y)); }
const anMensch = (q, x, y) => nah(x, y, q.x, klemm(y, q.y + 0.3, q.y + 2.3), -0.5);
/* Where can this kind of thing go right now? Used by the hands (near is enough), by "tap the thing, tap the target" and by the rings on the screen. */
export function ziele(S, was, ref) {
    const l = [], P = (x, y, z, m) => l.push({ x, y, z, m: m || 0 });
    if (was === 'steckerP' || was === 'steckerN') { const o = dose(ref, was === 'steckerP' ? 'P' : 'N'); P(o.x, o.y, -2.36); }
    else if (was === 'klebeband') { S.lecks.forEach(q => P(q.x, q.y, -2)); S.stelzen.forEach((q, i) => { if (!q.ok) { P(H.STELZEN[i].x, H.STELZEN[i].y); } }); if (S.uplink) { P(H.rx(13) + H.UPLINK.dx, H.ry(13) + H.UPLINK.dy, -1.6); } }
    else if (was === 'stempel') { S.siegel.forEach((q, i) => { if (!q) { P(H.rx(H.SIEGEL[i].r) + H.SIEGEL[i].dx, H.ry(H.SIEGEL[i].r) + H.SIEGEL[i].dy, -2.34); } }); }
    else if (was === 'dongle' && H.DONGLE) { P(H.rx(1) + H.DONGLE.dx, H.ry(1) + H.DONGLE.dy, -1.2); }
    else if (was === 'loescher') { S.probleme.forEach(q => { if (q.typ === 'feuer') { P(q.x, q.y + 0.4, -0.6); } }); }
    else { const w = was === 'tasse' ? 'kaffee' : was; S.wesen.forEach(q => { if (q.wunsch === w && q.z !== 'getragen') { P(q.x, q.y + 1.1, -0.5, 1); } }); }
    return l;
}
function passt(S, d, x, y) { return ziele(S, d.typ).some(o => o.m ? anMensch({ x: o.x, y: o.y - 1.1 }, x, y) < 0.8 : nah(x, y, o.x, o.y, o.z) < 0.9); }
/* Everything a hand can take hold of near (x, y). prio moves the preferred things closer. */
export function suche(S, x, y, radius) {
    let best = null, wert = 1e9;
    function kand(art, ref, kx, ky, prio, rad, kz) { const d = nah(x, y, kx, ky, kz), m = radius + (rad || 0); if (d > m) { return; } const w = Math.max(0, d - (rad || 0) * 0.6) - prio * 0.42; if (w < wert) { wert = w; best = { art, ref, x: kx, y: ky }; } }
    const r = H.raumBei(x, y);
    S.geraete.forEach((g, i) => {
        const G = H.GERAETE[i]; if (g.weg) { return; }
        for (const n of [0, 1]) { if (n ? G.n && !g.n : G.p && !g.p) { const s = n ? 'steckerN' : 'steckerP', o = dose(i, n ? 'N' : 'P'); if (S.arme.some(a => a.z !== 'heim' && a.z !== 'zurueck' && a.art === s && a.ref === i)) { continue; } kand(s, i, n ? g.nx : g.px, n ? g.ny : g.py, 2.4, 0.25, -0.15); kand(s, i, o.x, o.y, 1.6, 0.2, -2.36); } }      // the empty socket fetches its plug, too
        const o = ort(i);
        if (G.typ === 'telefon') { kand('hoerer', i, o.x, o.y, g.klingelt > 0 ? 3 : -0.6, g.klingelt > 0 ? 0.5 : 0, -1.6); }
        else if (g.stau > 0) { kand('stau', i, o.x - 0.2, o.y + 0.1, 2.6, 0.5); }
        else if (G.schalter) { kand('schalter', i, o.x, o.y, g.haengt ? 2.8 : -0.9, g.haengt ? 0.6 : 0, -1.6); }
    });
    S.dinge.forEach(d => {
        if (d.wo === 'arm' && d.typ !== 'paket') { return; } const dz = SICHT.tiefe ? SICHT.tiefe(d.id) : undefined;
        if (d.typ === 'modul') { kand('ding', d.id, d.x, d.y, d.brennt ? 3 : d.hitze > 0.45 ? 2.6 : d.platz >= 0 ? -0.8 : 1.4, 0.2, dz); }
        else if (d.typ === 'papier') { kand('ding', d.id, d.x, d.y, -0.9, 0, dz); }
        else if (d.typ === 'fund') { kand('ding', d.id, d.x, d.y, S.gefunden.indexOf(d.fid) < 0 ? 0.4 : 0, 0, dz); }
        else { kand('ding', d.id, d.x, d.y, d.typ === 'drucker' || d.typ === 'paket' ? 2.2 : d.an || nuetzlich(S, d.id) ? 2.4 : 1.0, d.typ === 'paket' ? 0.6 + d.groesse * 0.2 : d.typ === 'drucker' ? 0.5 : 0.25, dz); }
    });
    S.wesen.forEach((w, i) => { if (w.z === 'getragen' || w.imAufzug) { return; } if (w.typ === 'chef' && w.z === 'bett') { kand('streicheln', 0, w.x - 0.6, w.y + 0.45, 0.8, 0.5); return; } kand('wesen', i, w.x, w.y + (w.typ === 'kater' || w.typ === 'marder' || w.typ === 'robo' ? 0.35 : 1.1), w.typ === 'marder' ? 2.6 : w.typ === 'chef' ? 2.6 : w.typ === 'kater' ? 1 : 0.2, 0.45, -0.3); });
    S.lecks.forEach(l => { if (!S.arme.some(a => a.z === 'greift' && a.art === 'leck' && a.ref === l.id)) { kand('leck', l.id, l.x, l.y, 2.5, 0.35); } });
    H.SICHERUNGEN.forEach((f, e) => kand('sicherung', e, H.rx(12) + f.dx, H.ry(12) + H.SICHERUNG_Y, S.fuse[e] ? -0.8 : 2.8, S.fuse[e] ? 0 : 0.35));
    kand('kurbel', 0, H.rx(12) + H.KURBEL.dx, H.ry(12) + H.KURBEL.dy, S.haupt ? -0.4 : 2.8, S.haupt ? 0 : 0.5);
    kand('nichtaus', 0, H.rx(12) + H.SCHALTER.dx, H.ry(12) + H.SCHALTER.dy, 0.6, 0.1);
    kand('spender', 0, H.rx(13) + H.SPENDER.dx, H.ry(13) + H.SPENDER.dy, 1.4, 0.4, -1.7);
    S.siegel.forEach((s, i) => { if (!s) { kand('siegel', i, H.rx(H.SIEGEL[i].r) + H.SIEGEL[i].dx, H.ry(H.SIEGEL[i].r) + H.SIEGEL[i].dy, 1.2, 0.2, -2.34); } });
    if (S.pult.some((v, i) => v !== i)) { H.PULT.dx.forEach((dx, i) => kand('pult', i, H.rx(10) + dx, H.ry(10) + H.PULT.oben, 1.6, 0.05)); }
    if (S.aufzug.gast >= 0 && S.aufzug.klemmt > 0) { kand('aufzug', 0, 0, S.aufzug.y + 1.5, 2.8, 0.7); }
    if (S.wetter === 'sturm' || S.blitz > 0) { kand('antenne', 0, H.ANTENNE.x, H.ANTENNE.y, S.blitz > 0 ? 3 : 0.5, 0.7); }
    S.stelzen.forEach((s, i) => { if (!s.ok && !S.arme.some(a => a.z === 'greift' && a.art === 'stelze' && a.ref === i)) { kand('stelze', i, H.STELZEN[i].x, H.STELZEN[i].y, 2.5, 0.8); } });
    H.FUNDE.forEach((f, i) => { if (f.fest && S.gefunden.indexOf(f.id) < 0) { const o = H.fundOrt(f); kand('fund', i, o.x, o.y, 0.1, 0); } });
    if (r >= 0 && r < 12) { const R = S.raeume[r]; if (R.feuer > 0 && y < H.ry(r) + 2.4) { const p = finde(S, 'feuer', r), fx = p ? p.x : x; if (Math.abs(fx - x) < 2 + R.feuer * 2) { kand('feuer', r, x, y, 0.9 - Math.min(1, Math.abs(fx - x) * 0.3), 0); } } if (R.wasser > 0.1 && y < H.ry(r) + 1.5) { kand('pfuetze', r, x, H.ry(r) + 0.15, -1.4, 0.8); } }
    return best;
}
/* A finger goes down. radius = how generous (small screens need more). Returns the number of the arm or -1. */
export function druecke(S, x, y, radius, schild) {
    if (S.ende) { return -1; }
    // an arm is already holding something that belongs exactly here: it comes
    const h = S.arme.find(a => { const d = a.z === 'greift' && !a.gezogen && a.fest && a.art === 'ding' && S.dinge.find(q => q.id === a.ref); return d && passt(S, d, x, y); });
    if (h) { h.gezogen = true; h.fest = false; h.wieder = 0; h.versatz = null; h.dreh = 0; h.weg = 0; h.bringt = 1; h.fx = h.lx = x; h.fy = h.ly = y; return h.i; }
    // an arm that holds on somewhere can be taken back: tap = let go, drag = pull it along
    let alt = null, ad = radius + 0.25; S.arme.forEach(a => { if (a.z === 'greift' && !a.gezogen) { const d = abst(a.x, a.y, x, y); if (d < ad) { ad = d; alt = a; } } });
    let z = suche(S, x, y, radius); const vs = schild && (!z || z.art === 'wesen' || z.art === 'fund' || z.art === 'streicheln' || z.art === 'pfuetze') ? vomSchild(S, schild) : null; if (vs) { z = vs; }
    if (!vs && alt && !(z && z.art === 'ding' && alt.art === 'ding' && (S.dinge.find(d => d.id === z.ref) || {}).typ === 'paket') && (!z || abst(z.x, z.y, x, y) > ad - 0.35 || (alt.art === z.art && ad < 0.55))) { alt.gezogen = true; alt.wieder = S.t; alt.fx = alt.x; alt.fy = alt.y; alt.lx = x; alt.ly = y; alt.versatz = [alt.x - x, alt.y - y]; alt.dreh = 0; return alt.i; }
    const t = z || { art: 'leer', ref: null, x, y };
    let b = null, bw = 1e9;
    S.arme.forEach(a => { if (a.z !== 'heim' && a.z !== 'zurueck') { return; } if (a.feuchte < 0.22) { return; } const w = Math.abs(H.ARM_X[a.i] - t.x) + (1 - a.feuchte) * 7 + (a.z === 'zurueck' ? Math.max(0, abst(a.x, a.y, t.x, t.y) - 6) * 0.2 : 1.5); if (w < bw) { bw = w; b = a; } });
    if (!b) { sag(S, 'keinarm', { x, y }); return -1; }
    b.z = 'hin'; b.art = t.art; b.ref = t.ref; b.fx = x; b.fy = y; b.lx = x; b.ly = y; b.gezogen = true; b.fest = false; b.seit = S.t; b.weg = 0; b.tipp = false; b.wieder = 0; b.versatz = null; b.dreh = 0; b.halt = 0; b.zx = t.x; b.zy = t.y; b.bringt = vs && vs.bringt ? 1 : 0; b.grob = radius;
    sag(S, 'streckt', { i: b.i, art: t.art }); return b.i;
}
/* Finger on a warning sign: the arm fetches what is missing and brings it to the finger. */
function vomSchild(S, p) {
    const aus = (art, ref, o) => ({ art, ref, x: o.x, y: o.y, bringt: 1 }), g = S.geraete[p.ref];
    if (p.typ === 'stecker' && !g.p) { return aus('steckerP', p.ref, { x: g.px, y: g.py }); } if (p.typ === 'netz' && !g.n) { return aus('steckerN', p.ref, { x: g.nx, y: g.ny }); }
    const was = p.typ === 'siegel' ? 'stempel' : p.typ === 'wunsch' ? ((S.wesen.find(w => w.typ === p.ref) || {}).wunsch || '').replace('kaffee', 'tasse') : ''; if (!was) { return null; }
    const d = S.dinge.filter(q => q.typ === was && q.wo === 'lose' && (was !== 'tasse' || q.voll)).sort((a, b) => abst(a.x, a.y, p.x, p.y) - abst(b.x, b.y, p.x, p.y))[0], i = [].concat(H.SPENDER).findIndex(q => q.typ === was);
    if (d) { return aus('ding', d.id, d); } if (i >= 0) { const q = H.SPENDER[i]; return aus('spender', i, { x: H.rx(q.r) + q.dx, y: H.ry(q.r) + q.dy }); } return null;
}
export function bewege(S, i, x, y) { const a = S.arme[i]; if (!a || !a.gezogen) { return; } const d = abst(a.lx, a.ly, x, y); a.weg += d; a.lx = x; a.ly = y; if (a.versatz) { if (a.weg > 0.3) { a.fx = x; a.fy = y; } } else { a.fx = x; a.fy = y; } }
/* The finger is lifted with a speed (units per second). */
export function lasse(S, i, vx, vy) {
    const a = S.arme[i]; if (!a || !a.gezogen) { return; }
    a.gezogen = false; const kurz = a.weg < 0.45;
    if (a.z === 'hin') { a.tipp = true; a.vlos = kurz ? null : [vx, vy]; return; }
    if (a.z !== 'greift') { return; }
    if (a.wieder && kurz) { a.wieder = 0; loslassen(S, a, 0, 0); return; }   // tapped a holding arm: let go
    a.wieder = 0; abgabe(S, a, kurz, vx, vy);
}
const BLEIBT = { leck: 1, stelze: 1, antenne: 1, kurbel: 1, siegel: 1, aufzug: 1, feuer: 1, pfuetze: 1, streicheln: 1, modulhalt: 1 };
function abgabe(S, a, kurz, vx, vy) {                        // finger up while the arm has something
    if ((a.art === 'steckerP' || a.art === 'steckerN') && (kurz || a.bringt)) { const o = dose(a.ref, a.art === 'steckerN' ? 'N' : 'P'); a.fest = true; a.fx = o.x; a.fy = o.y; return; }      // a tap on the plug is enough
    if (a.bringt && a.art === 'ding') { a.bringt = 0; a.fest = false; a.nachzug = 0.9; a.vlos = [0, 0]; return; }                       // on its way: it still finishes
    if (BLEIBT[a.art]) { if (a.art === 'aufzug' || !a.fort) { a.fest = true; return; } loslassen(S, a, 0, 0); return; }
    if (kurz && (a.art === 'ding' || a.art === 'wesen')) { const d = a.art === 'ding' ? S.dinge.find(q => q.id === a.ref) : null; if (d && d.typ === 'modul' && d.platz >= 0) { a.art = 'modulhalt'; a.fest = true; d.wo = 'lose'; d.arm = -1; return; } a.fest = true; a.fy = a.y + (a.art === 'ding' && d.typ === 'paket' ? 0 : 0.5); a.fx = a.x; S.zahl.gehalten++; return; }
    if (a.art === 'schalter' || a.art === 'hoerer') { a.fest = true; if (a.art === 'schalter' && kurz) { a.auto = 1; } else if (a.art === 'schalter') { loslassen(S, a, 0, 0); } return; }
    if (a.art === 'leer' && kurz) { a.fest = true; a.halt = -1.2; return; }
    loslassen(S, a, vx, vy);
}
export function fertig(S, a) { a.z = 'zurueck'; a.art = null; a.ref = null; a.gezogen = false; a.fest = false; a.auto = 0; a.fort = false; a.wieder = 0; a.nachzug = undefined; a.vlos = null; a.tippstau = undefined; }
function loslassen(S, a, vx, vy) {
    const v = Math.hypot(vx, vy), max = 26; if (v > max) { vx *= max / v; vy *= max / v; }
    if (a.art === 'ding') {
        const d = S.dinge.find(q => q.id === a.ref);
        if (d && d.typ === 'paket') { d.halter = d.halter.filter(q => q !== a.i); if (d.halter.length < traeger(d)) { d.wo = 'lose'; d.arm = -1; d.vx = klemm(vx, -9, 9); d.vy = klemm(vy, -9, 9); if (v > 5) { d.halter.forEach(q => fertig(S, S.arme[q])); d.halter = []; } } fertig(S, a); return; }
        if (d) { d.wo = 'lose'; d.arm = -1; fertig(S, a); if (!(d.typ === 'modul' || d.typ === 'drucker' ? [[a.x, a.y]] : [[a.x, a.y], [a.lx, a.ly], [a.x + vx * 0.1, a.y + vy * 0.1]]).some(q => benutze(S, d, q[0], q[1], true))) { const s = 1 / (0.75 + DINGE[d.typ].m * 0.3); d.vx = vx * s; d.vy = vy * s; if (v > 8) { S.zahl.geworfen++; sag(S, 'wurf', { x: d.x, y: d.y, v, typ: d.typ }); } else if (d.typ === 'loescher') { const k = H.HAKEN.findIndex(h => abst(H.rx(h.r) + h.dx, H.ry(h.r) + h.dy, d.x, d.y) < 0.8); if (k >= 0) { d.haken = k; d.x = H.rx(H.HAKEN[k].r) + H.HAKEN[k].dx; d.y = H.ry(H.HAKEN[k].r) + H.HAKEN[k].dy; } } sag(S, 'los', { id: d.id }); } return; }
    }
    if (a.art === 'wesen') { const w = S.wesen[a.ref]; if (w && w.z === 'getragen') { w.z = 'faellt'; w.vx = vx * 0.75; w.vy = vy * 0.75; if (v > 8) { S.zahl.geworfen++; sag(S, 'wurf', { x: w.x, y: w.y, v, typ: w.typ }); } } }
    if (a.art === 'steckerP' || a.art === 'steckerN') { const o = dose(a.ref, a.art === 'steckerN' ? 'N' : 'P'); if ([[a.x, a.y], [a.lx, a.ly], [a.x + vx * 0.1, a.y + vy * 0.1]].some(q => nah(q[0], q[1], o.x, o.y, -2.36) < Math.max(1.45, (a.grob || 0) * 1.1))) { steckRein(S, a, a.art === 'steckerN' ? 'N' : 'P'); return; } const g = S.geraete[a.ref], r = H.GERAETE[a.ref].r, x = klemm(a.x, H.rx(r) - 2.8, H.rx(r) + 2.8), y = H.ry(r) + 0.18; if (a.art === 'steckerP') { g.px = x; g.py = y; } else { g.nx = x; g.ny = y; } }
    if (a.art === 'schalter') { schalterLos(S, a); }
    fertig(S, a);
}
function schalterLos(S, a) {
    const g = S.geraete[a.ref], lang = g.aus >= 0.75; if (lang && g.haengt) { g.haengt = false; const p = finde(S, 'haenger', a.ref); if (p) { p.tat = 1; } S.zahl.neustart++; }
    if (g.aus > 0) { g.boot = 1.1; } g.aus = 0; sag(S, 'ein', { g: a.ref, lang });
}
function steckRein(S, a, art) { const g = S.geraete[a.ref], n = art === 'N'; if (n) { g.n = true; } else { g.p = true; } const p = finde(S, n ? 'netz' : 'stecker', a.ref); if (p) { p.tat = 1; } const d = dose(a.ref, art); sag(S, 'eingesteckt', { x: d.x, y: d.y, g: a.ref }); fertig(S, a); }
function greifAn(S, a) {                                     // the tip has arrived
    const o = zielOrt(S, a); a.z = 'greift'; a.seit = S.t; a.fort = false; a.auto = 0;
    if (a.art !== 'leer' && !o) { a.art = 'leer'; }
    switch (a.art) {
        case 'ding': {
            const d = S.dinge.find(q => q.id === a.ref);
            if (d.typ === 'paket') { if (d.halter.indexOf(a.i) < 0) { d.halter.push(a.i); } a.vx0 = klemm(a.x - d.x, -0.9, 0.9); a.vy0 = klemm(a.y - d.y, -0.7, 0.7); sag(S, 'gegriffen', { x: a.x, y: a.y, typ: 'paket', n: d.halter.length, noetig: traeger(d) }); break; }
            d.arm = a.i; if (!(d.typ === 'modul' && d.platz >= 0)) { d.wo = 'arm'; d.weit = 1; } else { d.weit = 0; }
            if (d.an) { d.an = false; const p = finde(S, 'ueberlast', d.id); if (p) { p.tat = 1; } }
            if (d.typ === 'fund') { fund(S, d.fid, d.x, d.y); }
            S.zahl.getragen++; sag(S, 'gegriffen', { x: a.x, y: a.y, typ: d.typ, heiss: d.hitze > 0.45 }); break;
        }
        case 'wesen': { const w = S.wesen[a.ref]; if (w.y % H.RH > 0.1) { w.y = a.y; } w.z = 'getragen'; w.vx = w.vy = 0; w.imAufzug = false; sag(S, 'gegriffen', { x: a.x, y: a.y, typ: w.typ, wesen: 1 }); break; }
        case 'spender': { const d = neuDing(S, 'klebeband', a.x, a.y, {}); d.wo = 'arm'; d.arm = a.i; a.art = 'ding'; a.ref = d.id; const l = S.dinge.filter(q => q.typ === 'klebeband' && q.wo === 'lose'); if (l.length > 4) { weg(S, l[0]); } sag(S, 'gegriffen', { x: a.x, y: a.y, typ: 'klebeband' }); break; }
        case 'schalter': { S.geraete[a.ref].aus = 0.01; sag(S, 'aus', { g: a.ref }); break; }
        case 'hoerer': { const g = S.geraete[a.ref]; if (g.klingelt > 0) { g.klingelt = 0; const p = finde(S, 'telefon', a.ref); if (p) { p.tat = 1; } S.zahl.hoerer++; } a.halt = 1.3; sag(S, 'abgehoben', { g: a.ref }); break; }
        case 'sicherung': {
            const e = a.ref; if (S.fuse[e]) { sicherungRaus(S, e, 'tilda'); } else { S.fuse[e] = true; S.fuseT[e] = S.t; const p = finde(S, 'sicherung', e); if (p) { p.tat = 1; } sag(S, 'sicherungRein', { e }); }
            a.halt = 0.35; break;
        }
        case 'nichtaus': a.halt = 0.7; nichtAusschalten(S); break;
        case 'fund': fund(S, H.FUNDE[a.ref].id, a.x, a.y); a.halt = 0.8; break;
        case 'leck': case 'stelze': case 'siegel': case 'antenne': case 'kurbel': case 'aufzug': S.zahl.gehalten++; sag(S, 'haelt', { art: a.art, x: a.x, y: a.y }); break;
        case 'feuer': sag(S, 'patscht', { x: a.x, y: a.y }); break;
        case 'streicheln': S.zahl.gestreichelt++; sag(S, 'streichelt', {}); break;
        case 'pult': a.von = a.ref; sag(S, 'gegriffen', { x: a.x, y: a.y, typ: 'pult' }); break;
    }
    if (a.tipp) { a.tipp = false; const v = a.vlos; if (v) { a.fort = false; if (a.art === 'ding' || a.art === 'wesen' || a.art === 'steckerP' || a.art === 'steckerN' || a.art === 'pult') { a.nachzug = 0.35; a.vlos = v; } else { abgabe(S, a, false, v[0], v[1]); } } else { abgabe(S, a, true, 0, 0); } }
}
function fund(S, id, x, y) { if (S.gefunden.indexOf(id) < 0) { S.gefunden.push(id); S.punkte += 100; sag(S, 'fund', { id, x, y }); } }
function nichtAusschalten(S) {
    S.schalterN = (S.schalterN || 0) + 1; const k = S.schalterN;
    if (S.modus === 'kampagne' && S.nacht === 6 && S.t > S.dauer * 0.86) { sag(S, 'nichtaus', { k: 'finale' }); beende(S, 'schalter'); return; }
    const was = k > 3 ? 'nichts' : ['disco', 'stille', 'kaffee', 'dunkel'][Math.floor(rnd(S) * 4)]; sag(S, 'nichtaus', { k: was });
    if (was === 'disco') { S.disco = 14; } else if (was === 'stille') { S.stille = 14; } else if (was === 'kaffee') { S.wesen.forEach(w => { if (w.wach !== undefined && w.typ !== 'kater') { w.wach = 60; } }); } else if (was === 'dunkel') { [0, 1, 2].forEach(e => sicherungRaus(S, e, 'tilda')); }
}
function zielOrt(S, a) {                                     // where is the thing this arm wants?
    switch (a.art) {
        case 'ding': { const d = S.dinge.find(q => q.id === a.ref); if (!d || (d.wo === 'arm' && d.arm !== a.i && d.typ !== 'paket')) { return null; } if (d.typ === 'paket') { return { x: d.x + klemm(a.fx - d.x, -0.8, 0.8), y: d.y + klemm(a.fy - d.y, -0.6, 0.6) }; } return d; }
        case 'wesen': { const w = S.wesen[a.ref]; return !w || w.z === 'getragen' || (w.typ === 'chef' && w.z === 'bett') ? null : { x: w.x, y: w.y + (w.typ === 'kater' || w.typ === 'marder' || w.typ === 'robo' ? 0.35 : 1.1) }; }
        case 'steckerP': { const g = S.geraete[a.ref]; return g.p ? null : { x: g.px, y: g.py }; }
        case 'steckerN': { const g = S.geraete[a.ref]; return g.n ? null : { x: g.nx, y: g.ny }; }
        case 'leck': { const l = S.lecks.find(q => q.id === a.ref); return l || null; }
        case 'aufzug': return { x: 0, y: S.aufzug.y + 1.5 };
        case 'leer': return { x: a.fx, y: a.fy };
        default: return { x: a.zx, y: a.zy };
    }
}
function arme(S, dt) {
    const T = STUFEN[S.stufe].trocken;
    for (const a of S.arme) {
        const ax = a.x, ay = a.y;
        if (a.z === 'hin') {
            const o = zielOrt(S, a); if (!o) { a.art = 'leer'; if (!a.gezogen) { fertig(S, a); } continue; }
            const d = abst(a.x, a.y, o.x, o.y), v = Math.min(d, (30 + d * 7) * dt); if (d > 0.001) { a.x += (o.x - a.x) / d * v; a.y += (o.y - a.y) / d * v; }
            if (abst(a.x, a.y, o.x, o.y) < 0.3) { a.x = o.x; a.y = o.y; greifAn(S, a); }
        } else if (a.z === 'greift') { haltArm(S, a, dt); }
        else if (a.z === 'zurueck' || a.z === 'schlapp') {
            const hx = H.ARM_X[a.i] * 1.15, hy = -3.4 - (a.i % 2) * 0.8, d = abst(a.x, a.y, hx, hy), v = (a.z === 'schlapp' ? 13 : 17) * dt; if (d <= v) { a.x = hx; a.y = hy; if (a.z === 'zurueck' || a.feuchte > 0.45) { a.z = 'heim'; } } else { a.x += (hx - a.x) / d * v; a.y += (hy - a.y) / d * v; }
        }
        a.still = abst(a.x, a.y, ax, ay) < 0.02 ? a.still + dt : 0;
        // moist or dry
        if (a.y < H.MEER && H.raumBei(a.x, a.y) < 0) { a.feuchte = Math.min(1, a.feuchte + 0.34 * dt); if (a.z === 'heim') { a.feuchte = Math.min(1, a.feuchte + 0.12 * dt); } }
        else if (a.z === 'greift' || a.z === 'hin') {
            const r = H.raumBei(a.x, a.y), R = r >= 0 && r < 14 ? S.raeume[r] : null; let q = 1 / 46; if (R && R.feuer > 0) { q += R.feuer * 0.06; } if (S.wetter === 'sturm' && r < 0) { q = -0.05; } if (R && R.sprinkler > 0) { q = -0.15; }
            if (a.art === 'ding') { const d = S.dinge.find(p => p.id === a.ref); if (d && d.typ === 'modul' && (d.brennt || d.hitze > 0.45)) { q += 0.07; } } if (a.art === 'modulhalt') { q += 0.07; }
            if (S.kribbeln > 0) { q *= 0.3; }
            a.feuchte = klemm(a.feuchte - q * T * dt, 0, 1);
            if (a.feuchte <= 0 && a.z === 'greift') { sag(S, 'rutschtab', { i: a.i, x: a.x, y: a.y }); loslassen(S, a, 0, 0); a.z = 'schlapp'; }
        }
        // marten and arms
        if (a.z === 'hin' && a.art === 'wesen') { const w = S.wesen[a.ref]; if (w && w.typ === 'marder' && w.z !== 'faellt' && abst(a.x, a.y, w.x, w.y) < 2.2) { w.t = Math.max(w.t, 0.2); } }
    }
}
function folge(a, dt, v, traege) { const d = abst(a.x, a.y, a.fx, a.fy), s = Math.min(d, (v + d * 9) * dt * traege); if (d > 0.0001) { a.x += (a.fx - a.x) / d * s; a.y += (a.fy - a.y) / d * s; } }
function nuetzlich(S, id) { const d = S.dinge.find(q => q.id === id); return !!d && d.wo === 'lose' && (!!d.an || d.wild > 0 || (d.typ !== 'modul' && ziele(S, d.typ).length > 0)); }
function haltArm(S, a, dt) {
    if (a.nachzug > 0) { a.nachzug -= dt; }
    switch (a.art) {
        case 'leer': folge(a, dt, 26, 1); if (!a.gezogen) { a.halt += dt; if (a.halt >= 0) { fertig(S, a); } } else { const z = suche(S, a.x, a.y, 0.35); if (z && (z.art === 'steckerP' || z.art === 'steckerN' || (z.art === 'hoerer' && S.geraete[z.ref].klingelt > 0) || (z.art === 'stau') || (z.art === 'spender' && ziele(S, ([].concat(H.SPENDER)[z.ref] || {}).typ).length) || (z.art === 'ding' && nuetzlich(S, z.ref)))) { a.art = z.art; a.ref = z.ref; a.zx = z.x; a.zy = z.y; a.weg = Math.max(a.weg, 0.3); greifAn(S, a); break; } if (z && z.art === 'fund') { a.ref = z.ref; fund(S, H.FUNDE[z.ref].id, a.x, a.y); } if (z && (z.art === 'feuer' || z.art === 'pfuetze' || z.art === 'leck')) { a.art = z.art; a.ref = z.ref; a.zx = z.x; a.zy = z.y; a.fort = false; if (z.art === 'leck') { sag(S, 'haelt', { art: 'leck', x: z.x, y: z.y }); } } } break;
        case 'ding': {
            const d = S.dinge.find(q => q.id === a.ref); if (!d) { fertig(S, a); return; }
            if (d.typ === 'paket') {
                const n = traeger(d);
                if (d.halter.length >= n) {
                    d.wo = 'arm'; if (a.gezogen || (!S.arme.some(q => q.gezogen && q.art === 'ding' && q.ref === d.id) && d.halter[0] === a.i)) { const zx = a.gezogen ? a.fx - a.vx0 : d.x, zy = a.gezogen ? a.fy - a.vy0 : d.y, e = abst(d.x, d.y, zx, zy), s = Math.min(e, (9 + e * 4) * dt); if (e > 0.001) { d.vx = (zx - d.x) / e * s / dt; d.vy = (zy - d.y) / e * s / dt; d.x += (zx - d.x) / e * s; d.y += (zy - d.y) / e * s; } }
                    if (imMeer(d.x, d.y)) { insMeer(S, d); d.halter.slice().forEach(q => fertig(S, S.arme[q])); d.halter = []; return; }
                } else if (d.wo === 'arm') { d.wo = 'lose'; }
                a.x = d.x + a.vx0; a.y = d.y + a.vy0; return;
            }
            const schwer = DINGE[d.typ].m;
            if (d.typ === 'modul' && d.platz >= 0) {         // still in its drawer: has to be pulled out
                if (abst(a.fx, a.fy, d.x, d.y) > 0.6) { d.platz = -1; d.wo = 'arm'; d.weit = 0; sag(S, 'gezogen', { x: d.x, y: d.y }); } else { a.x = d.x + (a.fx - d.x) * 0.3; a.y = d.y + (a.fy - d.y) * 0.3; return; }
                a.hx = d.x; a.hy = d.y;
            }
            folge(a, dt, 36 / (1 + schwer * 0.2), 1.15 / (1 + schwer * 0.12)); d.x = a.x; d.y = a.y; d.vx = d.vy = 0;
            if (d.weit === 0 && abst(a.x, a.y, a.hx, a.hy) > 1.6) { d.weit = 1; }
            if (d.typ === 'loescher' && d.voll > 0) { const r = H.raumBei(a.x, a.y); a.sprueht = 0; if (r >= 0 && r < 12 && S.raeume[r].feuer > 0) { a.sprueht = 1; d.voll = Math.max(0, d.voll - 0.13 * dt); S.raeume[r].feuer -= 0.34 * dt; const p = finde(S, 'feuer', r); if (p) { p.tat = 1; } if (S.raeume[r].feuer <= 0) { S.raeume[r].feuer = 0; S.zahl.feuer++; sag(S, 'geloescht', { r }); } } }
            if (!a.fest && (benutze(S, d, a.x, a.y, false) || (a.gezogen && abst(a.x, a.y, a.lx, a.ly) < 1.2 && benutze(S, d, a.lx, a.ly, false)))) { return; }
            if (a.nachzug !== undefined && a.nachzug <= 0 && !a.gezogen && a.vlos) { const v = a.vlos; a.vlos = null; a.nachzug = undefined; loslassen(S, a, v[0], v[1]); }
            break;
        }
        case 'wesen': {
            const w = S.wesen[a.ref]; if (!w) { fertig(S, a); return; } const vx = a.x, vy = a.y; folge(a, dt, 22, 0.8); w.x = a.x; w.y = a.y - (w.typ === 'kater' || w.typ === 'marder' || w.typ === 'robo' ? 0.35 : 1.1); w.strampelt = 1;
            if (w.typ === 'chef') { const v = abst(a.x, a.y, vx, vy) / dt; if (v > 10) { unruhe(S, (v - 10) * 0.9 * dt, 'schlafwandeln', true); } if (H.raumBei(w.x, w.y + 1) === 8 && abst(w.x, w.y, H.rx(8) + H.BETT.dx, H.ry(8) + H.BETT.dy) < 1.0) { insBett(S, w); fertig(S, a); return; } }
            if (imMeer(w.x, w.y + 0.6)) { if (w.typ === 'marder') { raus(S, a.ref, true); return; } loslassen(S, a, 0, -1); return; }
            if (w.typ === 'marder' && a.fest && S.t - a.seit > 9) { loslassen(S, a, 0, 0); return; }
            if (a.nachzug !== undefined && a.nachzug <= 0 && !a.gezogen && a.vlos) { const v = a.vlos; a.vlos = null; a.nachzug = undefined; loslassen(S, a, v[0], v[1]); } break;
        }
        case 'steckerP': case 'steckerN': {
            const n = a.art === 'steckerN', g = S.geraete[a.ref], d = dose(a.ref, n ? 'N' : 'P'); if (n ? g.n : g.p) { fertig(S, a); return; }
            folge(a, dt, 26, 1); const l = abst(a.x, a.y, d.x, d.y), max = 6.5; if (l > max) { a.x = d.x + (a.x - d.x) / l * max; a.y = d.y + (a.y - d.y) / l * max; }
            if (n) { g.nx = a.x; g.ny = a.y; } else { g.px = a.x; g.py = a.y; } if (l < 0.5 || ((a.fest || a.weg > 0.25 || a.bringt) && Math.min(nah(a.x, a.y, d.x, d.y, -2.36), a.gezogen ? nah(a.lx, a.ly, d.x, d.y, -2.36) + 0.3 : 9) < 0.8)) { steckRein(S, a, n ? 'N' : 'P'); return; }
            if (a.nachzug !== undefined && a.nachzug <= 0 && !a.gezogen) { a.nachzug = undefined; a.vlos = null; loslassen(S, a, 0, 0); } break;
        }
        case 'schalter': { const g = S.geraete[a.ref]; g.aus += dt; a.x = a.zx; a.y = a.zy; if (a.auto && g.aus > 0.95) { loslassen(S, a, 0, 0); } else if (!a.gezogen && !a.auto) { loslassen(S, a, 0, 0); } else if (g.aus > 0.75 && !a.fertigTon) { a.fertigTon = 1; sag(S, 'bereit', { g: a.ref }); } if (g.aus < 0.7) { a.fertigTon = 0; } break; }
        case 'hoerer': case 'sicherung': case 'nichtaus': case 'fund': a.halt -= dt; if (a.halt <= 0) { if (a.art === 'hoerer') { sag(S, 'hingelegt', { g: a.ref }); } fertig(S, a); } break;
        case 'stau': {
            const l0 = abst(a.fx, a.fy, a.zx, a.zy), z = Math.min(l0, 0.9 + Math.max(0, l0 - 0.9) * 0.55); if (l0 > 0.01) { const x = a.zx + (a.fx - a.zx) / l0 * z, y = a.zy + (a.fy - a.zy) / l0 * z; a.x += (x - a.x) * Math.min(1, 14 * dt); a.y += (y - a.y) * Math.min(1, 14 * dt); }
            const l = abst(a.x, a.y, a.zx, a.zy); a.zug = l; if (S.geraete[a.ref].stau <= 0) { fertig(S, a); return; }
            if (l > 1.75) { S.geraete[a.ref].stau = 0; const p = finde(S, 'stau', a.ref); if (p) { p.tat = 1; } for (let k = 0; k < 5; k++) { const r = rnd(S); neuDing(S, 'papier', a.x, a.y, { vx: (r - 0.5) * 8, vy: 3 + rnd(S) * 5 }); } sag(S, 'ratsch', { x: a.x, y: a.y }); fertig(S, a); return; }
            if (!a.gezogen && a.tippstau === undefined) { a.tippstau = 0; } if (!a.gezogen) { a.tippstau += dt; a.fx = a.zx - 3.4 * Math.min(1, a.tippstau); a.fy = a.zy + 0.8; if (a.tippstau > 3) { a.tippstau = undefined; fertig(S, a); } } else { a.tippstau = undefined; } break;
        }
        case 'leck': { const l = S.lecks.find(q => q.id === a.ref); if (!l) { fertig(S, a); return; } halteFest(S, a, l.x, l.y, 1.1); break; }
        case 'stelze': if (S.stelzen[a.ref].ok) { fertig(S, a); return; } halteFest(S, a, H.STELZEN[a.ref].x, H.STELZEN[a.ref].y, 1.6); break;
        case 'siegel': if (S.siegel[a.ref]) { fertig(S, a); return; } halteFest(S, a, a.zx, a.zy, 1.1); break;
        case 'antenne': halteFest(S, a, H.ANTENNE.x, H.ANTENNE.y, 1.6); break;
        case 'kurbel': { S.kurbel = Math.min(1.2, S.kurbel + 2.2 * dt); if (abst(a.fx, a.fy, a.zx, a.zy) > 2 && a.gezogen) { loslassen(S, a, 0, 0); return; } const w = S.t * 7; a.x = a.zx + Math.cos(w) * 0.42; a.y = a.zy + Math.sin(w) * 0.42; if (a.fest && S.haupt && S.t - a.seit > 2.5) { fertig(S, a); } break; }
        case 'aufzug': { if (S.aufzug.gast < 0) { fertig(S, a); return; } if (a.gezogen) { const z = klemm(a.fy - 1.5, 0, 2 * H.RH), y = S.aufzug.y; S.aufzug.y = y + klemm(z - y, -4 * dt, 4 * dt); } else { const e = Math.round(S.aufzug.y / H.RH); S.aufzug.y = hin(S.aufzug.y, e * H.RH, 1.2 * dt); } a.x = 0; a.y = S.aufzug.y + 1.5; break; }
        case 'feuer': { const R = S.raeume[a.ref]; if (R.feuer <= 0) { fertig(S, a); return; } if (a.gezogen) { folge(a, dt, 22, 1); if (H.raumBei(a.x, a.y) !== a.ref) { a.art = 'leer'; return; } } else { a.y = H.ry(a.ref) + 0.6 + Math.abs(Math.sin(S.t * 9)) * 0.5; a.still = 0; } R.feuer -= 0.075 * dt * (0.4 + a.feuchte); a.feuchte = Math.max(0, a.feuchte - 0.07 * dt); const p = finde(S, 'feuer', a.ref); if (p) { p.tat = 1; } if (R.feuer <= 0) { R.feuer = 0; S.zahl.feuer++; sag(S, 'geloescht', { r: a.ref }); fertig(S, a); } break; }
        case 'pfuetze': { const R = S.raeume[a.ref]; if (a.gezogen) { folge(a, dt, 22, 1); if (H.raumBei(a.x, a.y) !== a.ref) { a.art = 'leer'; return; } } else { a.y += (H.ry(a.ref) + 0.14 - a.y) * Math.min(1, 8 * dt); } const f = Math.min(R.wasser, 0.11 * dt); R.wasser -= f; a.feuchte = Math.min(1, a.feuchte + f * 2.2 + 0.05 * dt); a.schluerft = 1; const p = finde(S, 'wasser', a.ref); if (p) { p.tat = 1; } if (R.wasser <= 0.02) { R.wasser = 0; S.zahl.gewischt++; sag(S, 'aufgesaugt', { r: a.ref, x: a.x, y: a.y }); if (a.gezogen) { a.art = 'leer'; } else { fertig(S, a); } } break; }
        case 'streicheln': { if (S.wesen[0].z !== 'bett') { fertig(S, a); return; } halteFest(S, a, a.zx, a.zy, 1.3); a.x = a.zx + Math.sin(S.t * 3) * 0.22; if (S.streichel > 0) { S.streichel -= dt; unruhe(S, -3.1 * dt, null, true); } else if (!a.gezogen) { fertig(S, a); } break; }
        case 'modulhalt': { const d = S.dinge.find(q => q.id === a.ref); if (!d || d.platz < 0) { fertig(S, a); return; } if (a.gezogen && abst(a.fx, a.fy, d.x, d.y) > 0.6) { a.art = 'ding'; d.arm = a.i; return; } a.x = d.x; a.y = d.y; if (d.hitze <= 0.1) { d.drall = 0; const p = finde(S, 'hitze', d.id); if (p) { p.tat = 1; } if (!a.gezogen) { fertig(S, a); } } break; }
        case 'pult': {
            folge(a, dt, 26, 1); const y0 = H.ry(10) + H.PULT.oben; let z = -1; H.PULT.dx.forEach((dx, i) => { if (i !== a.von && abst(a.x, a.y, H.rx(10) + dx, y0) < 0.33) { z = i; } });
            if (z >= 0) { const q = S.pult[a.von]; S.pult[a.von] = S.pult[z]; S.pult[z] = q; const ok = S.pult.every((v, i) => v === i); if (ok) { const p = finde(S, 'namen', 0); if (p) { p.tat = 1; } } sag(S, 'umgesteckt', { x: a.x, y: a.y, ok, gut: S.pult[z] === z }); fertig(S, a); return; }
            if (abst(a.x, a.y, a.zx, a.zy) > 4) { fertig(S, a); return; } if (!a.gezogen && !(a.nachzug > 0)) { fertig(S, a); } break;
        }
    }
    if (a.art !== 'streicheln' && S.streichel < 8) { S.streichel = Math.min(8, S.streichel + 0.02 * dt); }
}
function halteFest(S, a, x, y, reiss) {                      // a holding arm can be torn off by dragging
    if (a.gezogen && abst(a.fx, a.fy, x, y) > reiss) { a.art = 'leer'; a.ref = null; a.fort = true; return; }
    a.x = x; a.y = y;
}

// ---------------------------------------------------------------- after the night
export function bilanz(S) {
    const verf = S.verfZeit ? S.verfSumme / S.verfZeit : 1, ok = S.ende && S.ende.art !== 'wach', ruhe = Math.round(100 - S.maxUnruhe), bonus = ok ? ruhe * 10 + Math.round(verf * 1000) : 0;
    let sterne = 0; if (ok) { sterne = 1; if (S.maxUnruhe < 72 && verf > 0.84) { sterne = 2; } if (S.maxUnruhe < 48 && verf > 0.89) { sterne = 3; } }
    return { ok, art: S.ende ? S.ende.art : null, verf, ruhe, bonus, punkte: S.punkte + bonus, sterne, kette: laengsteKette(S), geloest: S.geloest, zeit: S.t };
}
export function laengsteKette(S) {                           // follow the causes back, keep the longest story
    const nach = {}; S.akte.forEach(a => { nach[a.id] = a; }); let best = [];
    S.akte.forEach(a => { const k = []; let p = a, n = 0; while (p && n++ < 20) { k.unshift({ typ: p.typ, r: p.r, t: p.t }); if (typeof p.ursache === 'number') { p = nach[p.ursache]; } else { if (p.ursache !== 'zufall') { k.unshift({ wer: p.ursache, t: p.t }); } p = null; } } if (k.length > best.length) { best = k; } });
    return best;
}
export { NAECHTE };
