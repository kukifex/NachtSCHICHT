/* The seven nights, the endless mode and the night of the day: which events, how dense, what climax.
   A night is planned completely at its start from the seed: the same seed gives the same events at the same times. */
import { SPALTE } from './haus.js';

export function wuerfel(seed) {                              // mulberry32, own stream
    let s = seed | 0;
    return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function saat(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 16777619); } return h | 0; }

/* wellen: [from, to, number of events] as share of the night; typen: weights; skript: fixed moments [share, type, choice 0..1] */
export const NAECHTE = [
    {
        tag: 'Montag', titel: 'Einarbeitung', dauer: 330, wetter: 'klar', gaeste: ['knut', 'rosalie'],
        typen: { steckerP: 5, steckerN: 3, haenger: 5, telefon: 4, leck: 4, stau: 3 },
        wellen: [[0.135, 0.4, 12], [0.48, 0.7, 12], [0.76, 0.93, 7]],
        skript: [[0.007, 'steckerP', 0.2, 'pcK'], [0.027, 'haenger', 0.9, 'pcR'], [0.045, 'telefon', 0.1, 'telE'], [0.062, 'steckerN', 0.8], [0.08, 'leck', 0.31], [0.105, 'stau', 0], [0.12, 'haenger', 0.5], [0.75, 'wild', 0]]
    }, {
        tag: 'Dienstag', titel: 'Durst', dauer: 360, wetter: 'klar', gaeste: ['knut', 'rosalie'],
        typen: { steckerP: 3, steckerN: 2, haenger: 3, telefon: 2, leck: 5, hitze: 6, stau: 2, feuer: 1 },
        wellen: [[0.1, 0.34, 11], [0.42, 0.62, 12], [0.8, 0.92, 6]],
        skript: [[0.007, 'hitze', 0.1], [0.03, 'steckerP', 0.7], [0.05, 'hitze', 0.6], [0.07, 'leck', 0.05], [0.085, 'haenger', 0.3], [0.4, 'pumpe', 0], [0.72, 'rohrbruch', 0.4]]
    }, {
        tag: 'Mittwoch', titel: 'Kater', dauer: 380, wetter: 'nebel', gaeste: ['knut', 'rosalie', 'kater', 'robo'],
        typen: { steckerP: 2, haenger: 2, telefon: 2, leck: 3, hitze: 3, marder: 4, kaffee: 4, stau: 1 },
        wellen: [[0.095, 0.34, 11], [0.42, 0.64, 13], [0.8, 0.92, 5]],
        skript: [[0.005, 'katzenmusik', 0], [0.012, 'kaffee', 0], [0.035, 'marder', 0.3], [0.06, 'leck', 0.5], [0.08, 'steckerP', 0.4], [0.72, 'marderfamilie', 0.5]]
    }, {
        tag: 'Donnerstag', titel: 'Rundgang', dauer: 390, wetter: 'nebel', gaeste: ['knut', 'rosalie', 'kater', 'robo', 'wackel'],
        typen: { steckerP: 3, steckerN: 2, haenger: 3, telefon: 2, leck: 3, hitze: 3, marder: 2, kaffee: 2, heizer: 4, sicherung: 2 },
        wellen: [[0.1, 0.32, 10], [0.42, 0.63, 13], [0.8, 0.92, 7]],
        skript: [[0.006, 'heizer', 0.1], [0.03, 'haenger', 0.9], [0.055, 'telefon', 0.3], [0.075, 'heizer', 0.6], [0.7, 'stromausfall', 0]]
    }, {
        tag: 'Freitag', titel: 'Nur eine kleine Änderung', dauer: 410, wetter: 'klar', gaeste: ['knut', 'rosalie', 'kater', 'robo'],
        typen: { steckerP: 2, haenger: 3, telefon: 3, leck: 3, hitze: 3, marder: 2, kaffee: 2, heizer: 2, siegel: 4, namen: 4, stau: 2 },
        wellen: [[0.095, 0.34, 11], [0.42, 0.64, 14], [0.78, 0.93, 9]],
        skript: [[0.008, 'paket', 0], [0.03, 'namen', 0.2], [0.055, 'siegel', 0.4], [0.075, 'haenger', 0.1], [0.7, 'hotfix', 0]]
    }, {
        tag: 'Samstag', titel: 'Windstärke 11', dauer: 420, wetter: 'sturm', gaeste: ['knut', 'kater', 'robo', 'wackel'],
        typen: { steckerP: 3, haenger: 2, telefon: 1, leck: 6, hitze: 3, marder: 2, heizer: 1, blitz: 6, aufzug: 3, feuer: 1 },
        wellen: [[0.1, 0.32, 11], [0.42, 0.64, 14], [0.8, 0.93, 8]],
        skript: [[0.006, 'blitz', 0.3], [0.03, 'leck', 0.8], [0.05, 'steckerP', 0.6], [0.07, 'aufzug', 0], [0.38, 'stelze', 0.1], [0.7, 'stelze', 0.9], [0.73, 'stelze', 0.4], [0.76, 'stelze', 0.05], [0.8, 'stelze', 0.65]]
    }, {
        tag: 'Sonntag', titel: 'Wartungsfenster', dauer: 450, wetter: 'nebel', gaeste: ['knut', 'rosalie', 'kater', 'robo', 'wackel'],
        typen: { steckerP: 2, steckerN: 2, haenger: 3, telefon: 2, leck: 4, hitze: 4, marder: 3, kaffee: 1, heizer: 2, siegel: 2, namen: 2, blitz: 1, aufzug: 1, stau: 1 },
        wellen: [[0.11, 0.33, 12], [0.42, 0.62, 14], [0.74, 0.92, 13]],
        skript: [[0.008, 'haenger', 0.4], [0.025, 'leck', 0.2], [0.05, 'schlafwandeln', 0.3], [0.08, 'marder', 0.6], [0.38, 'schlafwandeln', 0.6], [0.67, 'stelze', 0.05], [0.7, 'wild', 0], [0.76, 'schlafwandeln', 0.8]]
    }
];
const FUELLE = [1.05, 1.3, 1.4, 1.4, 1.35, 1.25, 1.2];          // events per wave, set with the playing machine
export const ALLE = { steckerP: 3, steckerN: 2, haenger: 3, telefon: 2, leck: 4, hitze: 4, stau: 2, feuer: 1, marder: 3, kaffee: 2, heizer: 2, siegel: 2, namen: 2, blitz: 2, aufzug: 1, stelze: 1, sicherung: 1 };
const HOEHEPUNKTE = ['wild', 'rohrbruch', 'marderfamilie', 'stromausfall', 'paket', 'schlafwandeln'];

export function waehle(typen, z) { let s = 0; for (const k in typen) { s += typen[k]; } z *= s; for (const k in typen) { z -= typen[k]; if (z <= 0) { return k; } } return Object.keys(typen)[0]; }

export function plane(opt, dichte) {
    const w = wuerfel(opt.seed), plan = [], N = opt.modus === 'kampagne' ? NAECHTE[opt.nacht] : null;
    if (N) {
        N.skript.forEach(s => plan.push({ t: s[0] * N.dauer, typ: s[1], w: s[2], ziel: s[3] || null }));
        N.wellen.forEach(([a, b, n]) => {
            n = Math.round(n * dichte * FUELLE[opt.nacht]);
            for (let i = 0; i < n; i++) { plan.push({ t: (a + (b - a) * (i + 0.15 + 0.7 * w()) / n) * N.dauer, typ: waehle(N.typen, w()), w: w(), ziel: null }); }
        });
        plan.sort((a, b) => a.t - b.t);
        return { plan, dauer: N.dauer, wetter: N.wetter, gaeste: N.gaeste.slice(), wellen: N.wellen.map(q => [q[0] * N.dauer, q[1] * N.dauer]), typen: N.typen };
    }
    if (opt.modus === 'tag') {
        const dauer = 400, wetter = ['klar', 'nebel', 'sturm'][Math.floor(w() * 3)], n = Math.round(52 * dichte), h = HOEHEPUNKTE[Math.floor(w() * HOEHEPUNKTE.length)];
        let h2 = HOEHEPUNKTE[Math.floor(w() * HOEHEPUNKTE.length)]; if (h2 === h) { h2 = 'hotfix'; }
        [[0.02, 0.32, 0.32], [0.4, 0.62, 0.38], [0.72, 0.93, 0.3]].forEach(([a, b, teil]) => { const m = Math.round(n * teil); for (let i = 0; i < m; i++) { plan.push({ t: (a + (b - a) * (i + 0.15 + 0.7 * w()) / m) * dauer, typ: waehle(ALLE, w()), w: w(), ziel: null }); } });
        plan.push({ t: 0.37 * dauer, typ: h2, w: w(), ziel: null }, { t: 0.7 * dauer, typ: h, w: w(), ziel: null });
        plan.sort((a, b) => a.t - b.t);
        return { plan, dauer, wetter, gaeste: ['knut', 'rosalie', 'kater', 'robo', 'wackel'], wellen: [[0.02 * dauer, 0.32 * dauer], [0.4 * dauer, 0.62 * dauer], [0.72 * dauer, 0.93 * dauer]], typen: ALLE };
    }
    // endless: waves get denser for ever, a breather after each; planned for 40 minutes, nobody gets there
    let t = 5, k = 0; const wellen = [];
    while (t < 2400) {
        const m = Math.round((8 + k * 2.6) * dichte), lang = 48; wellen.push([t, t + lang]);
        for (let i = 0; i < m; i++) { plan.push({ t: t + lang * (i + 0.15 + 0.7 * w()) / m, typ: waehle(ALLE, w()), w: w(), ziel: null }); }
        t += lang; if (k % 2 === 1) { plan.push({ t: t, typ: HOEHEPUNKTE[Math.floor(w() * HOEHEPUNKTE.length)], w: w(), ziel: null }); t += 14; }
        t += 11; k++;
    }
    plan.sort((a, b) => a.t - b.t);
    return { plan, dauer: 1e9, wetter: ['klar', 'nebel', 'sturm'][Math.floor(w() * 3)], gaeste: ['knut', 'rosalie', 'kater', 'robo', 'wackel'], wellen, typen: ALLE };
}
export const TAKT_ENDLOS = 420;           // seconds until the clock of the endless mode shows the next morning
export { SPALTE };
