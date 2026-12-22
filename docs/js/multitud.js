// La gente que está lejos se dibuja toda de un jalón, con una figura sencilla que camina y corre; de cerca es la persona completa
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { J } from './j.js';
const V = (...a) => new THREE.Vector3(...a), N = 260, _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _p = V(), _s = V(1, 1, 1), _q = new THREE.Quaternion(), _c = new THREE.Color(), UP = V(0, 1, 0);
// color: 0 piel, 1 ropa, 2 pantalón, 3 pelo, 4 zapato. miembro: 0 torso, 1-2 piernas, 3-4 brazos, 5 pelo largo
function figura() {
  const l = [], pon = (g, color, miembro, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { g = g.index ? g.toNonIndexed() : g; g.scale(sx, sy, sz).translate(x, y, z); const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = color; a[i * 2 + 1] = miembro; } g.setAttribute('aP', new THREE.BufferAttribute(a, 2)); g.deleteAttribute('uv'); l.push(g); }, cil = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 6, 1, true);
  pon(new THREE.LatheGeometry([[0.001, -0.06], [0.15, -0.05], [0.155, 0.1], [0.18, 0.4], [0.05, 0.54]].map(p => new THREE.Vector2(...p)), 9), 1, 0, 0, 0, 0, 1, 1, 0.68); pon(cil(0.045, 0.05, 0.12), 0, 0, 0, 0.575); pon(new THREE.SphereGeometry(0.128, 9, 7), 0, 0, 0, 0.72, 0, 0.92, 1.1, 0.98); pon(new THREE.SphereGeometry(0.137, 9, 5, 0, 6.2832, 0, 1.45), 3, 0, 0, 0.735, -0.014, 0.97, 1.1, 1.02); pon(new THREE.BoxGeometry(0.24, 0.3, 0.09), 3, 5, 0, 0.62, -0.09);
  for (const s of [1, -1]) { const p = s > 0 ? 1 : 2, b = s > 0 ? 3 : 4; pon(cil(0.078, 0.055, 0.44), 2, p, s * 0.085, -0.26); pon(cil(0.055, 0.04, 0.4), 2, p, s * 0.085, -0.68); pon(new THREE.BoxGeometry(0.085, 0.07, 0.21), 4, p, s * 0.085, -0.865, 0.045); pon(cil(0.055, 0.043, 0.29), 1, b, s * 0.21, 0.32); pon(cil(0.041, 0.031, 0.24), 0, b, s * 0.21, 0.06); pon(new THREE.SphereGeometry(0.045, 5, 4), 0, b, s * 0.21, -0.09); }
  return mergeGeometries(l);
}
export class Multitud {
  constructor() {
    const g = figura(), at = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.A = at(4); this.col = [at(3), at(3), at(3), at(3)]; g.setAttribute('aI', this.A); this.col.forEach((c, i) => g.setAttribute('aC' + i, c));
    const m = new THREE.MeshStandardMaterial({ roughness: 0.62, fog: false }); m.onBeforeCompile = s => {
      s.vertexShader = `attribute vec2 aP; attribute vec4 aI; attribute vec3 aC0; attribute vec3 aC1; attribute vec3 aC2; attribute vec3 aC3; varying vec3 vCo; vec2 gira(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }\n` + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float mi = aP.y, f = aI.x + ((mi == 2.0 || mi == 3.0) ? 3.14159 : 0.0), an = 0.0, ro = 0.0, piv = 0.0; if (mi > 0.5 && mi < 2.5) { an = -sin(f) * mix(0.34, 0.72, aI.z) * aI.y; ro = max(0.0, cos(f)) * mix(0.5, 1.25, aI.z) * aI.y; piv = -0.04; } else if (mi > 2.5 && mi < 4.5) { an = mix(-sin(f) * 0.42 * aI.y, -2.75 + 0.25 * sin(f * 2.0), aI.z); piv = 0.455; }
        objectNormal.yz = gira(objectNormal.yz, an + (position.y < -0.48 ? ro : 0.0));`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (mi > 0.5 && mi < 2.5 && transformed.y < -0.475) { transformed.y += 0.48; transformed.yz = gira(transformed.yz, ro); transformed.y -= 0.48; } if (mi > 0.5 && mi < 4.5) { transformed.y -= piv; transformed.yz = gira(transformed.yz, an); transformed.y += piv; } if (mi > 4.5) transformed *= aI.w > 0.5 ? 1.0 : 0.0;
        vCo = aP.x < 0.5 ? aC0 : aP.x < 1.5 ? aC1 : aP.x < 2.5 ? aC2 : aP.x < 3.5 ? aC3 : vec3(0.02, 0.017, 0.014);`);
      s.fragmentShader = 'varying vec3 vCo;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = vCo;'); };
    this.m = new THREE.InstancedMesh(g, m, N); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; J.escena.add(this.m); this.quien = []; this.R = 14; this.n = this.cerca = 0;
  }
  empieza() { this.R = Math.max(7, Math.min(J.yo.vr ? 17 : 34, this.R + (this.cerca > (J.yo.vr ? 15 : 34) ? -0.4 : 0.1))); this.n = this.cerca = 0; }
  // decide si b va sencillo o completo; lo que tenga heridas, armas o esté contigo siempre va completo
  revisa(b, ojo) {
    const quieto = b.rag && b.caido && b.rag.quieto > 1.2 && !b.rag.fijo && !b.dentro, p = b.rag ? b.rag.centro : b, d = Math.hypot(p.x - ojo.x, (p.y || 0) - (b.rag ? 0 : 0) - ojo.y, p.z - ojo.z), entero = !b.p.faltan.size && !b.partido && !b.pedazos && !b.abierto, puede = entero && (b.rag ? quieto && d > 24 : !b.caido && !(b.ame > 0) && !(b.clavado > 0) && !(b.dolor > 0) && !b.arma && !b.silla && !b.baila && !b.enCarro && J.bots.con !== b && (b.modo === 'anillo' || b.modo === 'huye' || b.modo === 'libre')), si = puede && d > this.R + (b.lejano ? -0.7 : 0.7) && this.n < N; if (!si) this.cerca++;
    if (si !== !!b.lejano) { b.lejano = si; const g = b.p.grupo; g.visible = !si; if (si) g.updateMatrixWorld = () => { }; else { delete g.updateMatrixWorld; if (!b.rag) { b.poner(); b.p.acomodar(); } } } return si;
  }
  pinta(b) {
    const i = this.n++, o = b.p.o; if (b.rag) { const P = b.rag.p; _y.copy(P[2]).add(P[3]).sub(P[0]).sub(P[1]).normalize(); _x.subVectors(P[2], P[3]).normalize(); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z).setPosition(_p.copy(P[0]).add(P[1]).multiplyScalar(0.5)); this.A.setXYZW(i, 0, 0, 0, o.mujer ? 1 : 0); }
    else { _m.compose(_p.set(b.x, 0.9, b.z), _q.setFromAxisAngle(UP, b.a), _s); const v = b.vista ??= { x: b.x, z: b.z, a: 0 }; const an = Math.min(0.2, Math.hypot(b.x - v.x, b.z - v.z)); v.x = b.x; v.z = b.z; v.a += ((an > 0.0005 ? 1 : 0) - v.a) * 0.15; this.A.setXYZW(i, b.p.paso, v.a, b.modo === 'huye' ? 1 : 0, o.mujer ? 1 : 0); }
    this.m.setMatrixAt(i, _m); if (this.quien[i] !== b) { this.quien[i] = b; this.pc = true; [o.piel, o.ropa, o.estilo === 3 ? o.piel : o.pantalon, o.colorPelo].forEach((c, k) => { _c.set(c); this.col[k].setXYZ(i, _c.r, _c.g, _c.b); }); }
  }
  acaba() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (!this.n) return; m.instanceMatrix.needsUpdate = this.A.needsUpdate = true; if (this.pc) { this.pc = false; for (const c of this.col) c.needsUpdate = true; } }
}
