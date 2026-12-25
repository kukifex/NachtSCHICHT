/* Hands: every finger, the mouse and both sticks of a gamepad lead one arm each. */
import * as R from './regeln.js';
import * as H from './haus.js';
export class Eingabe {
    constructor(canvas, B, app) {
        this.B = B; this.app = app; this.z = new Map(); this.c = canvas; this.maus = null; const o = { passive: false };
        canvas.addEventListener('pointerdown', e => { e.preventDefault(); this.runter(e.pointerId, e.clientX, e.clientY, e.pointerType); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } }, o); canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !this.z.has(e.pointerId)) { this.maus = [e.clientX, e.clientY]; this.schaue(e.clientX, e.clientY); return; } this.zieh(e.pointerId, e.clientX, e.clientY); }, o);
        const hoch = e => this.hoch(e.pointerId, e.type === 'pointercancel'); canvas.addEventListener('pointerup', hoch); canvas.addEventListener('pointercancel', hoch); canvas.addEventListener('contextmenu', e => e.preventDefault()); ['touchstart', 'touchmove', 'gesturestart'].forEach(n => canvas.addEventListener(n, e => e.preventDefault(), o));
        this.pad = [{ x: innerWidth * 0.4, y: innerHeight * 0.5, da: false, el: null }, { x: innerWidth * 0.6, y: innerHeight * 0.5, da: false, el: null }]; this.knopf = {}; this.taste = {}; addEventListener('keydown', e => { this.taste[e.code] = true; if (e.code === 'Escape' || e.code === 'KeyP') { app.pausenTaste(); } if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && app.spielt()) { e.preventDefault(); } }); addEventListener('keyup', e => { this.taste[e.code] = false; }); addEventListener('blur', () => { this.taste = {}; this.alleLos(); });
    }
    alleLos() { for (const id of [...this.z.keys()]) { this.hoch(id, true); } }
    schaue(x, y) { const p = this.B.welt(x, y, 1.5); this.B.zeiger = { x: p.x, y: p.y, da: true }; }
    radius(art) { const e = this.B.einheit || 40; return art === 'mouse' ? Math.max(0.5, 20 / e) : Math.max(0.75, 32 / e); }
    runter(id, x, y, art) {
        this.app.beruehrt(); this.schaue(x, y); if (!this.app.spielt()) { return; } const S = this.app.S, p = this.B.logik(x, y), a = R.druecke(S, p.x, p.y, this.radius(art), art === 'pad' ? null : this.app.ui.schildBei(x, y, S)); this.z.set(id, { a, v: [[performance.now(), p.x, p.y]], art, x, y, t: performance.now(), sx: x, sy: y });
    }
    zieh(id, x, y) { const z = this.z.get(id); if (!z) { return; } z.x = x; z.y = y; this.schaue(x, y); if (z.a < 0 || !this.app.spielt()) { return; } const p = this.B.logik(x, y - this.hub(z, x, y)); z.v.push([performance.now(), p.x, p.y]); if (z.v.length > 8) { z.v.shift(); } R.bewege(this.app.S, z.a, p.x, p.y); }
    hub(z, x, y) { if (z.art !== 'touch') { return 0; } const a = this.app.S.arme[z.a], e = this.B.einheit || 40; return a && (a.art === 'ding' || a.art === 'steckerP' || a.art === 'steckerN') ? Math.min(1, Math.hypot(x - z.sx, y - z.sy) / 30) * Math.min(20, e * 0.5) : 0; }      // the thing rides above the finger, not under it
    hoch(id, ab) {
        const z = this.z.get(id); if (!z) { return; } this.z.delete(id); if (z.art !== 'mouse' && this.z.size === 0) { this.B.zeiger.da = false; } if (z.a < 0 || !this.app.S) { return; } const t = performance.now(), v = z.v.filter(q => t - q[0] < 90); let vx = 0, vy = 0; if (v.length > 1 && !ab) { const a = v[0], b = v[v.length - 1], d = Math.max(0.012, (b[0] - a[0]) / 1000); vx = (b[1] - a[1]) / d; vy = (b[2] - a[2]) / d; }
        const n = this.app.S.arme[z.a]; if (n && Math.hypot(z.x - z.sx, z.y - z.sy) < 9 && t - z.t < 260) { n.weg = Math.min(n.weg, 0.2); } R.lasse(this.app.S, z.a, vx, vy);
    }
    // gamepad and keys: a pointer of its own for each stick
    bild(dt) {
        const S = this.app.S, spielt = this.app.spielt(), g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean), T = this.taste, tx = (T.ArrowRight ? 1 : 0) - (T.ArrowLeft ? 1 : 0), ty = (T.ArrowDown ? 1 : 0) - (T.ArrowUp ? 1 : 0);
        const druck = (n, an) => { const a = !!this.knopf[n]; this.knopf[n] = an; return an && !a; }, st = v => Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84, B = i => !!(g && g.buttons[i] && g.buttons[i].pressed);
        if (g) { if (druck('start', B(9))) { this.app.pausenTaste(); } if (!spielt) { if (druck('a', B(0))) { this.app.padWahl(0); } const y = st(g.axes[1] || 0) + (B(13) ? 1 : 0) - (B(12) ? 1 : 0); if (druck('hoch', y < -0.5)) { this.app.padWahl(-1); } if (druck('tief', y > 0.5)) { this.app.padWahl(1); } if (druck('b', B(1))) { this.app.padWahl(9); } } }
        if (!spielt) { this.pad.forEach(p => { if (p.el) { p.el.style.display = 'none'; } }); return; }
        [[0, [0, 6], 4], [1, [7], 5]].forEach(([i, kn, sprung]) => {
            const p = this.pad[i]; let ax = g ? st(g.axes[i * 2] || 0) : 0, ay = g ? st(g.axes[i * 2 + 1] || 0) : 0; if (!i) { ax += tx; ay += ty; } const l = Math.hypot(ax, ay); if (l > 0.01) { p.da = performance.now(); const v = (0.35 + l * 0.65) * innerHeight * 1.05 * dt; p.x = Math.max(10, Math.min(innerWidth - 10, p.x + ax * v)); p.y = Math.max(10, Math.min(innerHeight - 10, p.y + ay * v)); }
            const an = kn.some(B) || (!i && !!T.Space), id = 'pad' + i; if (g && druck('sp' + i, B(sprung)) && S.probleme.length) { const L = S.probleme.filter(q => !q.gehalten); if (L.length) { this.wahl = ((this.wahl || 0) + 1) % L.length; const q = this.B.zuSchirm(L[this.wahl].x, L[this.wahl].y); p.x = q.x; p.y = q.y; p.da = performance.now(); } }
            if (an && !this.z.has(id) && !this.knopf[id]) { p.da = performance.now(); this.runter(id, p.x, p.y, 'pad'); } else if (an && this.z.has(id)) { this.zieh(id, p.x, p.y); } else if (!an && this.z.has(id)) { this.hoch(id); } this.knopf[id] = an; const zeig = p.da && performance.now() - p.da < 5000; if (zeig && !p.el) { p.el = document.createElement('div'); p.el.className = 'padzeiger z' + i; document.getElementById('ueber').appendChild(p.el); } if (p.el) { p.el.style.display = zeig ? '' : 'none'; p.el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'; p.el.classList.toggle('zu', an); }
        }); if (g && druck('b2', B(1))) { S.arme.forEach(a => { if (a.z === 'greift' && !a.gezogen) { a.gezogen = true; a.wieder = 1; a.weg = 0; R.lasse(S, a.i, 0, 0); } }); }
    }
}
