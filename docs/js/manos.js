// Manos con 25 articulaciones. Se doblan con los botones del control o siguen tus dedos si usas las manos sin control.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Obra, mate } from './obra.js';
import { TINTE } from './efectos.js';

const DEDOS = ['index', 'middle', 'ring', 'pinky'], TRAMOS = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
// Cada postura: [pulgar, índice, medio, anular, meñique]; en grados: [base, medio, punta, abrir hacia el lado]
export const POSTURAS = {
  relajada: [[8, 12, 12, 0], [14, 20, 12, 2], [20, 26, 14, 0], [24, 30, 16, -2], [26, 32, 18, -5]],
  abierta: [[-12, -4, 0, -10], [-4, 2, 2, 7], [-5, 2, 2, 1], [-4, 3, 2, -5], [-2, 4, 3, -12]],
  puno: [[34, 38, 42, 12], [78, 98, 58, 0], [82, 102, 60, 0], [82, 102, 60, 0], [80, 100, 58, 0]],
  apuntar: [[34, 40, 44, 12], [2, 3, 3, 0], [80, 100, 58, 0], [82, 102, 60, 0], [80, 100, 58, 0]],
  pinza: [[26, 16, 22, 14], [48, 44, 26, 0], [54, 50, 26, 0], [58, 62, 32, 0], [58, 66, 34, 0]],
  vaso: [[10, 10, 16, 2], [40, 38, 24, 2], [44, 42, 26, 0], [46, 46, 28, -1], [46, 50, 30, -3]],
  arma: [[26, 24, 30, 6], [22, 30, 16, 0], [64, 82, 46, 0], [66, 86, 48, 0], [66, 86, 48, 0]],
  gatillo: [[26, 24, 30, 6], [34, 56, 34, 0], [64, 82, 46, 0], [66, 86, 48, 0], [66, 86, 48, 0]],
};
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _r = Math.PI / 180;
let plantillas = null;
export function cargarManos() {
  const l = new GLTFLoader();
  return plantillas ??= Promise.all(['left', 'right'].map(h => l.loadAsync(new URL(`../modelos/mano-${h}.glb`, import.meta.url).href).then(g => g.scene))).then(([left, right]) => ({ left, right }));
}

export class Mano {
  constructor(escena, lado, material) {
    this.lado = lado; this.s = lado === 'left' ? -1 : 1; this.grupo = new THREE.Group();
    const orig = escena.getObjectByProperty('isSkinnedMesh', true), huesos = orig.skeleton.bones.map(b => { const n = new THREE.Bone(); n.name = b.name; n.position.copy(b.position); n.quaternion.copy(b.quaternion); this.grupo.add(n); return n; });
    this.malla = new THREE.SkinnedMesh(orig.geometry, material); this.malla.frustumCulled = false; this.grupo.add(this.malla); this.malla.bind(new THREE.Skeleton(huesos, orig.skeleton.boneInverses), orig.bindMatrix);
    this.h = Object.fromEntries(huesos.map(b => [b.name, b])); this.rep = Object.fromEntries(huesos.map(b => [b.name, { p: b.position.clone(), q: b.quaternion.clone() }]));
    // cadenas: cada articulación guardada respecto a la anterior, para doblar todo el dedo
    this.cadenas = [['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'], ...DEDOS.map(d => TRAMOS.map(t => `${d}-finger-${t}`))].map(ns => ns.map((n, i) => {
      const a = this.rep[n], base = i ? this.rep[ns[i - 1]] : null; if (!base) return { n, p: a.p, q: a.q }; const inv = base.q.clone().invert(); return { n, p: a.p.clone().sub(base.p).applyQuaternion(inv), q: inv.multiply(a.q) };
    }));
    this.v = POSTURAS.relajada.map(d => [...d]); this.meta = POSTURAS.relajada; this.aplicar();
  }
  postura(a, b, k = 0) { this.meta = b && k > 0 ? POSTURAS[a].map((d, i) => d.map((x, j) => x + (POSTURAS[b][i][j] - x) * k)) : POSTURAS[a]; }
  // Dedos por separado según el control: gatillo = índice, lateral = los otros tres, pulgar apoyado en la palanca
  control(gatillo, lateral, pulgar) {
    const P = POSTURAS, mz = (x, y, k) => x.map((v, i) => v + (y[i] - v) * k); const b = lateral > 0.5 && gatillo < 0.15 ? P.apuntar[1] : P.relajada[1];
    this.meta = [mz(mz(P.abierta[0], P.relajada[0], pulgar ? 1 : 0.55), P.puno[0], lateral * (pulgar ? 1 : 0.2)), mz(b, P.puno[1], gatillo), ...[2, 3, 4].map(i => mz(P.relajada[i], P.puno[i], lateral))];
  }
  update(dt) { const k = 1 - Math.exp(-dt * 20); let c = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const d = this.meta[i][j] - this.v[i][j]; c += Math.abs(d); this.v[i][j] += d * k; } if (c > 0.05 || this.seguia) { this.seguia = false; this.aplicar(); } }
  aplicar() {
    for (const n in this.h) { this.h[n].position.copy(this.rep[n].p); this.h[n].quaternion.copy(this.rep[n].q); }   // si venía siguiendo tus dedos, muñeca y palma regresan con el resto
    this.cadenas.forEach((c, i) => {
      const [a, b, p, lado] = this.v[i], ang = [a, b, p, 0]; let ant = null;
      c.forEach((x, j) => {
        const h = this.h[x.n]; if (ant) { h.position.copy(x.p).applyQuaternion(ant.quaternion).add(ant.position); h.quaternion.copy(ant.quaternion).multiply(x.q); } else { h.position.copy(x.p); h.quaternion.copy(x.q); }
        if (i === 0) _e.set(-ang[j] * _r * 0.85, j === 0 ? this.s * (lado + a * 0.6) * _r : 0, 0); else _e.set(-ang[j] * _r, j === 0 ? this.s * lado * _r : 0, 0);
        h.quaternion.multiply(_q.setFromEuler(_e)); ant = h;
      });
    });
  }
  seguir(articulaciones) {   // manos sin control: XRHand mueve cada hueso (grupo en el origen del espacio de referencia)
    const w = articulaciones.wrist, W = this.h.wrist, R = this.rep.wrist; if (!w) return; W.position.copy(w.position); W.quaternion.copy(w.quaternion); const inv = _q.copy(R.q).invert(); this.seguia = true;
    for (const n in this.h) if (n.endsWith('metacarpal')) { const j = articulaciones[n]; this.h[n].position.copy(this.rep[n].p).sub(R.p).applyQuaternion(inv).applyQuaternion(W.quaternion).add(W.position); if (j) this.h[n].quaternion.copy(j.quaternion); }
    // de tus dedos se toma solo el giro: el largo es siempre el de la mano dibujada, así no se estira
    for (const [i, c] of this.cadenas.entries()) { let ant = i ? this.h[`${DEDOS[i - 1]}-finger-metacarpal`] : null; for (const x of c) { const h = this.h[x.n], j = articulaciones[x.n]; if (ant) h.position.copy(this.largo(ant.name, x.n)).applyQuaternion(ant.quaternion).add(ant.position); if (j) h.quaternion.copy(j.quaternion); ant = h; } }
  }
  largo(a, b) { return (this.largos ??= {})[b] ??= this.rep[b].p.clone().sub(this.rep[a].p).applyQuaternion(this.rep[a].q.clone().invert()); }
  // Mano congelada en una postura, con la muñeca en el origen, para los personajes
  static hornear(escena, lado, postura) {
    const m = new Mano(escena, lado, new THREE.MeshBasicMaterial()); m.v = POSTURAS[postura].map(d => [...d]); m.aplicar(); m.grupo.updateMatrixWorld(true); m.malla.skeleton.update();
    const g = new THREE.BufferGeometry(), p = m.malla.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(), w = m.rep.wrist.p; for (let i = 0; i < p.count; i++) { m.malla.applyBoneTransform(i, v.fromBufferAttribute(p, i)); a.set([v.x - w.x, v.y - w.y, v.z - w.z], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(m.malla.geometry.index.clone()); g.computeVertexNormals(); return g;
  }
}
export const MUNECA = { left: new THREE.Vector3(-0.039, 0.056, 0.009), right: new THREE.Vector3(0.039, 0.056, 0.009) };

// Puño de la ropa, reloj… lo que rodea la muñeca en primera persona
export function manga(lado, { ropa = 0x202226, camisa = 0xf2f0ea, reloj = null, corta = false, piel = 0xeab68f } = {}) {
  const o = new Obra(), s = lado === 'left' ? -1 : 1, x = 0.036 * s, z = 0.006;
  const tubo = (y0, y1, r0, r1, c) => o.pon(new THREE.CylinderGeometry(r1, r0, y1 - y0, 28, 1, true), c, x, (y0 + y1) / 2, z, 0, 0, 0, 0.8, 1, 1.12);
  if (corta) { tubo(0.066, 0.21, 0.0275, 0.037, piel); o.bola(0.037, piel, x, 0.21, z, 0.8, 0.45, 1.12); }
  else {
    o.pon(new THREE.TorusGeometry(0.0315, 0.0035, 8, 32), camisa, x, 0.071, z, Math.PI / 2, 0, 0, 0.82, 1.14, 1); tubo(0.071, 0.095, 0.034, 0.035, camisa);
    o.pon(new THREE.TorusGeometry(0.038, 0.0042, 8, 32), ropa, x, 0.088, z, Math.PI / 2, 0, 0, 0.82, 1.14, 1); tubo(0.088, 0.205, 0.0415, 0.047, ropa); o.bola(0.047, ropa, x, 0.205, z, 0.8, 0.45, 1.12); for (let i = 0; i < 3; i++) o.bola(0.0042, 0xd9b463, x + 0.012 * s, 0.1 + i * 0.012, z + 0.0445, 1, 1, 0.6);
  }
  if (reloj) { const y = corta ? 0.082 : 0.0665, r = corta ? 0.031 : 0.034; o.pon(new THREE.TorusGeometry(r, 0.0042, 8, 36), reloj, x, y, z, Math.PI / 2, 0, 0, 0.82, 1.14, 1.9); o.cil(0.0165, 0.0165, 0.009, reloj, x + s * (r * 0.82 + 0.003), y, z, 0, 0, Math.PI / 2, 28); o.cil(0.0135, 0.0135, 0.0095, 0x10141c, x + s * (r * 0.82 + 0.0035), y, z, 0, 0, Math.PI / 2, 28); o.caja(0.001, 0.009, 0.0012, 0xffffff, x + s * (r * 0.82 + 0.009), y + 0.004, z); o.caja(0.001, 0.0012, 0.007, 0xffffff, x + s * (r * 0.82 + 0.009), y, z + 0.003); }
  return o.malla(mate({ roughness: 0.6, side: THREE.DoubleSide }));
}
// La sangre se queda pegada a la mano y a la manga: u.value va de 0 (limpia) a 1 (empapada); empieza por los dedos
export function ensucia(mat, u) {
  mat.onBeforeCompile = s => {
    s.uniforms.uSuc = u; s.uniforms.uCar = TINTE.carne; s.uniforms.uBor = TINTE.borde;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSuc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSuc = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSuc; uniform float uSuc; uniform vec3 uCar, uBor;
float azS(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float ruS(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(azS(i), azS(i + vec3(1, 0, 0)), f.x), mix(azS(i + vec3(0, 1, 0)), azS(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(azS(i + vec3(0, 0, 1)), azS(i + vec3(1, 0, 1)), f.x), mix(azS(i + vec3(0, 1, 1)), azS(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float gSuc = 0.0;`).replace('#include <color_fragment>', `#include <color_fragment>
if (uSuc > 0.004) { float n = ruS(vSuc * 62.0) * 0.62 + ruS(vSuc * 170.0) * 0.38, c = uSuc * 0.86 - max(0.0, vSuc.y + 0.02) * 2.4; gSuc = smoothstep(1.0 - c, 1.05 - c, n * 0.8 + 0.18); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uBor, uCar, smoothstep(0.35, 0.7, ruS(vSuc * 95.0 + 7.0))) * 0.85, gSuc * 0.96); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, gSuc);');
  }; mat.customProgramCacheKey = () => 'sucia'; return mat;
}
export const materialPiel = color => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xff7755), 0.35) });
