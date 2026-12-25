/* The night shift. Eight arms as soft tubes: a guide line from the body to the hand, every joint follows it with its own delay.
   Suckers, curling tips, drying skin, pot-plant disguise, big eyes. */
import * as T from '../lib/three.module.js';
import * as H from './haus.js';
import { Bau, lin } from './bau.js';
import { U, HU, haut, fest, beidseitig, teil, Satz } from './licht.js';
import { zettel, bild, HAND } from './gebaeude.js';

const N = 24, RINGE = 60, SEITEN = 11, KOPF = new T.Vector3(0, -4.0, 0.1);
export const MUSTER = [
    { id: 'koralle', name: 'Koralle', a: '#a3204f', b: '#ff6f52', c: '#6a1547', l: '#40ffe6', m: 0 },
    { id: 'tiefsee', name: 'Tiefsee', a: '#1c2f8a', b: '#4f7dff', c: '#101a55', l: '#ff6ad5', m: 0 },
    { id: 'warnweste', name: 'Warnweste', a: '#e85a10', b: '#ffb52e', c: '#e8ff3a', l: '#ffffff', m: 3 },
    { id: 'ringel', name: 'Ringelsocke', a: '#1f6f78', b: '#3fb8a8', c: '#f6f1e6', l: '#ffd36a', m: 3 },
    { id: 'karo', name: 'Holzfällerhemd', a: '#8a1c22', b: '#d9403a', c: '#1c1214', l: '#ffd9a0', m: 2 },
    { id: 'absperrband', name: 'Absperrband', a: '#d9a800', b: '#ffd21f', c: '#141414', l: '#ff4f4f', m: 1 },
    { id: 'gold', name: 'Goldkabel', a: '#8a5a10', b: '#ffcf5a', c: '#5a3408', l: '#fff3c0', m: 0 },
    { id: 'regenbogen', name: 'Gamer-Licht', a: '#ff0040', b: '#40a0ff', c: '#200020', l: '#ffffff', m: 4 }
];
export const HUETE = ['keiner', 'zipfel', 'helm', 'kopfhoerer', 'tasse', 'ente', 'zylinder', 'schwimmring', 'krone'];
export const HUTNAMEN = { keiner: 'Ohne', zipfel: 'Schlafmütze', helm: 'Bauhelm', kopfhoerer: 'Kopfhörer', tasse: 'Notfallkaffee', ente: 'Beraterente', zylinder: 'Zylinder', schwimmring: 'Rettungsring', krone: 'Chefkrone' };

export class Tilda {
    constructor(szene, gruppe) {
        this.g = szene; this.haus = gruppe; const nV = 8 * (RINGE + 1) * (SEITEN + 1), pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), hx = new Float32Array(nV * 4), col = new Float32Array(nV * 3).fill(1), art = new Float32Array(nV * 4), uv = new Float32Array(nV * 2), idx = [];
        for (let a = 0, v = 0; a < 8; a++) { for (let i = 0; i <= RINGE; i++) { for (let s = 0; s <= SEITEN; s++, v++) { hx[v * 4] = i / RINGE; hx[v * 4 + 1] = s / SEITEN * Math.PI * 2 - Math.PI; hx[v * 4 + 3] = a; art[v * 4] = 0.3; if (i < RINGE && s < SEITEN) { idx.push(v, v + 1, v + SEITEN + 1, v + 1, v + SEITEN + 2, v + SEITEN + 1); } } } }
        const g = this.geo = new T.BufferGeometry(); this.pos = pos; this.nor = nor; this.hx = hx; g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('haut', new T.BufferAttribute(hx, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('art', new T.BufferAttribute(art, 4)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
        this.netz = teil(g, haut); szene.add(this.netz);
        const n = new Bau(); n.farbe('#ffd0c0', 0.35, 0, 0).dreh(0, 0, 0, [[0, 0.0], [0.45, 0.02], [0.62, 0.22], [0.86, 0.34], [1, 0.22], [0.92, 0]], 11); n.farbe('#3fe0d0', 0.3, 0, 0.55).ring(0, 0.27, 0, 0.72, 0.09, Math.PI / 2); this.naepfe = new Satz(n.fertig(), 8 * 34, beidseitig); szene.add(this.naepfe);
        const l = new Bau(); l.farbe('#3f9a4c', 0.6).umriss(0, 0, 0, [[0, 0], [0.5, 0.0, 0.25, 0.28], [0, 0, 0.25, -0.22]], 0.015, 0); this.blaetter = new Satz(l.fertig(), 8 * 10, beidseitig); szene.add(this.blaetter);
        this.arme = []; for (let i = 0; i < 8; i++) { const p = [], v = []; for (let k = 0; k < N; k++) { p.push(new T.Vector3(H.ARM_X[i] * (k / N), -4 + k * 0.02, 0)); v.push(new T.Vector3()); } this.arme.push({ p, v, griff: 0, z: 0.6, tip: new T.Vector3(H.ARM_X[i] * 1.15, -3.6, 0.6), erst: true, tr: 0, ta: 0, glut: 0, r: 0.3, zuck: 0, laenge: 1 }); }
        this.baueKopf(szene); this.blick = new T.Vector3(0, 3, 6); this.lid = 0; this.blinzel = 2; this.laune = 0; this.zeit = 0;
    }
    baueKopf(szene) {
        const k = this.kopf = new T.Group(); k.position.copy(KOPF); szene.add(k); const s = new T.SphereGeometry(1, 48, 36), p = s.attributes.position, n = p.count, hx = new Float32Array(n * 4);
        const PR = [[-1, 0.05], [-0.92, 0.7], [-0.6, 1.16], [-0.2, 1.36], [0.15, 1.34], [0.5, 1.36], [0.95, 1.56], [1.4, 1.6], [1.85, 1.36], [2.2, 0.86], [2.38, 0]], pr = y => { for (let j = 1; j < PR.length; j++) { if (y <= PR[j][0]) { const u = (y - PR[j - 1][0]) / (PR[j][0] - PR[j - 1][0]), w = u * u * (3 - 2 * u); return PR[j - 1][1] + (PR[j][1] - PR[j - 1][1]) * w; } } return 0; };
        for (let i = 0; i < n; i++) { const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i), th = Math.acos(Math.max(-1, Math.min(1, y0))) / Math.PI, y = 2.38 - 3.38 * th, ph = Math.atan2(x0, z0), q = th <= 0.001 || th >= 0.999 ? 0 : Math.max(pr(y), 1.5 * Math.sqrt(Math.max(0, Math.sin(th * Math.PI))) * (th < 0.12 ? 0.62 : th > 0.9 ? 0.75 : 0)), x = Math.sin(ph) * q, z = Math.cos(ph) * q * 0.9; hx[i * 4] = 0.10 + Math.max(0, y) * 0.16; hx[i * 4 + 1] = Math.PI + ph * 0.6; hx[i * 4 + 2] = y * 0.85 + 5; hx[i * 4 + 3] = 8; const auge = Math.exp(-((Math.abs(x) - 0.7) ** 2 + (y - 0.05) ** 2) * 5) * (z > 0 ? 0.2 : 0), o = Math.max(0, y - 0.3); p.setXYZ(i, x, y, z - o * o * 0.16 + auge); }
        s.computeVertexNormals(); s.setAttribute('haut', new T.BufferAttribute(hx, 4)); s.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); s.setAttribute('art', new T.BufferAttribute(new Float32Array(n * 4).fill(0).map((_, i) => i % 4 ? 0 : 0.3), 4)); this.mantel = teil(s, haut); k.add(this.mantel);
        this.augen = []; for (const x of [-1, 1]) {
            const a = new T.Group(); a.position.set(x * 0.7, 0.1, 1.0); k.add(a); const w = new Bau(); w.farbe('#fff0d0', 0.12, 0, 0.95).kugel(0, 0, 0, 0.5, 1, 1, 28); const ball = teil(w.fertig()); a.add(ball);
            const ir = new T.Group(); a.add(ir); const i = new Bau(); i.farbe('#ffb020', 0.15, 0, 1.25).kugel(0, 0, 0.2, 0.345, 1, 0.98, 26).farbe('#120812', 0.05).kasten(0, 0, 0.475, 0.46, 0.27, 0.17, 0.08).farbe('#ffffff', 0.1, 0, 2.2).kugel(0.1, 0.1, 0.545, 0.05, 1, 0.6).kugel(-0.09, -0.06, 0.55, 0.024, 1, 0.6); ir.add(teil(i.fertig()));
            const lo = new T.SphereGeometry(0.545, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), m = lo.attributes.position.count, lh = new Float32Array(m * 4); for (let q = 0; q < m; q++) { lh[q * 4] = 0.35; lh[q * 4 + 1] = Math.PI; lh[q * 4 + 2] = 0.2; lh[q * 4 + 3] = 8; } lo.setAttribute('haut', new T.BufferAttribute(lh, 4)); lo.setAttribute('color', new T.BufferAttribute(new Float32Array(m * 3).fill(1), 3)); lo.setAttribute('art', new T.BufferAttribute(new Float32Array(m * 4), 4)); const o = teil(lo, haut), u = teil(lo, haut); a.add(o); a.add(u); this.augen.push({ a, ir, o, u, x });
        }
        // mouth, badge on a ribbon
        const mu = new Bau(); mu.farbe('#4a0f2c', 0.5).ring(0, 0, 0, 0.26, 0.045, 0, 0, Math.PI); this.mund = teil(mu.fertig(), beidseitig); this.mund.position.set(0, -0.5, 1.18); this.mund.rotation.set(0.35, 0, Math.PI); k.add(this.mund);
        zettel('ausweis', 150, 100, '#f6f1e6', [['~', 2.3], ['TILDA · Nachtschicht', 0.62]], { gr: 27, farbe: '#123c4a', rand: '#ff6f52', dick: 5, oben: 0.42 });
        this.hut = new T.Group(); this.hut.position.set(0, 1.98, -0.42); this.hut.rotation.x = -0.2; this.hut.scale.setScalar(0.74); k.add(this.hut); this.huete = {};
    }
    ausweis() { const w = new Bau(); w.farbe('#3fe0d0', 0.6).rohr([[-1.0, -0.45, 0.72], [-0.5, -0.86, 1.2], [0, -1.02, 1.38], [0.5, -0.86, 1.2], [1.0, -0.45, 0.72]], 0.035, true, 16, 6); w.farbe('#ffffff', 0.5, 0, 0.15, 1).platte(0, -1.24, 1.5, 0.66, 0.44, -0.12, 0, 0.06, bild.ausweis); this.kopf.add(teil(w.fertig(), beidseitig)); }
    setzeMuster(id) { const m = MUSTER.find(q => q.id === id) || MUSTER[0]; HU.uFarbeA.value.set(m.a); HU.uFarbeB.value.set(m.b); HU.uFarbeC.value.set(m.c); const l = new T.Color(m.l); HU.uLeucht.value.copy(l); U.uSpitzeF.value.copy(l).multiplyScalar(0.95); HU.uMuster.value = m.m; }
    setzeHut(id) {
        while (this.hut.children.length) { this.hut.remove(this.hut.children[0]); } if (!id || id === 'keiner') { return; } if (this.huete[id]) { this.hut.add(this.huete[id]); return; } const b = new Bau(); b.dicht = false;
        if (id === 'zipfel') { b.farbe('#3a5a9a', 0.85).dreh(0, -0.25, 0, [[1.02, 0], [0.98, 0.3], [0.72, 0.8], [0.4, 1.15], [0.2, 1.3]]).rohr([[0, 1.0, 0], [0.4, 1.3, 0.1], [0.95, 1.1, 0.25], [1.2, 0.55, 0.35]], 0.2, true).farbe('#f6f1e6', 0.9).ring(0, -0.2, 0, 1.0, 0.16, Math.PI / 2).kugel(1.24, 0.4, 0.36, 0.26); }
        else if (id === 'helm') { b.farbe('#ffc21f', 0.3).dreh(0, -0.3, 0, [[1.12, 0], [1.08, 0.35], [0.8, 0.85], [0.35, 1.08], [0, 1.12]], 28).dreh(0, -0.34, 0.12, [[1.0, 0], [1.42, 0.0], [1.42, 0.06], [1.0, 0.1]], 28).kasten(0, 0.72, 0, 0.22, 0.2, 1.5, 0.08).farbe('#3fe0d0', 0.3, 0, 3).kugel(0, 0.35, 1.08, 0.18, 1, 0.5); }
        else if (id === 'kopfhoerer') { b.farbe('#20242e', 0.35, 0.4).ring(0, -0.9, 0, 1.5, 0.1, 0, 0, Math.PI).rolle(-1.52, -1.0, 0.1, 0.46, 0.34, 'x', 24).rolle(1.52, -1.0, 0.1, 0.46, 0.34, 'x', 24).farbe('#ff4f8b', 0.3, 0, 1.5).rolle(-1.7, -1.0, 0.1, 0.3, 0.04, 'x', 24).rolle(1.7, -1.0, 0.1, 0.3, 0.04, 'x', 24).farbe('#20242e', 0.4).rohr([[1.55, -1.2, 0.2], [1.4, -2.0, 1.3], [0.75, -2.35, 1.95]], 0.045, true).kugel(0.72, -2.36, 1.97, 0.12); }
        else if (id === 'tasse') { b.farbe('#f6f1e6', 0.3).dreh(0, -0.12, 0, [[0, 0], [0.62, 0], [0.66, 1.1], [0.58, 1.1], [0.55, 0.12]], 26).ring(0.78, 0.45, 0, 0.32, 0.08).farbe('#4a2a16', 0.15).rolle(0, 0.86, 0, 0.58, 0.02, 'y', 26).farbe('#e0362b', 0.4).kasten(0, 0.5, 0.655, 0.34, 0.12, 0.04, 0.01).kasten(0, 0.5, 0.655, 0.12, 0.34, 0.04, 0.01); }
        else if (id === 'ente') { b.farbe('#ffd21f', 0.35).kugel(0, 0.3, 0, 0.62, 0.72, 0.9).kugel(0.1, 0.95, 0.22, 0.4).umriss(-0.4, 0.45, -0.1, [[0, 0], [-0.45, 0.35], [-0.1, 0.25]], 0.2, 0.05).farbe('#ff7a1f', 0.4).kugel(0.16, 0.9, 0.62, 0.2, 0.4, 0.9).farbe('#111').kugel(-0.08, 1.05, 0.55, 0.06).kugel(0.3, 1.05, 0.54, 0.06); }
        else if (id === 'zylinder') { b.farbe('#1c1c26', 0.35).rolle(0, 0.6, 0, 0.72, 1.3, 'y', 28, 0.8).rolle(0, -0.02, 0, 1.25, 0.08, 'y', 32).farbe('#e0362b', 0.5).rolle(0, 0.18, 0, 0.75, 0.26, 'y', 28); }
        else if (id === 'schwimmring') { b.farbe('#f6f1e6', 0.4).ring(0, 0.05, 0, 0.95, 0.27, Math.PI / 2); b.farbe('#e0362b', 0.4); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.schieb(Math.cos(a) * 0.95, 0.05, Math.sin(a) * 0.95, 0, -a, 0).ring(0, 0, 0, 0.29, 0.03, 0, 0).kasten(0, 0, 0, 0.6, 0.6, 0.36, 0.2).zurueck(); } }
        else { b.farbe('#ffc93a', 0.3, 0.2, 0.55).dreh(0, -0.05, 0, [[0.86, 0], [0.92, 0.0], [0.98, 0.4], [0.9, 0.4], [0.86, 0]], 30); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.rolle(Math.cos(a) * 0.94, 0.62, Math.sin(a) * 0.94, 0.17, 0.5, 'y', 6, 0.01).farbe(i % 2 ? '#ff4f6b' : '#40c8ff', 0.1, 0, 1).kugel(Math.cos(a) * 0.94, 0.92, Math.sin(a) * 0.94, 0.09).farbe('#ffc93a', 0.3, 0.2, 0.55); } }
        this.huete[id] = teil(b.fertig(), beidseitig); this.hut.add(this.huete[id]);
    }
    /* ziele[i] = { x, y, z (world), griff 0..1, r grip radius, im: carries / holds, heim, tr, ta, glut, saugt } */
    bewege(dt, zeit, ziele, stimmung) {
        this.zeit = zeit; const V = _V; let nn = 0, bl = 0; this.naepfe.beginn(); this.blaetter.beginn(); const fdt = Math.min(dt, 0.05), stufen = fdt > 0.02 ? 2 : 1;
        for (let i = 0; i < 8; i++) {
            const A = this.arme[i], z = ziele[i], ax = H.ARM_X[i]; A.griff += (z.griff - A.griff) * Math.min(1, 14 * dt); A.r += (z.r - A.r) * Math.min(1, 10 * dt); A.tr += (z.tr - A.tr) * Math.min(1, 4 * dt); A.ta += (z.ta - A.ta) * Math.min(1, 7 * dt); A.glut += (z.glut - A.glut) * Math.min(1, 6 * dt); HU.uTrocken.value[i] = A.tr; HU.uTarn.value[i] = A.ta;
            A.tip.set(z.x, z.y, z.z); const wz = zeit + i * 1.7, tief = Math.max(0, Math.min(1, (H.MEER - z.y) / 2.5)), P = A.p, W = A.v;
            // guide line
            const Bx = KOPF.x + ax * 0.2, By = KOPF.y - 0.85, Bz = KOPF.z + 0.75 - Math.abs(ax) * 0.1; let c;
            if (tief > 0.35) { const s = Math.sign(ax); c = [Bx, By, Bz, ax * 0.55, By - 0.75 + Math.sin(wz * 0.8) * 0.25, 0.4, ax * 0.95 + Math.sin(wz * 0.6) * 0.3, z.y - 0.5 + Math.cos(wz * 0.7) * 0.35, 0.75, z.x - s * 0.35, z.y + 0.35 * Math.sin(wz), z.z, z.x, z.y, z.z]; }
            else { const s = z.x >= ax ? 1 : -1, d = Math.abs(z.x - ax), hoch = Math.max(0, z.y); c = [Bx, By, Bz, ax * 1.05, -2.6, 1.1, ax * 1.12 + (z.x - ax) * 0.12 - s * Math.min(1.4, d * 0.10 + hoch * 0.07) + Math.sin(wz * 0.9) * 0.12, Math.min(z.y - 0.6, -0.1 + hoch * 0.36), 2.35, z.x - s * Math.min(1.3, 0.35 + d * 0.16) + Math.sin(wz * 1.2) * 0.07, z.y - Math.min(1.5, 0.45 + hoch * 0.12) + d * 0.02, 2.15, z.x, z.y, z.z]; }
            for (let k = 0; k < N; k++) {
                const t = k / (N - 1), q = _q; spline(c, t, q); const wel = Math.sin(t * 7 - zeit * 2.1 + i * 1.3) * 0.11 * Math.sin(t * Math.PI) * (z.heim ? 1.6 : 1); q.x += wel; q.y += Math.cos(t * 5 - zeit * 1.6 + i) * 0.06 * Math.sin(t * Math.PI);
                if (A.erst) { P[k].copy(q); W[k].set(0, 0, 0); continue; } const mitte = Math.sin(t * Math.PI), f = 260 - 190 * mitte, da = 22 - 9 * mitte;
                if (k === 0 || k === N - 1) { P[k].copy(q); } else { for (let s = 0; s < stufen; s++) { const h = fdt / stufen; W[k].x += ((q.x - P[k].x) * f - W[k].x * da) * h; W[k].y += ((q.y - P[k].y) * f - W[k].y * da) * h; W[k].z += ((q.z - P[k].z) * f - W[k].z * da) * h; P[k].x += W[k].x * h; P[k].y += W[k].y * h; P[k].z += W[k].z * h; } }
            }
            A.erst = false; nn = this.rohr(i, A, z, zeit, nn); if (A.ta > 0.05) { for (let k = 0; k < 9; k++) { const j = 12 + k * 1.25 | 0, p = P[Math.min(N - 1, j)], a = k * 2.4; _e.set(0.3 * Math.sin(a), 0, k % 2 ? 0.5 + Math.sin(a) * 0.4 : Math.PI - 0.5 - Math.sin(a) * 0.4); this.blaetter.dazu(_m.compose(_v.set(p.x, p.y, p.z + 0.12), _qu.setFromEuler(_e), _s.setScalar(A.ta * (1.3 + 0.4 * Math.sin(k * 5))))); } }
            U.uSpitze.value[i].set(A.tip.x, A.tip.y, A.tip.z + 0.35, A.glut * (1 - A.tr * 0.7));
        }
        this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = this.geo.attributes.haut.needsUpdate = true; this.naepfe.ende(); this.blaetter.ende(); this.gesicht(dt, zeit, stimmung);
    }
    rohr(i, A, z, zeit) {
        const P = A.p, pts = _pts, laeng = _len, g = A.griff, M = RINGE + 1, haupt = Math.round(RINGE * 0.8), tip = A.tip, dir = P[N - 2]; let l = 0;
        // main part through the joints, then the curl round the thing
        for (let k = 0; k < haupt; k++) { const t = k / haupt * (N - 1), j = Math.min(N - 2, Math.floor(t)), u = t - j, a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(N - 1, j + 2)], o = k * 3; for (let q = 0; q < 3; q++) { const pa = q === 0 ? a.x : q === 1 ? a.y : a.z, pb = q === 0 ? b.x : q === 1 ? b.y : b.z, pc = q === 0 ? c.x : q === 1 ? c.y : c.z, pd = q === 0 ? d.x : q === 1 ? d.y : d.z; pts[o + q] = 0.5 * (2 * pb + (pc - pa) * u + (2 * pa - 5 * pb + 4 * pc - pd) * u * u + (3 * pb - pa - 3 * pc + pd) * u * u * u); } }
        const ex = pts[(haupt - 1) * 3], ey = pts[(haupt - 1) * 3 + 1], w0 = Math.atan2(ey - tip.y, ex - tip.x), s = (i % 2 ? 1 : -1) * (tip.x > H.ARM_X[i] ? 1 : -1), R = A.r, n = M - haupt; const dx = tip.x - dir.x, dy = tip.y - dir.y, dl = Math.hypot(dx, dy) || 1;
        for (let k = 0; k < n; k++) {
            const t = (k + 1) / n, o = (haupt + k) * 3, w = w0 + s * t * Math.PI * 2.3, rr = R * (1 - t * 0.42), fx = tip.x + Math.cos(w) * rr, fy = tip.y + Math.sin(w) * rr, fz = tip.z + 0.16 + t * 0.12;
            // open: a soft S that looks for something
            const sw = Math.sin(zeit * 2.3 + i + t * 3) * 0.35 + s * t * 1.5, cx = dx / dl, cy = dy / dl, la = t * 0.95, px = tip.x + cx * (la - 0.35) - cy * Math.sin(sw) * la * 0.55, py = tip.y + cy * (la - 0.35) + cx * Math.sin(sw) * la * 0.55, pz = tip.z + 0.1 + Math.sin(t * 3) * 0.08; pts[o] = px + (fx - px) * g; pts[o + 1] = py + (fy - py) * g; pts[o + 2] = pz + (fz - pz) * g;
        }
        for (let r = 0; r < 2; r++) { for (let k = haupt - 3; k < haupt + 3; k++) { for (let q = 0; q < 3; q++) { const o = k * 3 + q; pts[o] = (pts[o - 3] + pts[o] * 2 + pts[o + 3]) / 4; } } }
        laeng[0] = 0; for (let k = 1; k < M; k++) { l += Math.hypot(pts[k * 3] - pts[k * 3 - 3], pts[k * 3 + 1] - pts[k * 3 - 2], pts[k * 3 + 2] - pts[k * 3 - 1]); laeng[k] = l; } const dehn = Math.max(0.72, Math.min(1.12, 10 / (l + 1)));
        let v = i * M * (SEITEN + 1); const pos = this.pos, nor = this.nor, hx = this.hx; let nx = 0;
        for (let k = 0; k < M; k++) {
            const o = k * 3, a = Math.max(0, k - 1) * 3, b = Math.min(M - 1, k + 1) * 3; let tx = pts[b] - pts[a], ty = pts[b + 1] - pts[a + 1], tz = pts[b + 2] - pts[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
            // sucker side: into the curl and a little towards the viewer
            let ux = -ty * s, uy = tx * s, uz = 0.85; const dp = ux * tx + uy * ty + uz * tz; ux -= dp * tx; uy -= dp * ty; uz -= dp * tz; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, t = k / RINGE;
            let r = (0.44 * Math.pow(1 - t, 0.85) + 0.075) * (0.75 + 0.25 * dehn) * (1 - A.tr * 0.28); if (z.saugt) { r *= 1 + 0.3 * Math.max(0, Math.sin(laeng[k] * 1.6 + zeit * 11)) * (t > 0.1 ? 1 : 0); } if (k === RINGE) { r *= 0.25; }
            for (let c = 0; c <= SEITEN; c++, v++) { const w = c / SEITEN * Math.PI * 2 - Math.PI, co = Math.cos(w), si = Math.sin(w), fl = co > 0 ? 0.82 : 1, ox = ux * co + wx * si, oy = uy * co + wy * si, oz = uz * co + wz * si, q = r * fl; pos[v * 3] = pts[o] + ox * q; pos[v * 3 + 1] = pts[o + 1] + oy * q; pos[v * 3 + 2] = pts[o + 2] + oz * q; nor[v * 3] = ox; nor[v * 3 + 1] = oy; nor[v * 3 + 2] = oz; hx[v * 4 + 2] = laeng[k]; }
            if (k > 7 && k < RINGE - 1 && (k - 8) % 1 === 0 && nx < 34 && laeng[k] - (this._ls || 0) * (k > 8 ? 1 : 0) >= 0) {
                if (k === 8) { this._ls = laeng[8]; } if (laeng[k] >= this._ls) { this._ls = laeng[k] + Math.max(0.24, r * 1.0, l / 34 * 1.05); const w = (nx % 2 ? 0.42 : -0.42), co = Math.cos(w), si = Math.sin(w), ox = ux * co + wx * si, oy = uy * co + wy * si, oz = uz * co + wz * si, q = r * 0.76, sr = r * 0.33; _x.set(tx, ty, tz); _y.set(ox, oy, oz); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); _m.scale(_s.set(sr, sr, sr)); _m.setPosition(pts[o] + ox * q, pts[o + 1] + oy * q, pts[o + 2] + oz * q); if (A.ta < 0.5) { this.naepfe.dazu(_m, 0, A.glut * 0.4, 0, A.tr); } nx++; }
            }
        }
        A.laenge = l; return 0;
    }
    gesicht(dt, zeit, st) {
        const k = this.kopf, a = Math.sin(zeit * 1.1), S = 1 + 0.025 * Math.sin(zeit * 1.7); this.tief = (this.tief || 0) + ((this.hut.children.length ? 0.62 : 0) - (this.tief || 0)) * Math.min(1, dt * 3); k.position.set(KOPF.x + Math.sin(zeit * 0.37) * 0.16, KOPF.y - this.tief + a * 0.09, KOPF.z); k.rotation.set(0.06 * a, Math.max(-0.35, Math.min(0.35, this.blick.x * 0.025)), Math.sin(zeit * 0.6) * 0.03 - this.blick.x * 0.006); this.mantel.scale.set(S, 2 - S + (st.freude || 0) * 0.03 * Math.sin(zeit * 13), S);
        this.blinzel -= dt; if (this.blinzel < -0.16) { this.blinzel = 1.6 + (Math.sin(zeit * 77) * 0.5 + 0.5) * 3.4; } const zu = this.blinzel < 0 ? 1 - Math.abs(this.blinzel + 0.08) / 0.08 : 0, angst = st.angst || 0, freude = st.freude || 0, muede = st.muede || 0;
        this.laune += ((freude - angst) - this.laune) * Math.min(1, 5 * dt);
        this.augen.forEach(A => {
            const gx = this.blick.x - A.a.position.x - k.position.x, gy = this.blick.y - k.position.y, gz = Math.max(4, this.blick.z + 6), yaw = Math.max(-0.75, Math.min(0.75, Math.atan2(gx, gz) * 0.85)), pit = Math.max(-0.6, Math.min(0.62, Math.atan2(gy, gz) * 0.72)); A.ir.rotation.y += (yaw - A.ir.rotation.y) * Math.min(1, 14 * dt); A.ir.rotation.x += (-pit - A.ir.rotation.x) * Math.min(1, 14 * dt);
            const offen = Math.max(0, Math.min(1, 0.80 + angst * 0.25 - freude * 0.14 - muede * 0.30)) * (1 - zu), unten = Math.max(0.0, 0.08 + freude * 0.5) * (1 - angst); A.o.rotation.x = 0.16 - offen * 1.02; A.o.rotation.z = A.x * (angst * 0.32 - freude * 0.08); A.u.rotation.x = Math.PI + 0.12 + (1 - unten) * 0.72 * (1 - zu); A.ir.scale.setScalar(1 + angst * 0.08);
        });
        this.mund.scale.set(1 + this.laune * 0.25, this.laune > -0.2 ? 0.55 + this.laune * 0.7 : -0.55, 1);
    }
}
const _V = new T.Vector3(), _q = new T.Vector3(), _v = new T.Vector3(), _s = new T.Vector3(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _m = new T.Matrix4(), _e = new T.Euler(), _qu = new T.Quaternion(), _pts = new Float32Array((RINGE + 1) * 3), _len = new Float32Array(RINGE + 1);
function spline(c, t, o) {                                    // smooth line through five points
    const f = t * 4, j = Math.min(3, Math.floor(f)), u = f - j; for (let q = 0; q < 3; q++) { const g = n => c[Math.max(0, Math.min(4, n)) * 3 + q], a = g(j - 1), b = g(j), d = g(j + 1), e = g(j + 2), v = 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u); if (q === 0) { o.x = v; } else if (q === 1) { o.y = v; } else { o.z = v; } }
}
