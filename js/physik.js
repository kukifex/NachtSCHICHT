/* Falling, tumbling, rolling: Rapier, in the coordinates of the house (when the house leans, gravity leans instead).
   The rules only read x and y of loose things from here; what happens when is decided in regeln.js. */
import R from '../lib/rapier.js';
import * as H from './haus.js';
import { DINGE, aufprall } from './regeln.js';
const G_WAND = 0x0001, G_GLAS = 0x0002, G_DING = 0x0004, innen = (G_DING << 16) | (G_WAND | G_GLAS | G_DING), kommt = (G_DING << 16) | (G_WAND | G_DING);
let bereit = null; export function ladePhysik() { bereit = bereit || R.init(); return bereit; }
export class Physik {
    constructor() {
        this.w = new R.World({ x: 0, y: -19, z: 0 }); this.w.timestep = 1 / 30; this.k = new Map(); const q = (x, y, z, w, h, d, gr) => this.w.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setFriction(0.75).setRestitution(0.18).setCollisionGroups(((gr || G_WAND) << 16) | G_DING));
        for (let e = 0; e <= 3; e++) { q(0, e * H.RH - 0.13, -0.8, 27.6, 0.26, 3.6); } for (const x of [H.LINKS - 0.05, H.RECHTS + 0.05]) { q(x, 5.5, -0.8, 0.26, 11.2, 3.6); } q(0, 5.5, -2.95, 27.6, 11.4, 0.8); q(0, 5.6, 1.4, 27.2, 11, 0.5, G_GLAS);
        for (let e = 0; e < 3; e++) { for (const x of [-7.4, -1.2, 1.2, 7.4]) { q(x, e * H.RH + 2.98, -0.8, 0.2, 0.96, 3.6); q(x, e * H.RH + 1.25, -2.2, 0.2, 2.5, 0.8); } }
        for (const x of [-10.5, 10.5]) { q(x, H.KY - 0.15, -0.8, 6.3, 0.3, 3.6); q(x, H.KY + H.RH + 0.02, -0.8, 6.3, 0.24, 3.6); q(x - 3.08, H.KY + 1.8, -0.8, 0.22, 3.6, 3.6); q(x + 3.08, H.KY + 1.8, -0.8, 0.22, 3.6, 3.6); q(x, H.KY + 1.8, -2.95, 6.2, 3.6, 0.8); q(x, H.KY + 1.8, 1.4, 6.1, 3.5, 0.5, G_GLAS); }
        q(0, H.GRUND - 0.6, -2, 80, 1.1, 14); q(0, H.GRUND + 1, 2.4, 80, 4, 0.4, G_GLAS);
        // furniture tops: tables and shelves in simple boxes
        const m = (r, x, y, w, h, z, d) => q(H.rx(r) + x, H.ry(r) + y, z === undefined ? -1.55 : z, w, h, d || 1.05); m(0, 1.35, 0.58, 2.2, 1.16, -1.35, 0.95); m(0, -1.75, 1.02, 1.7, 2.04, -1.65, 0.8); m(1, 0.1, 1.06, 3.9, 0.14, -1.7, 1); m(4, -0.1, 0.53, 2.3, 1.06); m(4, 2.45, 1, 0.95, 2, -2.1, 0.6); m(4, -2.6, 0.5, 0.75, 1, -1.9, 0.75); m(5, 0.35, 0.3, 1.8, 0.6, -1.6, 1.2); m(5, -1.9, 0.6, 1.2, 1.2, -1.7, 1); m(6, 0, 0.53, 2.2, 1.06); m(6, -2.3, 0.45, 1.35, 0.9, -1.6, 1.2); m(6, 2.2, 0.55, 1, 1.1, -1.75, 0.75); m(7, -0.25, 0.56, 5, 1.13, -1.85, 1); m(7, 2.68, 0.95, 0.66, 1.9, -1.85, 0.95); m(8, -1.4, 0.36, 2.6, 0.72, -1.4, 1.4); m(8, 0.8, 0.48, 1.15, 0.96, -1.65, 0.7); m(8, 2.25, 0.6, 1, 1.2, -1.75, 0.75); m(9, -1.9, 0.55, 1.5, 1.1, -1.8, 0.8); m(9, 0.2, 0.55, 1.5, 1.1, -1.6, 0.85); m(9, 1.85, 0.5, 1, 1, -1.65, 0.75); m(10, -1.45, 0.45, 2.7, 0.9, -1.75, 1.2); m(10, 1.95, 0.6, 1.6, 1.2, -1.75, 0.8); m(11, 1.5, 0.42, 1.1, 0.84, -1.9, 0.6); for (const [r, x] of [[2, -1.9], [2, 0], [2, 1.9], [3, -1.7]]) { m(r, x, 1.4, 1.44, 2.8, -1.75, 1.2); } m(3, 1.9, 1.6, 2, 3, -1.75, 1.2); m(12, 0.95, 0.7, 1.5, 1.4, -1.7, 1.1); m(13, 1.0, 0.54, 1.9, 1.08, -1.9, 1); m(13, -1.95, 0.7, 1.7, 1.4, -1.7, 1.1); m(13, 2.1, 0.13, 1.7, 0.26, -1.6, 1.3);
        this.erg = { p: null, q: null };
    }
    form(d) { const D = DINGE[d.typ]; switch (d.typ) { case 'modul': return R.ColliderDesc.cuboid(0.57, 0.28, 0.46); case 'loescher': return R.ColliderDesc.cylinder(0.42, 0.21); case 'klebeband': return R.ColliderDesc.cylinder(0.11, 0.31).setRotation({ x: 0.7071, y: 0, z: 0, w: 0.7071 }); case 'papier': return R.ColliderDesc.cuboid(0.2, 0.27, 0.03); case 'drucker': return R.ColliderDesc.cuboid(0.7, 0.55, 0.48); case 'paket': return R.ColliderDesc.cuboid(0.5 * this.pg(d), 0.42 * this.pg(d), 0.45); case 'heizer': return R.ColliderDesc.cuboid(0.4, 0.43, 0.22); case 'tasse': return R.ColliderDesc.cylinder(0.15, 0.15); case 'waffel': return R.ColliderDesc.cylinder(0.13, 0.32); case 'stempel': return R.ColliderDesc.cuboid(0.26, 0.24, 0.2); default: return R.ColliderDesc.ball(D.r * 0.72); } }
    pg(d) { return 0.75 + d.groesse * 0.27; }
    schritt(S, sicht) {                                       // before: rules. Creates, removes, steps, writes back
        const w = S.neigung * Math.PI / 180; this.w.gravity = { x: -Math.sin(w) * 19, y: -19 * Math.cos(w), z: 0 }; const da = new Set();
        for (const d of S.dinge) {
            const frei = (d.wo === 'lose' || d.wo === 'meer') && !(d.platz >= 0) && !d.ruht && d.haken === undefined; if (!frei) { continue; } da.add(d.id); let b = this.k.get(d.id); const v = sicht(d.id);
            if (!b) {
                const D = DINGE[d.typ], ent = R.RigidBodyDesc.dynamic().setTranslation(d.x, d.y, v.z).setRotation({ x: v.q.x, y: v.q.y, z: v.q.z, w: v.q.w }).setLinvel(d.vx, d.vy, 0).setAngvel({ x: (d.id % 5 - 2) * 0.5, y: 0, z: -d.vx * 0.45 + (d.id % 3 - 1) * 0.8 }).setLinearDamping(d.typ === 'papier' ? 1.6 : 0.05).setAngularDamping(d.typ === 'papier' ? 1.2 : 0.4).setCcdEnabled(Math.abs(d.vx) + Math.abs(d.vy) > 14);
                b = { k: this.w.createRigidBody(ent), vy: d.vy, vx: d.vx, drin: v.z < 0.5, nass: false }; b.c = this.w.createCollider(this.form(d).setDensity(D.m * 2.2).setFriction(0.7).setRestitution(d.typ === 'papier' ? 0.05 : d.typ === 'fund' ? 0.35 : 0.22).setCollisionGroups(b.drin ? innen : kommt), b.k); this.k.set(d.id, b); d.vx0 = 0;
            } else if (d.hoppN) { b.k.setLinvel({ x: d.vx, y: d.vy, z: 0 }, true); b.k.setAngvel({ x: 0, y: 0, z: -d.vx * 0.5 }, true); d.hoppN = 0; }
            const p = b.k.translation(), aussen = p.x < H.LINKS - 0.3 || p.x > H.RECHTS + 0.3 || p.y > H.DACH + 0.2 || (p.y < H.MEER && H.raumBei(p.x, p.y) < 0);
            if (!b.drin) { const l = b.k.linvel(); if (p.z < 0.62) { b.drin = true; b.c.setCollisionGroups(innen); b.k.setLinvel({ x: l.x, y: l.y, z: l.z * 0.2 }, true); } else if (!aussen) { const s = 8 / Math.max(10, 31 - p.z); b.k.setTranslation({ x: p.x + p.x * s / 30, y: p.y + (p.y - 6.5) * s / 30, z: p.z }, true); b.k.setLinvel({ x: l.x, y: l.y, z: -8 }, true); } else { b.k.setLinvel({ x: l.x, y: l.y, z: (0.9 - p.z) * 2 }, true); } }
            if (p.y < H.MEER && H.raumBei(p.x, p.y) < 0) { if (!b.nass) { b.nass = true; b.k.setGravityScale(0.14, true); b.k.setLinearDamping(1.7); b.k.setAngularDamping(1.5); } } else if (b.nass) { b.nass = false; b.k.setGravityScale(1, true); b.k.setLinearDamping(0.05); }
        }
        for (const [id, b] of this.k) { if (!da.has(id)) { this.w.removeRigidBody(b.k); this.k.delete(id); } }
        this.w.step();
        for (const d of S.dinge) { const b = this.k.get(d.id); if (!b) { continue; } const p = b.k.translation(), l = b.k.linvel(), q = b.k.rotation(), v = sicht(d.id); if (!isFinite(p.x + p.y) || Math.abs(p.x) > 60 || p.y < -20) { this.w.removeRigidBody(b.k); this.k.delete(d.id); d.x = Math.max(-14, Math.min(14, d.x || 0)); d.y = H.GRUND + 0.5; d.vx = d.vy = 0; continue; } d.x = p.x; d.y = p.y; v.z = p.z; v.q.set(q.x, q.y, q.z, q.w); const dv = Math.hypot(l.x - b.vx, l.y - b.vy); if (dv > 4.5 && !b.nass && d.wo === 'lose') { aufprall(S, d, dv); } b.vx = l.x; b.vy = l.y; d.vx = l.x; d.vy = l.y; }
    }
    leeren() { for (const b of this.k.values()) { this.w.removeRigidBody(b.k); } this.k.clear(); }
}
