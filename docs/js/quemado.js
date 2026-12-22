// Lo que los rayos de los ojos queman en el piso: una línea seguida, para escribir o dibujar
import * as THREE from 'three';
import { J } from './j.js';
const N = 5000;
export class Quemado {
  constructor() {
    const g = this.g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(N * 4 * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.P = at('position', 3); this.S = at('aS', 2); this.L = at('aL', 4); const I = new Uint16Array(N * 6); for (let i = 0; i < N; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
    this.t = { value: 0 }; const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.onBeforeCompile = s => {
      s.uniforms.uT = this.t; s.vertexShader = 'attribute vec2 aS; attribute vec4 aL; varying vec2 vS; varying vec4 vL; varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = aS; vL = aL; vW = position.xz;');
      s.fragmentShader = 'uniform float uT; varying vec2 vS; varying vec4 vL; varying vec2 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `float w = vL.y; vec2 q = vec2(vS.x - clamp(vS.x, 0.0, vL.x), vS.y), z = vW / w; float d = length(q) / w + 0.07 * sin(z.x * 3.1 + sin(z.y * 2.3)) + 0.05 * sin(z.y * 5.3 + z.x * 1.7); if (d > 0.93 || (vL.z > 0.5 && vS.x < 0.0 && d > 0.5)) discard;
        float ed = max(0.0, uT - vL.w), hot = exp(-ed * 0.55), c = 1.0 - smoothstep(0.3, 0.62, d); vec3 frio = mix(vec3(0.012, 0.008, 0.007), vec3(0.62, 0.1, 0.012) * (0.8 + 0.2 * sin(uT * 1.3 + vW.x * 2.0 + vW.y * 1.4)), c);
        diffuseColor.rgb = mix(frio, mix(vec3(0.5, 0.05, 0.0), vec3(1.0, 0.72, 0.3), c), hot);`); };
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 1; J.escena.add(this.m); this.n = 0; this.u = null; this.t0 = performance.now();
  }
  traza(p, w) {   // sigue la línea hasta p; si el rayo brincó lejos, empieza otra
    let a = this.u, junto = !!a; if (a) { const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < w * 0.55) return; if (d > Math.max(3, w * 30)) { a = null; junto = false; } } const b = { x: p.x, z: p.z }; a ??= b; const L = Math.hypot(b.x - a.x, b.z - a.z), ex = L ? (b.x - a.x) / L : 1, ez = L ? (b.z - a.z) / L : 0, i = this.n++ % N; this.t.value = (performance.now() - this.t0) / 1000;
    for (let k = 0; k < 4; k++) { const f = k > 1, l = k % 2 ? 1 : -1, o = f ? b : a, s = f ? w : -w, j = i * 4 + k; this.P.setXYZ(j, o.x + ex * s - ez * l * w, 0.012, o.z + ez * s + ex * l * w); this.S.setXY(j, f ? L + w : -w, l * w); this.L.setXYZW(j, L, w, junto ? 1 : 0, this.t.value); }
    for (const x of [this.P, this.S, this.L]) { x.addUpdateRange(i * 4 * x.itemSize, 4 * x.itemSize); x.needsUpdate = true; } this.g.setDrawRange(0, Math.min(this.n, N) * 6); this.m.visible = true; this.u = b;
  }
  corta() { this.u = null; }
  limpiar() { this.n = 0; this.u = null; this.g.setDrawRange(0, 0); this.m.visible = false; }
  update() { if (this.m.visible) this.t.value = (performance.now() - this.t0) / 1000; }
}
