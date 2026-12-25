/* After the picture: glow, colour mood, vignette, fine grain. The scene is drawn into a half-float buffer with smoothing, then everything in few passes. */
import * as T from '../lib/three.module.js';
const VS = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function pass(fs, un) { return new T.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 u;' + fs, depthTest: false, depthWrite: false }); }
export class Nachbild {
    constructor(r) {
        this.r = r; this.szene = new T.Scene(); this.kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.tuch = new T.Mesh(new T.PlaneGeometry(2, 2)); this.tuch.frustumCulled = false; this.szene.add(this.tuch); this.N = 5; this.runter = []; this.hoch = []; this.samples = 4;
        this.hell = pass(`uniform sampler2D a; uniform vec2 p; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * p; vec3 q = min(texture2D(a, u + o).rgb, vec3(12.0)); c += q / (1.0 + max(q.r, max(q.g, q.b)) * 0.15); } c *= 0.25; float h = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.55, 1.5, h) , 1.0); }`, { a: { value: null }, p: { value: new T.Vector2() } });
        this.klein = pass(`uniform sampler2D a; uniform vec2 p; void main() { vec3 c = texture2D(a, u).rgb * 4.0; c += texture2D(a, u + p * vec2(-1.0, -1.0)).rgb + texture2D(a, u + p * vec2(1.0, -1.0)).rgb + texture2D(a, u + p * vec2(-1.0, 1.0)).rgb + texture2D(a, u + p).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`, { a: { value: null }, p: { value: new T.Vector2() } });
        this.gross = pass(`uniform sampler2D a, b; uniform vec2 p; uniform float s; void main() { vec3 c = vec3(0.0); c += texture2D(a, u + p * vec2(-2.0, 0.0)).rgb + texture2D(a, u + p * vec2(2.0, 0.0)).rgb + texture2D(a, u + p * vec2(0.0, -2.0)).rgb + texture2D(a, u + p * vec2(0.0, 2.0)).rgb; c += 2.0 * (texture2D(a, u + p * vec2(-1.0, 1.0)).rgb + texture2D(a, u + p).rgb + texture2D(a, u + p * vec2(1.0, -1.0)).rgb + texture2D(a, u - p).rgb); gl_FragColor = vec4(c / 12.0 * s + texture2D(b, u).rgb, 1.0); }`, { a: { value: null }, b: { value: null }, p: { value: new T.Vector2() }, s: { value: 0.9 } });
        this.ende = pass(`uniform sampler2D a, b; uniform float zeit, gefahr, grau, dunkel, morgen, seiten; uniform vec2 gr;
            vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
            void main() {
                vec2 q = u - 0.5; float d = dot(q, q); vec3 c; if (seiten > 0.5) { vec2 o = q * d * 0.008; c = vec3(texture2D(a, u + o).r, texture2D(a, u).g, texture2D(a, u - o).b); } else { c = texture2D(a, u).rgb; }
                c += texture2D(b, u).rgb * 0.36; c *= 1.12; c = film(c);
                float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, c * mix(vec3(0.72, 0.98, 1.16), vec3(1.10, 1.0, 0.88), smoothstep(0.05, 0.65, l)), 0.55);           // cool shadows, warm lights
                c = mix(c, vec3(l) * vec3(0.8, 0.95, 1.05), grau); c *= 1.0 - smoothstep(0.16, 0.62, d) * 0.62; c = mix(c, c * vec3(1.18, 0.72, 0.66), gefahr * smoothstep(0.05, 0.42, d));
                c = pow(c, vec3(1.0 / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy + zeit, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.022; gl_FragColor = vec4(c * (1.0 - dunkel), 1.0);
            }`, { a: { value: null }, b: { value: null }, zeit: { value: 0 }, gefahr: { value: 0 }, grau: { value: 0 }, dunkel: { value: 0 }, morgen: { value: 0 }, seiten: { value: 1 }, gr: { value: new T.Vector2() } });
    }
    groesse(w, h, samples) {
        w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (this.w === w && this.h === h && this.samples === samples && this.bild) { return; } this.w = w; this.h = h; this.samples = samples;
        [this.bild, ...this.runter, ...this.hoch].forEach(t => t && t.dispose()); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
        this.bild = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples, depthBuffer: true }); this.runter = []; this.hoch = [];
        let a = w, b = h; for (let i = 0; i < this.N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.runter.push(new T.WebGLRenderTarget(a, b, o)); if (i < this.N - 1) { this.hoch.push(new T.WebGLRenderTarget(a, b, o)); } }
    }
    lauf(mat, ziel) { this.tuch.material = mat; this.r.setRenderTarget(ziel); this.r.render(this.szene, this.kam); }
    male(szene, kamera) {
        const r = this.r; r.setRenderTarget(this.bild); r.clear(); r.render(szene, kamera);
        let q = this.bild; this.runter.forEach((t, i) => { const m = i ? this.klein : this.hell; m.uniforms.a.value = q.texture; m.uniforms.p.value.set(1 / q.width, 1 / q.height).multiplyScalar(i ? 1 : 0.5); this.lauf(m, t); q = t; });
        for (let i = this.N - 2; i >= 0; i--) { const m = this.gross; m.uniforms.a.value = q.texture; m.uniforms.b.value = this.runter[i].texture; m.uniforms.p.value.set(0.5 / q.width, 0.5 / q.height); this.lauf(m, this.hoch[i]); q = this.hoch[i]; }
        this.ende.uniforms.a.value = this.bild.texture; this.ende.uniforms.b.value = q.texture; this.lauf(this.ende, null);
    }
}
