/* Light and materials. One shader for everything solid: every room has its own lamp that cannot shine through walls, soft shadows from the
   coarse 3D picture of the furniture, moonlight outside, water below, glowing tips of the arms, fire. All values per room come from a tiny texture. */
import * as T from '../lib/three.module.js';
import * as H from './haus.js';

export const RB = 18;                                         // columns: 14 rooms, shaft per floor 14..16, 17 = outside
export const raumDaten = new Float32Array(RB * 3 * 4);        // row 0 lamp rgb + 1; row 1 fire, fireX, smoke, water; row 2 pipes: power, net, cooling, tint
const raumTex = new T.DataTexture(raumDaten, RB, 3, T.RGBAFormat, T.FloatType); raumTex.needsUpdate = true;
export function raumNeu() { raumTex.needsUpdate = true; }

export const U = {
    uZeit: { value: 0 }, uHausInv: { value: new T.Matrix4() }, uRaum: { value: raumTex }, uTafel: { value: null }, uVox: { value: null }, uVoxMin: { value: new T.Vector3() }, uVoxGr: { value: new T.Vector3(1, 1, 1) },
    uSpitze: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uSpitzeF: { value: new T.Color(0.25, 0.95, 0.85) },
    uMond: { value: new T.Color(0.32, 0.5, 0.72) }, uMondR: { value: new T.Vector3(-0.45, 0.6, 0.35).normalize() }, uHimmel: { value: new T.Color(0.05, 0.1, 0.16) }, uMorgen: { value: 0 }, uBlitz: { value: 0 }, uDisco: { value: 0 }, uStufe: { value: 2 }
};

export const LICHT_GLSL = /* glsl */`
    uniform float uZeit, uMorgen, uBlitz, uDisco, uStufe; uniform mat4 uHausInv; uniform sampler2D uRaum, uTafel; uniform highp sampler3D uVox; uniform vec3 uVoxMin, uVoxGr, uMond, uMondR, uHimmel, uSpitzeF; uniform vec4 uSpitze[8];
    float zufall(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float rauschen(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(zufall(i), zufall(i + vec2(1, 0)), f.x), mix(zufall(i + vec2(0, 1)), zufall(i + vec2(1, 1)), f.x), f.y); }
    int zimmer(vec3 p, out vec3 mitte) {
        mitte = vec3(0.0); if (p.x < -13.6 || p.x > 13.6 || p.z > 1.25 || p.z < -2.75) { return 17; }
        int s = p.x < -7.4 ? 0 : p.x < -1.2 ? 1 : p.x < 1.2 ? -1 : p.x < 7.4 ? 2 : 3; float cx = s == 0 ? -10.5 : s == 1 ? -4.3 : s == 2 ? 4.3 : s == 3 ? 10.5 : 0.0;
        if (p.y >= -0.02 && p.y < 11.1) { float e = min(2.0, floor((p.y + 0.02) / 3.7)); mitte = vec3(cx, e * 3.7, 0.0); return s < 0 ? 14 + int(e) : int(e) * 4 + s; }
        if (p.y > -4.9 && p.y < -1.1 && (s == 0 || s == 3)) { mitte = vec3(cx, -4.85, 0.0); return s == 0 ? 12 : 13; }
        return 17;
    }
    float vox(vec3 p) { return texture(uVox, (p - uVoxMin) / uVoxGr).r; }
    float kaustik(vec2 p) { p *= 0.9; float t = uZeit * 0.55, a = 0.0; vec2 q = p; for (int i = 0; i < 3; i++) { q += vec2(sin(t + q.y * 1.7), cos(t * 0.9 + q.x * 1.5)) * 0.55; a += 1.0 / (0.35 + abs(sin(q.x + q.y))); } return pow(a * 0.18, 3.0); }
    /* light on a point: hp = position in the house, wp = in the world, n = normal in the world, v = to the eye */
    vec3 beleuchte(vec3 alb, vec3 hp, vec3 wp, vec3 n, vec3 v, float rau, float met, float huelle) {
        vec3 m; int r = zimmer(hp + n * 0.14, m); vec3 aus = vec3(0.0); vec3 F0 = mix(vec3(0.04), alb, met), dif = alb * (1.0 - met); float glanz = exp2(10.0 * (1.0 - rau) + 1.0);
        vec4 feu = vec4(0.0); float rauch = 0.0;
        if (r < 17) {
            vec4 la = texelFetch(uRaum, ivec2(r, 0), 0); feu = texelFetch(uRaum, ivec2(r, 1), 0); rauch = feu.z;
            vec3 lp = m + vec3(0.0, 3.2, -0.55), L = lp - hp; float d2 = dot(L, L), d = sqrt(d2); L /= d;
            float sch = 1.0; if (uStufe > 0.5) { float o = 0.0; int N = uStufe > 1.5 ? 7 : 4; float w = zufall(gl_FragCoord.xy) * 0.6 + 0.4, len = min(d - 0.35, 2.7); for (int i = 0; i < N; i++) { float t = 0.16 + len * (float(i) + w) / float(N); o += vox(hp + n * 0.1 + L * t); } sch = exp(-o * (uStufe > 1.5 ? 1.05 : 1.8)); }
            float ndl = max(0.0, (dot(n, L) + huelle) / (1.0 + huelle)), att = 1.0 / (0.55 + d2 * 0.17); vec3 h = normalize(L + v); float sp = pow(max(0.0, dot(n, h)), glanz) * (glanz + 8.0) * 0.012 * (1.0 - rau * 0.7);
            aus += la.rgb * att * sch * (dif * ndl * 1.75 + F0 * sp * ndl * 2.2);
            // light bouncing around in the room, darker in the corners
            float ex = min(3.1 - abs(hp.x - m.x), 1.2); ex = r >= 14 ? 1.0 : ex; float ey = min(hp.y - m.y, 3.7 - (hp.y - m.y)), ez = hp.z + 2.6, ao = mix(0.45, 1.0, smoothstep(-0.05, 0.75, ex)) * mix(0.5, 1.0, smoothstep(-0.05, 0.6, ey)) * mix(0.55, 1.0, smoothstep(-0.05, 0.7, ez));
            float o2 = uStufe > 0.5 ? vox(hp + n * 0.22) + vox(hp + n * 0.5) * 0.7 : 0.3; ao *= exp(-o2 * 0.75);
            aus += dif * (la.rgb * 0.34 * ao * (0.75 + 0.25 * n.y)) + dif * uHimmel * (0.35 + 0.65 * smoothstep(-2.6, 1.0, hp.z)) * ao * 1.1;
            if (feu.x > 0.001) { float fl = 0.8 + 0.2 * sin(uZeit * 11.0 + hp.x * 2.0) * sin(uZeit * 7.3); vec3 fp = vec3(feu.y, m.y + 0.75, -0.3), fL = fp - hp; float fd = dot(fL, fL); aus += (dif * max(0.0, dot(n, fL / sqrt(fd)) * 0.7 + 0.3) + F0 * 0.3) * vec3(3.4, 1.15, 0.22) * feu.x * fl / (0.5 + fd * 0.35); }
            // front edge catches a little light from outside
            aus += dif * uMond * 0.22 * max(0.0, n.z) * smoothstep(0.2, 1.1, hp.z);
        } else if (wp.y > -0.6) {
            float nl = max(0.0, dot(n, uMondR)); vec3 h = normalize(uMondR + v); aus += uMond * (dif * nl * 1.25 + F0 * pow(max(0.0, dot(n, h)), glanz) * nl * 2.0) + dif * uHimmel * (0.85 + 0.5 * n.y);
            aus += dif * vec3(1.0, 0.45, 0.22) * uMorgen * (0.35 + 0.65 * max(0.0, n.x * 0.4 + n.y * 0.3 + 0.3));
        } else {
            float t = -0.55 - wp.y; aus += dif * vec3(0.05, 0.24, 0.3) * (0.55 + 0.45 * n.y) * exp(-t * 0.12); aus += dif * vec3(0.12, 0.5, 0.52) * kaustik(wp.xz * 0.8 + wp.y * 0.3) * max(0.0, n.y * 0.7 + 0.3) * exp(-t * 0.22) * 0.8;
            aus += dif * vec3(0.5, 0.2, 0.08) * uMorgen * 0.4;
        }
        for (int i = 0; i < 8; i++) { vec4 s = uSpitze[i]; if (s.w > 0.01) { vec3 L = s.xyz - wp; float d2 = dot(L, L); if (d2 < 16.0) { float a = s.w / (0.35 + d2 * 1.1) * (1.0 - d2 / 16.0); aus += uSpitzeF * a * (dif * (max(0.0, dot(n, L) / sqrt(d2 + 0.01)) * 0.8 + 0.2) + F0 * 0.35); } } }
        aus += dif * uBlitz * vec3(0.75, 0.85, 1.1) * (r < 17 ? 0.35 * smoothstep(-2.0, 1.0, hp.z) : 1.2 * max(0.15, n.y * 0.6 + 0.4));
        if (rauch > 0.01) { float q = rauch * smoothstep(-0.4, 2.6, hp.y - m.y + rauch * 1.6) * 0.72; aus = mix(aus, vec3(0.10, 0.095, 0.09) * (0.35 + texelFetch(uRaum, ivec2(r, 0), 0).g) + vec3(0.5, 0.16, 0.03) * feu.x * 0.5 / (0.6 + 0.10 * dot(hp.xy - vec2(feu.y, m.y + 0.8), hp.xy - vec2(feu.y, m.y + 0.8))), q * 0.86); }
        return aus;
    }
    vec3 wasserDunst(vec3 c, vec3 wp, vec3 hp) { vec3 m; if (wp.y < -0.55 && zimmer(hp, m) == 17) { float weg = max(0.0, 1.4 - wp.z) * 0.085 + max(0.0, -0.55 - wp.y) * 0.03; vec3 tief = mix(vec3(0.012, 0.115, 0.15), vec3(0.004, 0.03, 0.055), clamp((-0.55 - wp.y) / 7.0, 0.0, 1.0)); return mix(tief, c, exp(-weg)); } return c; }
`;
const VS = /* glsl */`
    #include <common>
    attribute vec4 art; attribute vec3 color; varying vec3 vF, vN, vW, vH; varying vec4 vA; varying vec2 vU; varying vec4 vZ; uniform float uZeit; uniform mat4 uHausInv;
    #ifdef USE_INSTANCING
        attribute vec4 zusatz; attribute vec4 zuv;
    #else
        uniform vec4 uZusatz, uZuv;
    #endif
    #ifdef HAUT
        attribute vec4 haut; varying vec4 vHaut;
    #endif
    void main() {
        #ifdef HAUT
            vHaut = haut;
        #endif
        vec3 p = position; vec3 n = normal; mat4 mm = modelMatrix; vU = uv;
        #ifdef USE_INSTANCING
            mm = modelMatrix * instanceMatrix; vZ = zusatz; vU = uv * zuv.zw + zuv.xy;
        #else
            vZ = uZusatz; vU = uv * uZuv.zw + uZuv.xy;
        #endif
        if (art.w > 2.5 && art.w < 3.5) { float h = art.z; p.x += sin(uZeit * 0.9 + p.y * 0.8 + p.z * 2.0 + p.x * 0.5) * h * 0.28; p.z += cos(uZeit * 0.7 + p.y * 0.6 + p.x) * h * 0.16; }
        vec4 w = mm * vec4(p, 1.0); vW = w.xyz; vH = (uHausInv * w).xyz; vN = normalize(mat3(mm) * n); vF = color; vA = art; gl_Position = projectionMatrix * viewMatrix * w;
    }`;
const FS = /* glsl */`
    precision highp float; precision highp sampler3D; varying vec3 vF, vN, vW, vH; varying vec4 vA; varying vec2 vU; varying vec4 vZ;
    ${LICHT_GLSL}
    #ifdef HAUT
        varying vec4 vHaut; uniform float uTrocken[9], uTarn[9], uStrom; uniform vec3 uFarbeA, uFarbeB, uFarbeC, uLeucht; uniform float uMuster;
    #endif
    void main() {
        vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW); if (!gl_FrontFacing) { n = -n; }
        vec3 alb = vF; float rau = vA.x, met = vA.y, glut = vA.z; int k = int(vA.w + 0.5); vec3 e = vec3(0.0); vec2 udx = dFdx(vU), udy = dFdy(vU); vec3 m; int r = zimmer(vH + n * 0.05, m); float st = r < 17 ? clamp(texelFetch(uRaum, ivec2(r, 0), 0).a, 0.0, 1.0) : 1.0;
        if (k == 3) { glut = 0.0; } glut *= 1.0 - vZ.w; if (r == 17 && k == 6) { st = texelFetch(uRaum, ivec2(17, 0), 0).a; }
        if (k == 1 || k == 6 || k == 7) { vec4 t = textureGrad(uTafel, vU, udx, udy); if (t.a < 0.35) { discard; } alb *= t.rgb; }
        if (k == 2) { // pipe: id in the green channel of the glow colour is not needed, the kind sits in the roughness
            vec4 z = texelFetch(uRaum, ivec2(min(r, 17), 2), 0); float an = rau < 0.15 ? z.x : rau < 0.25 ? z.y : z.z, t = fract(vU.x * (rau < 0.25 ? 0.55 : 0.35) - uZeit * (rau < 0.15 ? 1.3 : rau < 0.25 ? 1.9 : 0.5)); float pu = smoothstep(0.0, 0.08, t) * smoothstep(rau < 0.25 ? 0.32 : 0.75, 0.1, t); e = alb * (0.12 + pu * 1.25) * an; alb *= 0.35; rau = 0.4; glut = 0.0;
        }
        if (k == 4 || k == 6) { glut *= st; if (k == 4 && r < 17) { alb = mix(alb, normalize(texelFetch(uRaum, ivec2(r, 0), 0).rgb + 0.001), 0.35); } }
        e += alb * glut;
        #ifdef HAUT
            // vHaut: along the arm 0..1, angle around (0 = side of the suckers), length in metres, number of the arm
            int ai = int(vHaut.w + 0.5); float tr = uTrocken[ai], ta = uTarn[ai], un = smoothstep(0.5, 0.95, cos(vHaut.y)); vec2 fl = vec2(vHaut.z * 2.4, vHaut.y * 1.35 + vHaut.w * 3.0);
            vec2 zi = floor(fl), zf = fract(fl); float fleck = 0.0, ring = 0.0; for (int j = -1; j <= 1; j++) { for (int i = -1; i <= 1; i++) { vec2 q = vec2(float(i), float(j)); float z = zufall(zi + q + vHaut.w); vec2 o = q + vec2(zufall(zi + q + 3.1), zufall(zi + q + 7.7)) * 0.8 - zf; float d = length(o), R = 0.18 + z * 0.24; fleck = max(fleck, smoothstep(R, R * 0.72, d)); ring = max(ring, smoothstep(R + 0.05, R, d) * smoothstep(R - 0.16, R - 0.03, d) * step(0.45, z)); } }
            alb = mix(uFarbeA, uFarbeB, smoothstep(0.1, 0.95, vHaut.x)); float mu = fleck * (1.0 - un); if (uMuster > 3.5) { alb = 0.55 + 0.45 * cos(6.283 * (vHaut.z * 0.22 - uZeit * 0.18 + vec3(0.0, 0.33, 0.67))); mu *= 0.3; } else if (uMuster > 2.5) { mu = step(0.5, fract(vHaut.z * 0.9)) * (1.0 - un); } else if (uMuster > 1.5) { mu = smoothstep(0.35, 0.5, abs(fract(vHaut.y * 0.955) - 0.5) * 2.0) * step(0.5, fract(vHaut.z * 1.6 + floor(vHaut.y * 0.955) * 0.5)); } else if (uMuster > 0.5) { mu = step(0.5, fract(vHaut.z * 0.75 + vHaut.y * 0.16)); }
            alb = mix(alb, uFarbeC, mu * 0.75); alb = mix(alb, uFarbeB * 0.7 + 0.22, un * 0.75); rau = mix(0.22, 0.85, tr); float pu = pow(0.5 + 0.5 * sin(vHaut.z * 1.3 - uZeit * 2.2 + vHaut.w), 3.0); e += uLeucht * ring * (1.0 - un) * (0.10 + 0.55 * pu) * (1.0 - tr) * (1.0 - ta);
            float gr = dot(alb, vec3(0.33)); alb = mix(alb, vec3(gr) * vec3(1.25, 1.12, 0.92) * 0.8 + 0.12, tr * 0.85); float ri = smoothstep(0.45, 0.5, rauschen(vec2(vHaut.z * 9.0, vHaut.y * 6.0))) * tr; alb *= 1.0 - ri * 0.4;
            alb = mix(alb, mix(vec3(0.05, 0.22, 0.07), vec3(0.14, 0.42, 0.12), rauschen(fl * 2.5)), ta * 0.92); if (uStrom > 0.0) { float bz = smoothstep(0.86, 1.0, rauschen(vec2(vHaut.z * 3.0 - uZeit * 16.0, vHaut.y * 2.0 + uZeit * 9.0))); e += vec3(0.7, 1.5, 3.2) * bz * uStrom; }
            float rim = pow(1.0 - max(0.0, dot(n, v)), 2.6); e += (uFarbeB * 0.5 + uLeucht * 0.35) * rim * 0.32 * (1.0 - tr * 0.7) * (1.0 - ta * 0.6); met = 0.0; if (vW.y >= -0.55) { e += alb * vec3(0.34, 0.2, 0.2) * (1.0 - ta) * (0.6 + 0.4 * max(0.0, n.z)); } if (vW.y < -0.55) { float o = clamp((-0.55 - vW.y) * 0.8, 0.0, 1.0); e += alb * alb * vec3(1.25, 1.0, 1.0) * (0.55 + 0.75 * max(0.0, n.y * 0.55 + n.z * 0.45)) * o; }
        #endif
        // zusatz: x heat, y highlight, z whitening flash, w wet / dirty
        if (vZ.x > 0.0) { float g = vZ.x * (0.82 + 0.18 * sin(uZeit * 9.0 + vW.x * 3.0)); e += mix(vec3(1.5, 0.12, 0.0), vec3(3.6, 1.5, 0.25), g) * g * g * (0.35 + 0.65 * (1.0 - abs(dot(n, v)))) * 1.3; alb = mix(alb, vec3(0.5, 0.05, 0.01), g * 0.6); }
        vec3 c = beleuchte(alb, vH, vW, n, v, rau, met, 0.18) + e;
        if (vZ.y > 0.0) { float f = pow(1.0 - max(0.0, dot(n, v)), 2.2); c += vec3(0.35, 1.0, 0.9) * f * vZ.y * 1.6; }
        c = mix(c, vec3(1.4), vZ.z);
        #ifdef GLAS
            float f = pow(1.0 - max(0.0, dot(n, v)), 3.0); c = c * 0.4 + vec3(0.25, 0.5, 0.6) * f * 0.6; gl_FragColor = vec4(wasserDunst(c, vW, vH), GLAS + f * 0.5); return;
        #endif
        gl_FragColor = vec4(wasserDunst(c, vW, vH), 1.0);
    }`;

function uni(mehr) { return Object.assign({}, U, { uZusatz: { value: new T.Vector4() }, uZuv: { value: new T.Vector4(0, 0, 1, 1) } }, mehr); }
export const fest = new T.ShaderMaterial({ uniforms: uni(), vertexShader: VS, fragmentShader: FS });
export const beidseitig = new T.ShaderMaterial({ uniforms: uni(), vertexShader: VS, fragmentShader: FS, side: T.DoubleSide });
export const glas = new T.ShaderMaterial({ uniforms: uni(), defines: { GLAS: '0.10' }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false });
export const HU = { uTrocken: { value: new Array(9).fill(0) }, uTarn: { value: new Array(9).fill(0) }, uStrom: { value: 0 }, uFarbeA: { value: new T.Color('#a3204f') }, uFarbeB: { value: new T.Color('#ff6f52') }, uFarbeC: { value: new T.Color('#6a1547') }, uLeucht: { value: new T.Color(0.25, 1.0, 0.9) }, uMuster: { value: 0 } };
export const haut = new T.ShaderMaterial({ uniforms: uni(HU), defines: { HAUT: 1 }, vertexShader: VS, fragmentShader: FS });
export function teil(geo, mat) {                              // single moving part with its own extra values
    const m = new T.Mesh(geo, mat || fest); m.zusatz = new T.Vector4(); m.zuv = new T.Vector4(0, 0, 1, 1); m.frustumCulled = false;
    m.onBeforeRender = function (r, s, c, g, mt) { mt.uniforms.uZusatz.value = m.zusatz; mt.uniforms.uZuv.value = m.zuv; mt.uniformsNeedUpdate = true; }; return m;
}
export class Satz extends T.InstancedMesh {                   // many of one kind in one drawing call
    constructor(geo, n, mat) { const g = geo.clone(); super(g, mat || fest, n); this.z = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.z.setUsage(T.DynamicDrawUsage); g.setAttribute('zusatz', this.z); const u = new Float32Array(n * 4); for (let i = 0; i < n; i++) { u[i * 4 + 2] = u[i * 4 + 3] = 1; } this.zuvA = new T.InstancedBufferAttribute(u, 4); g.setAttribute('zuv', this.zuvA); this.frustumCulled = false; this.max = n; this.count = 0; this.instanceMatrix.setUsage(T.DynamicDrawUsage); }
    beginn() { this.count = 0; } dazu(m, a, b, c, d) { if (this.count >= this.max) { return; } const i = this.count++; this.setMatrixAt(i, m); this.z.setXYZW(i, a || 0, b || 0, c || 0, d || 0); } ende() { this.instanceMatrix.needsUpdate = true; this.z.needsUpdate = true; }
}
