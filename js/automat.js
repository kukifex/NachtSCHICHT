/* The playing machine: works the night with the same hands as a person (press, move, let go), at a chosen skill.
   Used by the tests (hundreds of nights without a picture) and by the quiet scene behind the start screen. */
import * as H from './haus.js';
import * as R from './regeln.js';

const VORRANG = { feuer: 9, strom: 8.5, telefon: 8, paket: 5, wild: 7, hitze: 7, sicherung: 6.5, stelze: 6.8, schlafwandeln: 7.5, aufzug: 5, marder: 5.5, ueberlast: 6, leck: 5, haenger: 4.5, namen: 4.6, siegel: 4.2, stecker: 4, netz: 4, stau: 4.4, wunsch: 3, wasser: 2.5 };

export function neuerAutomat(S, k) {
    k = Object.assign({ haende: 2, reaktion: 0.9, tempo: 16, patzer: 0.05, seed: 1 }, k);
    let z = k.seed; const wurf = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    const haende = []; for (let i = 0; i < k.haende; i++) { haende.push({ gen: null, warte: wurf() * k.reaktion, arm: -1, x: 0, y: 0, p: null }); }
    const inArbeit = p => haende.some(h => h.p && h.p.typ === p.typ && h.p.ref === p.ref);
    const ort = g => { const G = H.GERAETE[g]; return { x: H.rx(G.r) + G.dx, y: H.ry(G.r) + G.dy }; };
    const ding = id => S.dinge.find(d => d.id === id);
    function* zieh(h, x, y, v) { let d; while ((d = Math.hypot(x - h.x, y - h.y)) > 0.05) { const s = Math.min(d, (v || k.tempo) * R.DT); h.x += (x - h.x) / d * s; h.y += (y - h.y) / d * s; R.bewege(S, h.arm, h.x, h.y); yield 0; } }
    function* greif(h, x, y) { h.x = x + (wurf() - 0.5) * k.patzer * 4; h.y = y + (wurf() - 0.5) * k.patzer * 4; h.arm = R.druecke(S, h.x, h.y, 0.55); if (h.arm < 0) { return false; } let n = 0; while (S.arme[h.arm].z === 'hin' && n++ < 60) { yield 0; } return S.arme[h.arm].z === 'greift'; }
    function* tipp(h, x, y) { h.x = x + (wurf() - 0.5) * k.patzer * 3; h.y = y + (wurf() - 0.5) * k.patzer * 3; h.arm = R.druecke(S, h.x, h.y, 0.55); if (h.arm < 0) { return; } yield 0.08; R.lasse(S, h.arm, 0, 0); }
    function los(h, vx, vy) { if (h.arm >= 0) { R.lasse(S, h.arm, vx || 0, vy || 0); h.arm = -1; } }
    function* band(h, x, y) { if (yield* greif(h, H.rx(13) + H.SPENDER.dx, H.ry(13) + H.SPENDER.dy)) { yield* zieh(h, x, y); } los(h); }
    function* insMeer(h) { const s = h.x < 0 ? -1 : 1, x = Math.abs(h.x) > 7 ? s * 15 : s * 5.5; yield* zieh(h, x, h.y > 0 ? 1 : h.y); yield* zieh(h, x, -2); los(h, 0, -3); }
    function* tu(h, p) {
        switch (p.typ) {
            case 'stecker': case 'netz': { const g = S.geraete[p.ref], n = p.typ === 'netz', d = R.dose(p.ref, n ? 'N' : 'P'); if (yield* greif(h, n ? g.nx : g.px, n ? g.ny : g.py)) { yield* zieh(h, d.x, d.y); yield 0.1; } los(h); break; }
            case 'haenger': case 'telefon': { const o = ort(p.ref); yield* tipp(h, o.x, o.y); yield 1.2; break; }
            case 'leck': { const l = S.lecks.find(q => q.id === p.ref); if (!l) { return; } if (!l.zu) { yield* tipp(h, l.x, l.y); yield 0.3; } yield* band(h, l.x, l.y); break; }
            case 'wasser': yield* tipp(h, H.rx(p.ref) + (wurf() - 0.5) * 2, H.ry(p.ref) + 0.2); yield 1; break;
            case 'hitze': {
                const d = ding(p.ref); if (!d) { return; }
                if (yield* greif(h, d.x, d.y)) { yield* zieh(h, d.x, d.y - 1.5); yield* zieh(h, 5.5 * (d.x < 0 ? -1 : 1), -1.8); yield 0.35; let b = -1, bd = 99; H.PLAETZE.forEach((q, i) => { if (S.dinge.some(e => e.typ === 'modul' && e.platz === i)) { return; } const a = Math.abs(H.rx(q.r) + q.dx - h.x) + q.dy; if (a < bd) { bd = a; b = i; } }); if (b >= 0) { const q = H.PLAETZE[b]; yield* zieh(h, H.rx(q.r) + q.dx, H.ry(q.r) + q.dy); } } los(h); break;
            }
            case 'feuer': {
                const l = S.dinge.filter(d => d.typ === 'loescher' && d.wo === 'lose' && d.voll > 0.3).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
                if (l && (yield* greif(h, l.x, l.y))) { yield* zieh(h, p.x, p.y + 0.8); let n = 0; while (S.raeume[p.ref].feuer > 0 && n++ < 200 && l.voll > 0) { yield 0; } los(h); } else { los(h); yield* tipp(h, p.x, p.y); yield 0.5; } break;
            }
            case 'stau': { const o = ort(p.ref); if (yield* greif(h, o.x - 0.2, o.y + 0.1)) { yield* zieh(h, o.x - 4, o.y + 1); yield 0.3; } los(h); break; }
            case 'wild': case 'ueberlast': { const d = ding(p.ref); if (d && (yield* greif(h, d.x, d.y))) { yield* insMeer(h); } los(h); break; }
            case 'sicherung': {
                const e = p.ref; for (let s = 0; s < 4; s++) { if (S.raeume[e * 4 + s].wasser > 0.35) { yield* tipp(h, H.rx(e * 4 + s), H.ry(e * 4 + s) + 0.2); yield 1.5; return; } }
                const o = S.dinge.find(d => d.an && Math.floor(d.y / H.RH) === e); if (o) { yield* tu(h, { typ: 'ueberlast', ref: o.id }); } yield* tipp(h, H.rx(12) + H.SICHERUNGEN[e].dx, H.ry(12) + H.SICHERUNG_Y); break;
            }
            case 'marder': { const w = S.wesen.find(q => q.id === p.ref); if (w && (yield* greif(h, w.x, w.y + 0.35))) { const s = h.x < 0 ? -1 : 1; yield* zieh(h, s * 14.5, h.y + 0.5); los(h, s * 12, 3); } los(h); break; }
            case 'siegel': { const d = S.dinge.find(q => q.typ === 'stempel' && q.wo !== 'arm'); if (d && (yield* greif(h, d.x, d.y))) { const q = H.SIEGEL[p.ref]; yield* zieh(h, H.rx(q.r) + q.dx, H.ry(q.r) + q.dy); yield 0.1; yield* zieh(h, h.x, h.y - 1.6); } los(h); break; }
            case 'namen': { const i = S.pult.findIndex((v, n) => v !== n); if (i < 0) { return; } const j = S.pult.indexOf(i), y = H.ry(10) + H.PULT.oben; if (yield* greif(h, H.rx(10) + H.PULT.dx[j], y)) { yield* zieh(h, h.x, y - 0.7); yield* zieh(h, H.rx(10) + H.PULT.dx[i], y - 0.7); yield* zieh(h, H.rx(10) + H.PULT.dx[i], y, 6); } los(h); break; }
            case 'aufzug': { const y = S.aufzug.y; if (yield* greif(h, 0, y + 1.5)) { const e = Math.round(y / H.RH); yield* zieh(h, 0, e * H.RH + 1.5, 5); let n = 0; while (S.aufzug.gast >= 0 && n++ < 90) { yield 0; } } los(h); break; }
            case 'stelze': { const q = H.STELZEN[p.ref]; if (!S.arme.some(a => a.art === 'stelze' && a.ref === p.ref)) { yield* tipp(h, q.x, q.y); yield 0.3; } yield* band(h, q.x, q.y); break; }
            case 'schlafwandeln': { const c = S.wesen[0]; if (yield* greif(h, c.x, c.y + 1.1)) { yield* zieh(h, H.rx(8) + H.BETT.dx, H.ry(8) + H.BETT.dy + 1.1, 8); yield 0.4; } los(h); break; }
            case 'strom': yield* tipp(h, H.rx(12) + H.KURBEL.dx, H.ry(12) + H.KURBEL.dy); yield 3; break;
            case 'wunsch': { const w = S.wesen.find(q => q.typ === p.ref), t = S.dinge.find(d => d.typ === 'tasse' && d.voll && d.wo === 'lose'); if (!t) { yield 2; return; } if (yield* greif(h, t.x, t.y)) { yield* zieh(h, w.x, w.y + 1.2); } los(h); break; }
            case 'paket': { const d = ding(p.ref); if (!d) { return; } const n = R.traeger(d); for (let i = d.halter.length; i < n - 1; i++) { yield* tipp(h, d.x + (i % 2 ? 0.5 : -0.5), d.y); yield 0.3; } if (yield* greif(h, d.x, d.y + 0.2)) { if (d.halter.length >= R.traeger(d)) { yield* zieh(h, 0, d.y, 8); yield* zieh(h, 0, -2, 10); } } los(h); break; }
        }
    }
    return function (dt) {
        if (S.ende) { return; }
        for (const h of haende) {
            h.warte -= dt; if (h.warte > 0) { continue; }
            if (!h.gen) {
                if (S.blitz > 0 && S.blitz < 3.2 && !S.arme.some(a => a.art === 'antenne') && wurf() < 0.5) { h.p = { typ: 'blitz', ref: 0 }; h.gen = tipp(h, H.ANTENNE.x, H.ANTENNE.y); }
                else {
                    const l = S.probleme.filter(p => !inArbeit(p) && !(p.typ === 'strom' && p.gehalten) && S.t - p.seit > k.reaktion * 0.5).sort((a, b) => (VORRANG[b.typ] || 0) + (S.t - b.seit) * 0.05 - (VORRANG[a.typ] || 0) - (S.t - a.seit) * 0.05);
                    if (l.length) { h.p = l[0]; h.gen = tu(h, l[0]); } else if (S.unruhe > 25 && S.streichel > 2 && !S.arme.some(a => a.art === 'streicheln')) { const c = S.wesen[0]; h.p = { typ: 'streicheln', ref: 0 }; h.gen = tipp(h, c.x - 0.6, c.y + 0.45); } else { h.warte = 0.25; continue; }
                }
            }
            const n = h.gen.next(); if (n.done) { if (h.arm >= 0 && S.arme[h.arm].gezogen) { R.lasse(S, h.arm, 0, 0); } h.arm = -1; h.gen = null; h.p = null; h.warte = k.reaktion * (0.6 + wurf() * 0.8); } else if (n.value > 0) { h.warte = n.value; }
        }
    };
}
