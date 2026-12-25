/* Sky, city, sea and sea bed: everything around the house. */
import * as T from '../lib/three.module.js';
import * as H from './haus.js';
import { U, LICHT_GLSL, fest, beidseitig, Satz, teil } from './licht.js';
import { Bau } from './bau.js';

export const W = { uStadt: { value: 1 }, uSturm: { value: 0 }, uNebel: { value: 0 }, uMondOrt: { value: new T.Vector2(72, 44.8) }, uMondHell: { value: 1 } };
const HIMMEL = /* glsl */`
    uniform float uStadt, uSturm, uNebel, uMondHell; uniform vec2 uMondOrt;
    float fbm(vec2 p) { float a = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { a += k * rauschen(p); p = p * 2.03 + vec2(7.1, 3.7); k *= 0.5; } return a; }
    vec3 grund(float h) { vec3 n = mix(vec3(0.022, 0.095, 0.135), vec3(0.004, 0.012, 0.035), smoothstep(0.0, 0.75, h)); n = mix(n, vec3(0.012, 0.02, 0.03), uSturm * 0.7); vec3 m = mix(vec3(1.35, 0.52, 0.2), vec3(0.16, 0.2, 0.42), smoothstep(0.0, 0.42, h)); m = mix(m, vec3(0.05, 0.1, 0.27), smoothstep(0.4, 1.0, h)); return mix(n, m, uMorgen); }
    vec3 stadt(vec3 c, vec2 p, float lage, float tief) {
        float b = 3.4 + lage * 1.6, k = floor(p.x / b), z = zufall(vec2(k, lage * 7.0)), h = (4.0 + z * z * 24.0) * (1.0 - lage * 0.16) * (0.55 + 0.45 * sin(k * 0.21 + lage)) + 2.0; vec2 q = vec2(fract(p.x / b), p.y + 0.55);
        float dach = z > 0.75 ? 1.3 * (1.0 - abs(q.x - 0.5) * 2.2) : 0.0; if (q.x > 0.05 && q.x < 0.95 && q.y < h + dach) {
            vec3 w = mix(vec3(0.010, 0.035, 0.05), grund(0.08), tief); vec2 g = vec2(q.x * 6.0, q.y * 1.35), i = floor(g), f = fract(g); float an = step(0.62 + 0.25 * lage * 0.3, zufall(i + vec2(k * 13.0, lage * 31.0))) * step(0.28, f.x) * step(f.x, 0.78) * step(0.3, f.y) * step(f.y, 0.75) * step(q.y, h - 0.4);
            float fl = 0.75 + 0.25 * sin(uZeit * 0.2 + z * 60.0); w += an * mix(vec3(1.3, 0.72, 0.28), vec3(0.4, 0.95, 1.0), step(0.82, zufall(i * 1.7 + k))) * (1.0 - tief * 0.75) * uStadt * fl * (1.0 - uMorgen * 0.8);
            c = w; if (z > 0.8 && q.y > h - 0.6 + dach * 0.9) { c += vec3(1.8, 0.1, 0.08) * (0.5 + 0.5 * sin(uZeit * 1.6 + z * 40.0)) * uStadt; }
        } return c;
    }
    vec3 himmel(vec2 p, float genau) {
        float h = clamp((p.y + 0.55) / 105.0, 0.0, 1.0); vec3 c = grund(h);
        vec2 s = p * 0.55; vec2 i = floor(s); float z = zufall(i); if (z > 0.955) { vec2 o = fract(s) - 0.5 - (vec2(zufall(i + 3.0), zufall(i + 9.0)) - 0.5) * 0.6; c += vec3(0.8, 0.95, 1.1) * smoothstep(0.13, 0.0, length(o)) * (0.45 + 0.55 * sin(uZeit * (0.6 + z) + z * 90.0)) * (1.0 - uMorgen) * (1.0 + (1.0 - uStadt) * 2.5) * smoothstep(0.02, 0.3, h); }
        if (uStadt < 0.5) { vec2 s2 = p * 1.7, j = floor(s2); float z2 = zufall(j + 50.0); if (z2 > 0.93) { c += vec3(0.8, 0.95, 1.1) * smoothstep(0.2, 0.0, length(fract(s2) - 0.5)) * 0.8 * (1.0 - uStadt); } c += vec3(0.10, 0.13, 0.22) * pow(fbm(vec2(p.x * 0.03 + p.y * 0.035, p.y * 0.05 - p.x * 0.02)), 3.0) * (1.0 - uStadt) * 4.0; }
        vec2 m = p - uMondOrt; float d = length(m); vec3 mf = vec3(1.0, 1.12, 1.08) * uMondHell * (1.0 - uMorgen * 0.75); float sch = 1.0 - uSturm * 0.65; if (d < 8.0) { float k = fbm(m * 0.28 + 4.0), k2 = smoothstep(0.52, 0.6, rauschen(m * 0.42 + 9.0)); c = mix(c, mf * (0.95 + 0.42 * k - 0.24 * k2) * smoothstep(8.0, 7.7, d) * 1.25, smoothstep(8.0, 7.75, d) * sch); } c += mf * vec3(0.32, 0.62, 0.7) * (0.30 * exp(-d * 0.09) + 0.10 * exp(-d * 0.028)) * sch;
        vec2 w = vec2(p.x * 0.021 + uZeit * (0.006 + uSturm * 0.035), p.y * 0.05); float n = fbm(w + fbm(w * 1.7 + uZeit * 0.004) * 0.6), dichte = smoothstep(0.50 - uSturm * 0.24, 0.86 - uSturm * 0.2, n) * smoothstep(0.02, 0.2, h); vec3 wo = mix(vec3(0.02, 0.05, 0.075), vec3(0.42, 0.72, 0.8), 0.75 * exp(-d * 0.045) * sch) * (0.5 + n * 0.7); wo = mix(wo, mix(vec3(1.0, 0.42, 0.25), vec3(0.45, 0.25, 0.38), h * 2.0), uMorgen); wo += vec3(0.8, 0.9, 1.2) * uBlitz * n * 1.6; c = mix(c, wo, dichte * 0.85);
        vec2 so = p - vec2(-64.0, -9.0 + uMorgen * 20.0); float sd = length(so); c += uMorgen * (vec3(3.4, 1.6, 0.6) * smoothstep(7.4, 7.0, sd) + vec3(1.2, 0.42, 0.12) * exp(-sd * 0.05));
        if (genau > 0.5) { c = stadt(c, p + vec2(13.0, -1.6), 2.0, 0.72); c = stadt(c, p + vec2(5.0, -0.6), 1.0, 0.42); c = stadt(c, p, 0.0, 0.12); }
        c = mix(c, mix(vec3(0.05, 0.16, 0.2), vec3(1.0, 0.5, 0.3), uMorgen), (0.35 + uNebel * 0.5) * exp(-max(0.0, p.y + 0.55) * (0.16 - uNebel * 0.09)));
        return c;
    }`;
const uni = () => Object.assign({}, U, W);
export function baueMeer(szene) {
    const kopf = 'precision highp float; precision highp sampler3D; varying vec3 w;' + LICHT_GLSL + HIMMEL, vs = 'varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }';
    const h = new T.Mesh(new T.PlaneGeometry(460, 220), new T.ShaderMaterial({ uniforms: uni(), vertexShader: vs, fragmentShader: kopf + 'void main() { gl_FragColor = vec4(himmel(w.xy, 1.0), 1.0); }', depthWrite: false })); h.position.set(0, 80, -160); h.renderOrder = -10; h.frustumCulled = false; szene.add(h);
    const o = new T.Mesh(new T.PlaneGeometry(460, 161.6, 1, 1), new T.ShaderMaterial({
        uniforms: uni(), vertexShader: vs, fragmentShader: kopf + `
        void main() { vec3 v = normalize(w - cameraPosition); float d = length(w - cameraPosition), t = uZeit; vec2 p = w.xz; float k = 1.0 / (1.0 + d * 0.012);
            vec2 g = vec2(0.0); float st = 1.0 + uSturm * 2.6; g += (vec2(rauschen(p * vec2(0.9, 0.35) + t * vec2(0.5, 0.2)), rauschen(p * vec2(0.7, 0.4) - t * vec2(0.3, 0.35) + 9.0)) - 0.5) * 0.24; g += (vec2(rauschen(p * vec2(2.6, 1.1) + t * 0.8), rauschen(p * vec2(2.2, 1.3) - t * 0.7 + 5.0)) - 0.5) * 0.16; g *= k * st;
            vec3 n = normalize(vec3(g.x, 1.0, g.y)), r = reflect(v, n); r.y = abs(r.y) + 0.01; float s = (-160.0 - w.z) / min(-0.05, r.z); vec2 ziel = vec2(w.x + r.x * s, -0.55 + r.y * s); vec3 c = himmel(ziel, 0.0);
            float sp = 0.0; vec3 lc = vec3(0.0); float kx = floor(ziel.x / 3.4); lc += mix(vec3(1.3, 0.7, 0.28), vec3(0.3, 0.9, 1.0), step(0.7, zufall(vec2(kx, 3.0)))) * step(0.45, zufall(vec2(kx, 0.0))) * exp(-ziel.y * 0.075) * 0.55 * uStadt * (1.0 - uMorgen);
            c += lc; float f = 0.06 + 0.94 * pow(1.0 - max(0.0, dot(-v, n)), 5.0); vec3 tief = mix(vec3(0.006, 0.05, 0.065), vec3(0.16, 0.11, 0.12), uMorgen); c = mix(tief, c, clamp(f * 1.5 + 0.1, 0.0, 1.0));
            float haus = exp(-pow(max(0.0, abs(w.x) - 13.0), 2.0) * 0.05) * exp((w.z - 1.6) * 0.16); c += vec3(1.0, 0.6, 0.28) * haus * 0.10 * (0.4 + rauschen(p * vec2(1.6, 0.5) + t)); if (uSturm > 0.1) { float sch = smoothstep(0.66, 0.8, rauschen(p * vec2(0.35, 0.9) + vec2(t * 1.4, 0.0))) * smoothstep(0.5, 0.7, rauschen(p * 3.0)); c += vec3(0.3, 0.42, 0.46) * sch * uSturm * k; }
            c = mix(c, mix(vec3(0.045, 0.15, 0.19), vec3(1.0, 0.5, 0.3), uMorgen), smoothstep(40.0, 190.0, d) * (0.55 + uNebel * 0.3)); c += vec3(0.5, 0.6, 0.8) * uBlitz * 0.25; gl_FragColor = vec4(c, 1.0); }`
    })); o.rotation.x = -Math.PI / 2; o.position.set(0, H.MEER, 1.6 - 80.8); o.frustumCulled = false; szene.add(o);
    // the cut through the water: a clear front with light falling in
    const s = new T.Mesh(new T.PlaneGeometry(70, 14, 340, 4), new T.ShaderMaterial({
        uniforms: uni(), transparent: true, depthWrite: false, vertexShader: `uniform float uZeit, uSturm; varying vec3 w; varying float o; void main() { vec3 p = position; float ob = smoothstep(6.0, 7.0, p.y); w = (modelMatrix * vec4(p, 1.0)).xyz; float a = 0.045 + uSturm * 0.16; w.y += ob * a * (sin(w.x * 1.3 + uZeit * 1.7) + sin(w.x * 2.9 - uZeit * 2.3) * 0.5 + sin(w.x * 0.45 + uZeit) * (0.6 + uSturm)); o = -0.55 - w.y + ob * a * 1.0; o = 14.0 * (1.0 - uv.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
        fragmentShader: 'varying float o;' + kopf + `void main() { float t = o; float st = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i); float x = w.x * (0.35 + fi * 0.22) + t * (0.16 + fi * 0.05) + uZeit * (0.05 + fi * 0.035); st += pow(rauschen(vec2(x, fi * 9.0 + uZeit * 0.12)), 3.0); } vec3 c = mix(vec3(0.015, 0.17, 0.215), vec3(0.004, 0.03, 0.06), smoothstep(0.0, 6.5, t)); c = mix(c, vec3(0.30, 0.17, 0.16), uMorgen * exp(-t * 0.4)); float a = 0.09 + 0.13 * smoothstep(0.0, 7.0, t); c += vec3(0.12, 0.55, 0.55) * st * 0.35 * exp(-t * 0.25);
            float l = smoothstep(0.10, 0.0, t) ; c = mix(c, mix(vec3(0.55, 1.25, 1.2), vec3(1.5, 0.9, 0.6), uMorgen), l * 0.8); a = max(a, l * 0.75); c += vec3(0.15, 0.6, 0.6) * exp(-t * 2.2) * 0.28; gl_FragColor = vec4(c, a + st * 0.05); }`
    })); s.position.set(0, H.MEER - 7, 1.62); s.renderOrder = 6; s.frustumCulled = false; szene.add(s);
    return { himmel: h, oben: o, schnitt: s, grund: meeresgrund(szene) };
}
function zz(n) { let s = n; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
export function bodenHoehe(x, z) { return H.GRUND + 0.28 * Math.sin(x * 0.42 + 1) + 0.16 * Math.sin(x * 1.1 + z * 0.8) + (z < -4 ? (-4 - z) * 0.1 : 0) - 0.1; }
function meeresgrund(szene) {
    const g = new T.PlaneGeometry(70, 26, 150, 44); g.rotateX(-Math.PI / 2); g.translate(0, 0, 1.6 - 13); const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3), art = new Float32Array(n * 4), r = zz(77);
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, bodenHoehe(x, z)); const q = 0.75 + 0.25 * Math.sin(x * 3 + Math.sin(z * 4)) * 0.5 + r() * 0.12; col[i * 3] = 0.62 * q; col[i * 3 + 1] = 0.5 * q; col[i * 3 + 2] = 0.34 * q; art[i * 4] = 0.95; } g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('art', new T.BufferAttribute(art, 4)); const sand = teil(g); szene.add(sand);
    const b = new Bau(); b.dicht = false; const rn = zz(4321);
    // cut face of the ground with its layers
    b.farbe('#c9a873', 0.95).kasten(0, H.GRUND - 0.62, 1.52, 70, 0.9, 0.1, 0); b.farbe('#8f6a45', 0.95).kasten(0, H.GRUND - 1.2, 1.55, 70, 0.5, 0.1, 0); b.farbe('#5b4a3f', 0.95).kasten(0, H.GRUND - 2.2, 1.56, 70, 1.6, 0.1, 0);
    for (let i = 0; i < 70; i++) { const x = (rn() - 0.5) * 52, z = -rn() * 9 + 0.6, s = 0.14 + rn() * rn() * 1.1; if (Math.abs(x) < 4.5 && z > -2.5) { continue; } b.farbe(['#3f5560', '#4c6470', '#35505a', '#5f6d63'][rn() * 4 | 0], 0.9).schieb(x, bodenHoehe(x, z) + s * 0.25, z, rn(), rn() * 6, rn()); b.kugel(0, 0, 0, s, 0.6 + rn() * 0.4, 0.8 + rn() * 0.5, 7); if (rn() < 0.5) { b.farbe('#ff6f61', 0.8).kugel(s * 0.4, s * 0.5, s * 0.3, s * 0.22); } b.zurueck(); }
    for (let i = 0; i < 95; i++) { const x = (rn() < 0.5 ? -1 : 1) * (5.5 + rn() * 20), z = -rn() * 8 - 0.6, h = 1.2 + rn() * 3.6; if (Math.abs(x) > 7 && Math.abs(x) < 13.8 && z > -3 && h > 1.9) { continue; } tang(b, x, bodenHoehe(x, z), z, h, rn); }
    for (let i = 0; i < 26; i++) { const x = (rn() - 0.5) * 40, z = -rn() * 5 + 0.7; if (Math.abs(x) < 4) { continue; } koralle(b, x, bodenHoehe(x, z), z, rn); }
    // things that were thrown in long before our time
    b.farbe('#6d7f78', 0.6, 0.4).schieb(11.6, bodenHoehe(11.6, -0.6) + 0.35, -0.4, 0, 0.4, 0.5).kasten(0, 0, 0, 0.9, 1.2, 0.7); b.farbe('#22343a').kasten(0, 0.15, 0.36, 0.7, 0.5, 0.02, 0).zurueck();
    b.farbe('#8a5a3c', 0.9).schieb(-13.4, bodenHoehe(-13.4, -1) + 0.3, -1, 0, 0.5, 1.35).rolle(0, 0, 0, 0.42, 1.1); b.farbe('#4a3a30', 0.7, 0.5).ring(0, 0.3, 0, 0.43, 0.04, Math.PI / 2).ring(0, -0.3, 0, 0.43, 0.04, Math.PI / 2).zurueck();
    b.farbe('#5d6b70', 0.6, 0.6); b.schieb(8.8, H.GRUND + 0.55, -0.2, 0, 0.3, -0.5).rolle(0, 0.1, 0, 0.09, 1.7).ring(0, 1.05, 0, 0.18, 0.05).kasten(0, 0.65, 0, 0.9, 0.1, 0.1).ring(0, -0.35, 0, 0.62, 0.09, 0, 0, Math.PI).zurueck();
    b.farbe('#7fd6c2', 0.2, 0, 0.12); b.schieb(-9.2, H.GRUND + 0.3, 0.6, 0, 0, 1.25).rolle(0, 0, 0, 0.16, 0.5).rolle(0, 0.38, 0, 0.06, 0.3); b.farbe('#8a5a3c').rolle(0, 0.56, 0, 0.065, 0.1).farbe('#f6f1e6').rolle(0, 0, 0, 0.09, 0.36).zurueck();
    // buoy
    const bo = new Bau(); bo.farbe('#e8412f', 0.45).dreh(0, 0, 0, [[0, -0.5], [0.5, -0.45], [0.56, -0.1], [0.5, 0.05], [0.16, 0.1], [0.13, 0.95], [0, 0.98]]).farbe('#f6f1e6', 0.5).dreh(0, 0.02, 0, [[0.565, -0.3], [0.575, -0.12]]).farbe('#ffd36a', 0.4, 0, 3).kugel(0, 1.05, 0, 0.13); const boje = teil(bo.fertig()); boje.position.set(14.45, H.MEER + 0.1, 0.4); szene.add(boje);
    const alles = teil(b.fertig(), beidseitig); szene.add(alles);
    // fish and jellyfish
    const f = new Bau(); f.dicht = false; f.farbe('#ff9f4a', 0.4).kugel(0, 0, 0, 0.16, 0.62, 0.34).farbe('#ffd36a', 0.4).umriss(-0.13, 0, -0.01, [[0, 0], [-0.17, 0.12], [-0.12, 0], [-0.17, -0.12]], 0.02, 0).farbe('#10202a', 0.2).kugel(0.1, 0.03, 0.045, 0.018).kugel(0.1, 0.03, -0.045, 0.018);
    const fische = new Satz(f.fertig(), 46, beidseitig); szene.add(fische); const schwarm = []; for (let i = 0; i < 46; i++) { schwarm.push({ g: i % 3, a: rn() * 6.3, r: 0.4 + rn() * 1.1, h: (rn() - 0.5) * 1.1, v: 0.8 + rn() * 0.5, s: 0.6 + rn() * 0.8 }); }
    const q = new Bau(); q.dicht = false; q.farbe('#ff8fc7', 0.3, 0, 0.9).dreh(0, 0, 0, [[0.02, 0.3], [0.2, 0.26], [0.32, 0.08], [0.34, -0.04], [0.28, -0.02], [0.18, 0.05], [0, 0.08]]); q.farbe('#ffc4e4', 0.4, 0, 0.55, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; q.rohr([[Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.24, -0.35, Math.sin(a) * 0.2], [Math.cos(a) * 0.14, -0.75, Math.sin(a) * 0.14]], 0.014, true, 8, 4); }
    const quallen = new Satz(q.fertig(), 6, beidseitig); szene.add(quallen);
    const m = new T.Matrix4(), po = new T.Vector3(), qu = new T.Quaternion(), sk = new T.Vector3(), e = new T.Euler();
    return { boje, bewege(t) {
        fische.beginn(); schwarm.forEach(k => { const c = [[-4.6, -2.6, -4.5], [5.0, -3.4, -5], [Math.sin(t * 0.05) * 11, -6.2, -3.4]][k.g], a = t * 0.24 * k.v + k.a, R = k.g === 2 ? 2.4 : 2.8; po.set(c[0] + Math.cos(a) * R * (0.7 + k.r * 0.5), c[1] + k.h + Math.sin(a * 2 + k.a) * 0.25, c[2] + Math.sin(a) * 1.5); e.set(0, -a - Math.PI / 2 + Math.sin(t * 9 * k.v + k.a) * 0.16, 0); fische.dazu(m.compose(po, qu.setFromEuler(e), sk.setScalar(k.s * 1.5))); }); fische.ende();
        quallen.beginn(); for (let i = 0; i < 6; i++) { const pu = 1 + 0.16 * Math.sin(t * 1.6 + i * 2); po.set([-16.5, -14.8, 15.1, 17.2, -18.6, 19.4][i] + Math.sin(t * 0.13 + i) * 0.6, [-2.2, -4.4, -2.4, -4.6, -2.6, -5.5][i] + Math.sin(t * 0.21 + i * 1.7) * 0.7, -2.6 - (i % 3)); quallen.dazu(m.compose(po, qu.setFromEuler(e.set(0, i, Math.sin(t * 0.4 + i) * 0.2)), sk.set(pu, 2 - pu, pu).multiplyScalar(0.8 + (i % 3) * 0.3))); } quallen.ende();
        boje.position.y = H.MEER + 0.12 + Math.sin(t * 1.3) * 0.07; boje.rotation.z = Math.sin(t * 0.9) * 0.13;
    } };
}
function tang(b, x, y, z, h, rn) {
    const f = [[0.07, 0.30, 0.22], [0.10, 0.36, 0.20], [0.05, 0.24, 0.27], [0.20, 0.30, 0.10]][rn() * 4 | 0], n = 7, br = 0.07 + rn() * 0.09, a = rn() * 6.28, st = b.pos.length / 3, dx = Math.cos(a), dz = Math.sin(a), sch = (rn() - 0.5) * 0.5;
    for (let i = 0; i <= n; i++) { const t = i / n, w = br * (1 - t * t * 0.85) * (i % 2 ? 1.25 : 0.9); for (const s of [-1, 1]) { b.pos.push(x + dx * w * s + sch * t * t * h * 0.4, y + t * h, z + dz * w * s); b.nor.push(-dz * 0.8, 0.45, dx * 0.8); const l = 0.55 + t * 0.9; b.col.push(f[0] * l, f[1] * l, f[2] * l); b.art.push(0.7, 0, t * t * h * 0.3, 3); b.uv.push(0, 0); } if (i) { const q = st + i * 2; b.idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
}
function koralle(b, x, y, z, rn) {
    const f = ['#ff6f61', '#ffb74a', '#c86bd6', '#ff8fb0'][rn() * 4 | 0]; b.farbe(f, 0.8, 0, 0.05); if (rn() < 0.5) { for (let i = 0; i < 6; i++) { const a = rn() * 6.28, l = 0.25 + rn() * 0.5; b.rohr([[x, y - 0.05, z], [x + Math.cos(a) * l * 0.35, y + l * 0.6, z + Math.sin(a) * l * 0.3], [x + Math.cos(a) * l * 0.6, y + l * 1.2, z + Math.sin(a) * l * 0.4]], 0.045, true, 6, 6).kugel(x + Math.cos(a) * l * 0.6, y + l * 1.2, z + Math.sin(a) * l * 0.4, 0.065); } }
    else { for (let i = 0; i < 4; i++) { const r = 0.1 + rn() * 0.16, h = 0.2 + rn() * 0.45, ox = (rn() - 0.5) * 0.6; b.dreh(x + ox, y - 0.05, z + (rn() - 0.5) * 0.3, [[r * 0.6, 0], [r * 0.75, h * 0.7], [r, h], [r * 0.7, h], [r * 0.5, h * 0.6]], 12); } }
}
export { HIMMEL };
