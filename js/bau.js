/* Building kit: shapes are written into one big geometry with colours, material values and texture places in the vertices.
   art = (roughness, metal, glow, kind). Kinds: 0 plain, 1 picture from the board, 2 pipe with pulse, 3 sways under water, 4 lamp of the room,
   5 glass, 6 screen/picture that glows with the power of the room, 7 picture that always glows. */
import * as T from '../lib/three.module.js';

const rundCache = new Map();
function rundKasten(w, h, d, r, seg) {                       // box with rounded edges: a grid per face, pushed onto the rounding
    const k = [w, h, d, r, seg].map(v => v.toFixed(3)).join(); let g = rundCache.get(k); if (g) { return g; }
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4); const pos = [], nor = [], uv = [], idx = [], n = seg + 1, halb = [w / 2, h / 2, d / 2];
    const stufen = a => { const o = []; for (let i = 0; i <= seg; i++) { o.push(-a + r * (1 - Math.cos(i / seg * Math.PI / 2)) * 1); } for (let i = seg; i >= 0; i--) { o.push(a - r * (1 - Math.cos(i / seg * Math.PI / 2))); } return o; };
    [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, 1], [2, 1, 0, -1], [0, 2, 1, 1], [0, 2, 1, -1]].forEach(([a, b, c, s]) => {
        const A = stufen(halb[a]), B = stufen(halb[b]), st = pos.length / 3, m = A.length;
        for (let j = 0; j < m; j++) { for (let i = 0; i < m; i++) {
            const p = [0, 0, 0]; p[a] = A[i]; p[b] = B[j]; p[c] = halb[c] * s;
            const q = p.map((v, x) => Math.max(-halb[x] + r, Math.min(halb[x] - r, v))), e = p.map((v, x) => v - q[x]), l = Math.hypot(...e) || 1;
            for (let x = 0; x < 3; x++) { nor.push(e[x] / l); pos.push(q[x] + e[x] / l * r); } uv.push(i / (m - 1), j / (m - 1));
        } }
        for (let j = 0; j < m - 1; j++) { for (let i = 0; i < m - 1; i++) { const q = st + j * m + i; idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } }
    });
    for (let i = 0; i < idx.length; i += 3) {                // turn every triangle outwards
        const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [0, 1, 2].map(x => pos[b + x] - pos[a + x]), v = [0, 1, 2].map(x => pos[c + x] - pos[a + x]);
        const k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (k[0] * (nor[a] + nor[b] + nor[c]) + k[1] * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + k[2] * (nor[a + 2] + nor[b + 2] + nor[c + 2]) < 0) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; }
    }
    g = { pos, nor, uv, idx }; rundCache.set(k, g); return g;
}
function roh(geo) { const g = { pos: geo.attributes.position.array, nor: geo.attributes.normal.array, uv: geo.attributes.uv ? geo.attributes.uv.array : null, idx: geo.index ? geo.index.array : null }; if (!g.idx) { g.idx = []; for (let i = 0; i < g.pos.length / 3; i++) { g.idx.push(i); } } return g; }
const formCache = new Map();
function form(k, fn) { let g = formCache.get(k); if (!g) { const geo = fn(); g = roh(geo); formCache.set(k, g); } return g; }

const _c = new T.Color(), _v = new T.Vector3(), _n = new T.Vector3(), _m = new T.Matrix4(), _nm = new T.Matrix3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3();
export function lin(f) { _c.set(f); return [_c.r, _c.g, _c.b]; }

export class Bau {
    constructor() { this.pos = []; this.nor = []; this.col = []; this.art = []; this.uv = []; this.idx = []; this.m = new T.Matrix4(); this.st = []; this.f = [1, 1, 1]; this.a = [0.7, 0, 0, 0]; this.klotz = []; this.dicht = true; }
    farbe(f, rau, metall, glut, art) { this.f = lin(f); this.a = [rau === undefined ? 0.7 : rau, metall || 0, glut || 0, art || 0]; return this; }
    schieb(x, y, z, rx, ry, rz, s) { this.st.push(this.m.clone()); _m.compose(_v.set(x || 0, y || 0, z || 0), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.setScalar(s || 1)); this.m.multiply(_m); return this; }
    zurueck() { this.m.copy(this.st.pop()); return this; }
    netz(g, x, y, z, rx, ry, rz, sx, sy, sz, uvr) {
        _m.compose(_v.set(x || 0, y || 0, z || 0), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0)), _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz)); _m.premultiply(this.m); _nm.getNormalMatrix(_m);
        const st = this.pos.length / 3, n = g.pos.length / 3; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let i = 0; i < n; i++) {
            _v.set(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]).applyMatrix4(_m); this.pos.push(_v.x, _v.y, _v.z);
            x0 = Math.min(x0, _v.x); y0 = Math.min(y0, _v.y); z0 = Math.min(z0, _v.z); x1 = Math.max(x1, _v.x); y1 = Math.max(y1, _v.y); z1 = Math.max(z1, _v.z);
            _n.set(g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]).applyMatrix3(_nm).normalize(); this.nor.push(_n.x, _n.y, _n.z);
            this.col.push(this.f[0], this.f[1], this.f[2]); this.art.push(this.a[0], this.a[1], this.a[2], this.a[3]);
            const u = g.uv ? g.uv[i * 2] : 0, v = g.uv ? g.uv[i * 2 + 1] : 0; if (uvr) { this.uv.push(uvr[0] + (uvr[2] - uvr[0]) * u, uvr[1] + (uvr[3] - uvr[1]) * v); } else { this.uv.push(u, v); }
        }
        for (let i = 0; i < g.idx.length; i++) { this.idx.push(st + g.idx[i]); }
        if (this.dicht && this.a[3] !== 5) { this.klotz.push([x0, y0, z0, x1, y1, z1]); }
        return this;
    }
    // all positions are middles
    kasten(x, y, z, w, h, d, r, rz, ry, rx) { r = r === undefined ? 0.035 : r; if (r <= 0) { return this.netz(form('wuerfel', () => new T.BoxGeometry(1, 1, 1)), x, y, z, rx, ry, rz, w, h, d); } return this.netz(rundKasten(w, h, d, r, r > 0.09 ? 3 : 1), x, y, z, rx, ry, rz); }
    rolle(x, y, z, r, h, ax, seg, r2) { const s = seg || 20, q = r2 === undefined ? 1 : r2 / Math.max(r, 1e-6); return this.netz(form('zyl' + s + '_' + q.toFixed(3), () => new T.CylinderGeometry(q, 1, 1, s, 1)), x, y, z, ax === 'z' ? Math.PI / 2 : 0, 0, ax === 'x' ? Math.PI / 2 : 0, r, h, r); }
    kugel(x, y, z, r, sy, sz, seg) { const s = seg || 16; return this.netz(form('kug' + s, () => new T.SphereGeometry(1, s, Math.max(6, s * 0.7 | 0))), x, y, z, 0, 0, 0, r, r * (sy || 1), r * (sz || 1)); }
    kapsel(x, y, z, r, l, rz, rx) { const q = Math.round(l / r * 8) / 8; return this.netz(form('kap' + q, () => new T.CapsuleGeometry(1, q, 6, 14)), x, y, z, rx || 0, 0, rz || 0, r, r, r); }
    ring(x, y, z, R, r, rx, ry, bogen) { const q = (r / R).toFixed(3), b = bogen || Math.PI * 2; return this.netz(form('tor' + q + b.toFixed(2), () => new T.TorusGeometry(1, +q, 10, 28, b)), x, y, z, rx || 0, ry || 0, 0, R, R, R); }
    dreh(x, y, z, punkte, seg, rz, rx) { return this.netz(form('dre' + JSON.stringify(punkte) + (seg || 20), () => new T.LatheGeometry(punkte.map(p => new T.Vector2(p[0], p[1])), seg || 20)), x, y, z, rx || 0, 0, rz || 0); }
    rohr(punkte, r, glatt, seg, rund) {                      // tube through points; uv.x counts metres (pulse)
        const p = punkte.map(q => new T.Vector3(q[0], q[1], q[2])), k = glatt ? new T.CatmullRomCurve3(p, false, 'centripetal', 0.5) : eckig(p, Math.min(0.22, r * 4)), l = k.getLength(), n = seg || Math.max(4, Math.round(l * (glatt ? 5 : 3.2)));
        const g = roh(new T.TubeGeometry(k, n, r, rund || 7, false)), uv = new Float32Array(g.uv.length); for (let i = 0; i < uv.length; i += 2) { uv[i] = g.uv[i] * l; uv[i + 1] = g.uv[i + 1]; } return this.netz({ pos: g.pos, nor: g.nor, uv, idx: g.idx });
    }
    platte(x, y, z, w, h, rx, ry, rz, uvr) { return this.netz(form('platte', () => new T.PlaneGeometry(1, 1)), x, y, z, rx || 0, ry || 0, rz || 0, w, h, 1, uvr); }
    umriss(x, y, z, punkte, tiefe, r, rz, ry, rx) {          // extruded outline
        const s = new T.Shape(); punkte.forEach((p, i) => { if (!i) { s.moveTo(p[0], p[1]); } else if (p.length === 2) { s.lineTo(p[0], p[1]); } else { s.quadraticCurveTo(p[2], p[3], p[0], p[1]); } });
        const g = roh(new T.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: r > 0, bevelSize: r || 0, bevelThickness: r || 0, bevelSegments: 2, curveSegments: 8 })); return this.netz(g, x, y, z, rx || 0, ry || 0, rz || 0);
    }
    fertig() {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
        g.setAttribute('art', new T.Float32BufferAttribute(this.art, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); g.computeBoundingSphere(); return g;
    }
}
class Eckig extends T.CurvePath { getPoint(t, o) { return super.getPoint(t, o); } }
function eckig(p, r) {                                       // straight pieces with rounded corners
    const c = new Eckig(); let v = p[0];
    for (let i = 1; i < p.length; i++) { if (i === p.length - 1) { c.add(new T.LineCurve3(v, p[i])); break; } const a = p[i - 1], b = p[i], d = p[i + 1], q = Math.min(r, a.distanceTo(b) * 0.45, b.distanceTo(d) * 0.45), e = b.clone().add(a.clone().sub(b).setLength(q)), f = b.clone().add(d.clone().sub(b).setLength(q)); c.add(new T.LineCurve3(v, e)); c.add(new T.QuadraticBezierCurve3(e, b, f)); v = f; }
    return c;
}

/* The board: one big picture with all signs, labels, screens and papers. */
export class Tafel {
    constructor(gr) { this.gr = gr || 2048; this.c = document.createElement('canvas'); this.c.width = this.c.height = this.gr; this.x = this.c.getContext('2d'); this.px = 2; this.py = 2; this.zh = 0; this.x.textAlign = 'center'; this.x.textBaseline = 'middle'; }
    male(w, h, fn) {
        w = Math.ceil(w); h = Math.ceil(h); if (this.px + w + 4 > this.gr) { this.px = 2; this.py += this.zh + 4; this.zh = 0; } if (this.py + h > this.gr) { console.warn('Tafel voll'); return [0, 0, 0.01, 0.01]; }
        const x = this.x; x.save(); x.beginPath(); x.rect(this.px - 1, this.py - 1, w + 2, h + 2); x.clip(); x.translate(this.px, this.py); fn(x, w, h); x.restore();
        const r = [this.px / this.gr, 1 - (this.py + h) / this.gr, (this.px + w) / this.gr, 1 - this.py / this.gr]; this.px += w + 4; this.zh = Math.max(this.zh, h); return r;
    }
    textur() { const t = new T.CanvasTexture(this.c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }
}
/* Which space is filled: a coarse 3D picture of the furniture, used for soft shadows of the room lamps. */
export function raumgitter(klotz, min, gr, zelle) {
    const nx = Math.ceil(gr[0] / zelle), ny = Math.ceil(gr[1] / zelle), nz = Math.ceil(gr[2] / zelle), a = new Float32Array(nx * ny * nz);
    for (const k of klotz) {
        const i0 = Math.max(0, Math.floor((k[0] - min[0]) / zelle)), i1 = Math.min(nx - 1, Math.floor((k[3] - min[0]) / zelle)), j0 = Math.max(0, Math.floor((k[1] - min[1]) / zelle)), j1 = Math.min(ny - 1, Math.floor((k[4] - min[1]) / zelle)), l0 = Math.max(0, Math.floor((k[2] - min[2]) / zelle)), l1 = Math.min(nz - 1, Math.floor((k[5] - min[2]) / zelle));
        for (let l = l0; l <= l1; l++) { for (let j = j0; j <= j1; j++) { for (let i = i0; i <= i1; i++) {
            const u = (Math.min(k[3], min[0] + (i + 1) * zelle) - Math.max(k[0], min[0] + i * zelle)) / zelle, v = (Math.min(k[4], min[1] + (j + 1) * zelle) - Math.max(k[1], min[1] + j * zelle)) / zelle, w = (Math.min(k[5], min[2] + (l + 1) * zelle) - Math.max(k[2], min[2] + l * zelle)) / zelle, q = i + nx * (j + ny * l);
            a[q] = Math.min(1, a[q] + Math.max(0, u * v * w));
        } } }
    }
    const b = new Uint8Array(nx * ny * nz * 1); for (let q = 0; q < a.length; q++) { b[q] = a[q] * 255; }
    const t = new T.Data3DTexture(b, nx, ny, nz); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    return { textur: t, min: new T.Vector3(...min), gr: new T.Vector3(nx * zelle, ny * zelle, nz * zelle) };
}
