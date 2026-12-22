// Hoyos de verdad en los personajes: el láser (o una bala) abre un túnel que avanza hasta salir por el otro lado.
// Cada hoyo se guarda en el espacio de su hueso, así sigue a la cabeza o al brazo aunque se mueva, se caiga o se separe.
import * as THREE from 'three';
import { mate } from './obra.js';
import { matPersona } from './personajes.js';
import { J } from './j.js';
const MAX = 8, V = (...a) => new THREE.Vector3(...a), PIEZAS = [1, 0, 2, 2, 3, 3, 4, 4, 5, 5, 2, 3], _m = new THREE.Matrix4(), _o = V(), _d = V(), _a = V(), _b = V(), _c = V(), _p = V(), _ray = new THREE.Ray();
function material() {
  const m = mate({ roughness: 0.62, side: THREE.DoubleSide }), v4 = () => Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, 0, 0)), u = m.userData.u = { hA: { value: v4() }, hB: { value: v4() }, hC: { value: Array.from({ length: MAX }, () => new THREE.Vector2(-1, 0)) } };
  m.customProgramCacheKey = () => 'hoyos'; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vLoc; varying float vHueso;\n' + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vHueso = skinIndex.x; vLoc = position; if (vHueso > 13.5) { vLoc = (inverse(getBoneMatrix(1.0)) * getBoneMatrix(vHueso) * vec4(position, 1.0)).xyz; vHueso = 1.0; }`);
    s.fragmentShader = `varying vec3 vLoc; varying float vHueso; uniform vec4 hA[${MAX}]; uniform vec4 hB[${MAX}]; uniform vec2 hC[${MAX}];\n` + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float borde = 0.0, brasa = 0.0; for (int i = 0; i < ${MAX}; i++) { if (abs(hC[i].x - vHueso) > 0.5) continue; vec3 q = vLoc - hA[i].xyz; float t = dot(q, hB[i].xyz), a = atan(q.y, q.x + q.z), d = length(q - hB[i].xyz * t) * (1.0 + 0.07 * sin(a * 5.0 + float(i)) ), r = hA[i].w; if (t > hB[i].w) continue; if (d < r) discard; float k = 1.0 - smoothstep(r, r * 1.35 + 0.006, d); borde = max(borde, k); brasa = max(brasa, k * hC[i].y); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = gl_FrontFacing ? mix(diffuseColor.rgb, vec3(0.09, 0.02, 0.13), borde * 0.9) : vec3(0.12, 0.03, 0.2);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.6, 0.42, 0.05) * brasa;');
  }; return m;
}
const tubo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), tapa = new THREE.CircleGeometry(1, 16).rotateY(Math.PI), pared = new THREE.MeshLambertMaterial({ color: 0x6a26a8, emissive: 0x1a0630, side: THREE.BackSide });
// Por dónde entra y por dónde sale el rayo, contra la forma exacta del cuerpo
function cruza(per, o, d) {
  const g = per.malla.geometry, I = g.index.array, P = g.attributes.position, S = g.attributes.skinIndex, R = []; per.grupo.updateWorldMatrix(true, true);
  for (let h = 0; h < 12; h++) { const b = per.esq.bones[h]; if (b.scale.x < 0.01) continue; _m.copy(b.matrixWorld).invert(); R[h] = { h, b, o: o.clone().applyMatrix4(_m), d: d.clone().transformDirection(_m), t0: 1e9, t1: -1e9 }; }
  for (let i = 0; i < I.length; i += 3) { const r = R[S.getX(I[i])]; if (!r) continue; _a.fromBufferAttribute(P, I[i]); if (_c.subVectors(_a, r.o).cross(r.d).lengthSq() > 0.06) continue; _b.fromBufferAttribute(P, I[i + 1]); _c.fromBufferAttribute(P, I[i + 2]); _ray.origin.copy(r.o); _ray.direction.copy(r.d); if (_ray.intersectTriangle(_a, _b, _c, false, _p)) { const t = _p.sub(r.o).dot(r.d); if (t > 0) { r.t0 = Math.min(r.t0, t); r.t1 = Math.max(r.t1, t); } } }
  let m = null; for (const r of R) if (r && r.t1 > 0 && r.t0 < (m?.t0 ?? 1e9)) m = r; return m;
}
export function precalentar(per) { const m = material(), a = per.malla.material; per.malla.material = m; J.renderer.compile(per.grupo, J.cam, J.escena); per.malla.material = a; precalentar.m = m; }   // para que el primer hoyo no dé tirón
function nuevo(per, o, d, radio) {
  const c = cruza(per, o, d); if (!c) return null; per.hoyos ??= []; if (per.hoyos.length >= MAX) quitarUno(per, per.hoyos.reduce((a, b) => a.r <= b.r ? a : b)); if (per.malla.material === matPersona) per.malla.material = material();
  const g = new THREE.Group(), t = new THREE.Mesh(tubo, pared), f = new THREE.Mesh(tapa, new THREE.MeshBasicMaterial({ color: 0x3a1060 })); g.add(t, f); const h = { hueso: c.h, pieza: PIEZAS[c.h], a: c.o.clone().addScaledVector(c.d, c.t0), d: c.d.clone(), largo: Math.max(0.02, c.t1 - c.t0), prof: 0.004, r: radio, calor: 0, g, t, f, b: c.b }; g.position.copy(h.a); g.quaternion.setFromUnitVectors(V(0, 0, 1), h.d); c.b.add(g); per.hoyos.push(h); pinta(per); return h;
}
function quitarUno(per, h) { h.g.removeFromParent(); h.f.material.dispose(); per.hoyos = per.hoyos.filter(x => x !== h); }
function pinta(per) {
  const u = per.malla.material.userData.u; if (!u) return; for (let i = 0; i < MAX; i++) { const h = per.hoyos[i]; if (!h) { u.hC.value[i].set(-1, 0); continue; } const pasa = h.prof >= h.largo; u.hA.value[i].set(h.a.x, h.a.y, h.a.z, h.r); u.hB.value[i].set(h.d.x, h.d.y, h.d.z, pasa ? 9 : h.prof); u.hC.value[i].set(h.hueso, h.calor); const e = Math.min(h.r * h.r * 4, h.largo * 0.2), fin = pasa ? h.largo - e : h.prof; h.t.visible = fin > e; h.t.position.z = e; h.t.scale.set(h.r * 1.08, h.r * 1.08, Math.max(0.001, fin - e)); h.f.visible = !pasa; h.f.position.z = h.prof; h.f.scale.setScalar(h.r * 1.08); h.f.material.color.setRGB(0.05 + h.calor * 1.2, 0.01 + h.calor * 0.35, 0.09 + h.calor * 0.02); }
}
// El láser: sigue el hoyo que ya empezó o abre otro. Devuelve el hoyo y hasta dónde llega el rayo.
export function perforar(b, o, d, dt) {
  const per = b.p; let h = null, dm = 0.045; per.grupo.updateWorldMatrix(true, true); for (const x of per.hoyos || []) { _m.copy(x.b.matrixWorld).invert(); _o.copy(o).applyMatrix4(_m); _d.copy(d).transformDirection(_m); if (_d.dot(x.d) < 0.72) continue; const l = _c.subVectors(x.a, _o).cross(_d).length(); if (l < Math.max(dm, x.r) && (!h || l < dm)) { h = x; dm = Math.min(dm, l); } } h ??= nuevo(per, o, d, 0.01); if (!h) return null;
  const antes = h.prof >= h.largo; h.calor = Math.min(1, h.calor + dt * 3); h.toca = 0.25; h.prof = Math.min(h.largo, h.prof + dt * 0.15); const llega = h.prof >= h.largo; h.r = Math.min(h.hueso > 1 ? 0.05 : 0.047, h.r + dt * (llega ? 0.018 : 0.012)); pinta(per);
  return { h, pasa: llega, recien: llega && !antes, p: h.b.localToWorld(_p.copy(h.a).addScaledVector(h.d, h.prof)).clone() };
}
export function balazo(b, p, d, r = 0.011) { const h = nuevo(b.p, p.clone().addScaledVector(d, -0.4), d, r); if (h) { h.prof = h.largo; h.calor = 0.5; pinta(b.p); } }
export function enfriar(per, dt) { if (!per.hoyos?.length) return; let c = false; for (const h of per.hoyos) { if (h.toca > 0) { h.toca -= dt; continue; } if (h.calor > 0) { h.calor = Math.max(0, h.calor - dt * 0.45); c = true; } } if (c) pinta(per); }
export function tapar(per) { if (!per?.hoyos) return; for (const h of per.hoyos) { h.g.removeFromParent(); h.f.material.dispose(); } per.hoyos = null; if (per.malla.material !== matPersona) { per.malla.material.dispose(); per.malla.material = matPersona; } }
