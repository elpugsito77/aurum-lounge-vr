// Heridas de verdad en los personajes: hoyos que atraviesan, rajadas de cuchillo, moretones, sangre pegada y cortes que parten una pieza en dos.
// Todo se guarda en el espacio de su hueso, así sigue a la cabeza o al brazo aunque se mueva, se caiga o se separe.
import * as THREE from 'three';
import { mate, Obra } from './obra.js';
import { TINTE } from './efectos.js';
import { matPersona } from './personajes.js';
import { J } from './j.js';
const MAX = 20, MAR = 12, V = (...a) => new THREE.Vector3(...a), PIEZAS = [1, 0, 2, 2, 3, 3, 4, 4, 5, 5, 2, 3], _m = new THREE.Matrix4(), _o = V(), _d = V(), _a = V(), _b = V(), _c = V(), _p = V(), _ray = new THREE.Ray();
function material(de) {
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4()), m = mate({ roughness: 0.62, side: THREE.DoubleSide }), u = m.userData.u = { hN: { value: 0 }, hA: { value: v4(MAX) }, hB: { value: v4(MAX) }, hC: { value: v4(MAX) }, hD: { value: v4(MAX) }, mN: { value: 0 }, mA: { value: v4(MAR) }, mB: { value: v4(MAR) }, cP: { value: new THREE.Vector4() }, cH: { value: -1 } };
  if (de) for (const k in u) { const a = u[k], b = de.userData.u[k]; if (Array.isArray(a.value)) a.value.forEach((x, i) => x.copy(b.value[i])); else if (a.value.isVector4) a.value.copy(b.value); else a.value = b.value; }
  m.customProgramCacheKey = () => 'hoyos'; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { tBorde: TINTE.borde, tCarne: TINTE.carne });
    s.vertexShader = 'varying vec3 vLoc; varying float vHueso;\n' + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vHueso = skinIndex.x; vLoc = position; if (vHueso > 13.5) { vLoc = (inverse(getBoneMatrix(1.0)) * getBoneMatrix(vHueso) * vec4(position, 1.0)).xyz; vHueso = 1.0; }`);
    // hA: entrada y radio · hB: dirección y hondura · hC: hueso, calor, media rajada · hD: hacia dónde corre la rajada
    s.fragmentShader = `varying vec3 vLoc; varying float vHueso; uniform int hN; uniform int mN; uniform vec4 hA[${MAX}]; uniform vec4 hB[${MAX}]; uniform vec4 hC[${MAX}]; uniform vec4 hD[${MAX}]; uniform vec4 mA[${MAR}]; uniform vec4 mB[${MAR}]; uniform vec4 cP; uniform float cH; uniform vec3 tBorde; uniform vec3 tCarne;\n` + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float borde = 0.0, brasa = 0.0, golpe = 0.0, mojado = 0.0, fuera = 0.0; float gr = sin(vLoc.x * 210.0 + sin(vLoc.y * 160.0) * 2.0) * sin(vLoc.y * 190.0 + vLoc.z * 170.0);
      if (abs(cH - vHueso) < 0.5) { float k = dot(vLoc, cP.xyz) - cP.w + gr * 0.002; if (k > 0.0) discard; borde = smoothstep(-0.03, -0.004, k); }
      for (int i = 0; i < ${MAX}; i++) { if (i >= hN) break; if (abs(hC[i].x - vHueso) > 0.5) continue; vec3 q = vLoc - hA[i].xyz; float t = dot(q, hB[i].xyz); if (t > hB[i].w) continue; float l = dot(q, hD[i].xyz); q -= hD[i].xyz * clamp(l, -hC[i].z, hC[i].z); float r = hA[i].w * (1.0 - 0.75 * step(0.0001, hC[i].z) * smoothstep(0.5, 1.0, abs(l) / max(hC[i].z, 0.0001))), d = length(q - hB[i].xyz * dot(q, hB[i].xyz)) * (1.0 + 0.09 * gr); if (d < r) fuera = 1.0; float k = 1.0 - smoothstep(r, r * 1.5 + 0.008, d); borde = max(borde, k); brasa = max(brasa, k * hC[i].y); }
      if (fuera > 0.5) discard;
      float gs = sin(vLoc.x * 64.0 + sin(vLoc.y * 43.0) * 2.0) * sin(vLoc.y * 57.0 + vLoc.z * 61.0) + 0.35 * gr;
      for (int i = 0; i < ${MAR}; i++) { if (i >= mN) break; if (abs(mB[i].x - vHueso) > 0.5) continue; float d = length(vLoc - mA[i].xyz) / mA[i].w + gs * 0.17; if (mB[i].y < 0.5) golpe = max(golpe, 1.0 - smoothstep(0.35, 1.0, d)); else mojado = max(mojado, 1.0 - smoothstep(0.72, 0.95, d)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.27, 0.45), golpe * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, tBorde * 1.5, mojado * 0.88); diffuseColor.rgb = gl_FrontFacing ? mix(diffuseColor.rgb, tBorde, borde * 0.92) : tCarne * (0.75 + 0.25 * gr);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.22, max(mojado, borde * 0.7));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.6, 0.42, 0.05) * brasa;');
  }; return m;
}
export function conMaterial(per) { if (per.malla.material === matPersona) per.malla.material = material(); return per.malla.material; }
export function otroMaterial(per) { return material(conMaterial(per)); }
const tubo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), tapa = new THREE.CircleGeometry(1, 16).rotateY(Math.PI), pared = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: TINTE.carne }, vertexShader: 'varying vec3 n; varying vec3 p; void main() { n = normalMatrix * normal; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 n; varying vec3 p; uniform vec3 c; void main() { float g = sin(p.z * 40.0 + p.x * 9.0) * 0.5 + 0.5; gl_FragColor = vec4(c * (0.55 + 0.5 * abs(normalize(n).y) + 0.25 * g), 1.0); }' });
// Por dónde entra y por dónde sale el rayo, contra la forma exacta del cuerpo
function cruza(per, o, d) {
  const g = per.malla.geometry, I = g.index.array, P = g.attributes.position, S = g.attributes.skinIndex, R = []; per.grupo.updateWorldMatrix(true, true);
  for (let h = 0; h < 12; h++) { const b = per.esq.bones[h]; if (b.scale.x < 0.01) continue; _m.copy(b.matrixWorld).invert(); R[h] = { h, b, o: o.clone().applyMatrix4(_m), d: d.clone().transformDirection(_m), t0: 1e9, t1: -1e9 }; }
  for (let i = 0; i < I.length; i += 3) { const r = R[S.getX(I[i])]; if (!r) continue; _a.fromBufferAttribute(P, I[i]); if (_c.subVectors(_a, r.o).cross(r.d).lengthSq() > 0.06) continue; _b.fromBufferAttribute(P, I[i + 1]); _c.fromBufferAttribute(P, I[i + 2]); _ray.origin.copy(r.o); _ray.direction.copy(r.d); if (_ray.intersectTriangle(_a, _b, _c, false, _p)) { const t = _p.sub(r.o).dot(r.d); if (t > 0) { r.t0 = Math.min(r.t0, t); r.t1 = Math.max(r.t1, t); } } }
  let m = null; for (const r of R) if (r && r.t1 > 0 && r.t0 < (m?.t0 ?? 1e9)) m = r; return m;
}
export function precalentar(per) { const m = material(), a = per.malla.material; per.malla.material = m; J.renderer.compile(per.grupo, J.cam, J.escena); per.malla.material = a; precalentar.m = m; }   // para que el primer hoyo no dé tirón
export function ensayo(per) { const h = nuevo(per, V(0, 0.25, 1).applyMatrix4(per.grupo.matrixWorld), V(0, 0, -1), 0.02); if (h) { h.prof = h.largo * 0.5; pinta(per); } munon(per, 'torso', 0, 0.5, 0, V(0, 1, 0)); cortar(per, 0, V(0, 1, 0), 0.4); cortar(per, 1, V(1, 0, 0), 0); }   // dibuja una vez cada cosa mientras carga
const aHerida = (per, h) => { J.fx.herida(per, h.b, h.a, h.d.clone().negate(), h.r * 1.5); if (h.prof >= h.largo) J.fx.herida(per, h.b, h.a.clone().addScaledVector(h.d, h.largo), h.d, h.r * 1.8); };
function nuevo(per, o, d, radio, { eje, L = 0 } = {}) {
  const c = cruza(per, o, d); if (!c) return null; per.hoyos ??= []; if (per.hoyos.length >= MAX) { const v = per.hoyos.reduce((a, b) => a.r + a.L <= b.r + b.L ? a : b); aHerida(per, v); quitarUno(per, v); } conMaterial(per);   // el que ya no cabe se queda pintado, no se borra
  const g = new THREE.Group(), t = new THREE.Mesh(tubo, pared), f = new THREE.Mesh(tapa, new THREE.MeshBasicMaterial({ color: 0x3a0508 })), h = { hueso: c.h, pieza: PIEZAS[c.h], a: c.o.clone().addScaledVector(c.d, c.t0), d: c.d.clone(), largo: Math.max(0.02, c.t1 - c.t0), prof: 0.004, r: radio, calor: 0, g, t, f, b: c.b, L, e: V() }; g.add(t, f); g.position.copy(h.a);
  if (eje) { h.e.copy(eje).transformDirection(_m.copy(c.b.matrixWorld).invert()); h.e.addScaledVector(h.d, -h.e.dot(h.d)).normalize(); g.quaternion.setFromRotationMatrix(_m.makeBasis(h.e, V().crossVectors(h.d, h.e), h.d)); } else g.quaternion.setFromUnitVectors(V(0, 0, 1), h.d); c.b.add(g); per.hoyos.push(h); pinta(per); return h;
}
function quitarUno(per, h) { h.g.removeFromParent(); h.f.material.dispose(); per.hoyos = per.hoyos.filter(x => x !== h); }
function pinta(per) {
  const u = per.malla.material.userData.u, T = TINTE.carne.value; if (!u) return; u.hN.value = per.hoyos.length; per.hoyos.forEach((h, i) => { const pasa = h.prof >= h.largo; u.hA.value[i].set(h.a.x, h.a.y, h.a.z, h.r); u.hB.value[i].set(h.d.x, h.d.y, h.d.z, pasa ? 9 : h.prof); u.hC.value[i].set(h.hueso, h.calor, h.L, 0); u.hD.value[i].set(h.e.x, h.e.y, h.e.z, 0); const e = Math.min(h.r * h.r * 4, h.largo * 0.2), fin = pasa ? h.largo - e : h.prof, X = h.r * 1.08 + h.L * 0.8; h.t.visible = fin > e; h.t.position.z = e; h.t.scale.set(X, h.r * 1.08, Math.max(0.001, fin - e)); h.f.visible = !pasa; h.f.position.z = h.prof; h.f.scale.set(X, h.r * 1.08, 1); h.f.material.color.setRGB(T.x * 0.5 + h.calor * 1.2, T.y * 0.5 + h.calor * 0.35, T.z * 0.5); });
}
// El láser: sigue el hoyo que ya empezó o abre otro. Devuelve el hoyo y hasta dónde llega el rayo.
export function perforar(b, o, d, dt) {
  const per = b.p; let h = null, dm = 0.045; per.grupo.updateWorldMatrix(true, true); for (const x of per.hoyos || []) { if (x.L) continue; _m.copy(x.b.matrixWorld).invert(); _o.copy(o).applyMatrix4(_m); _d.copy(d).transformDirection(_m); if (_d.dot(x.d) < 0.72) continue; const l = _c.subVectors(x.a, _o).cross(_d).length(); if (l < Math.max(dm, x.r) && (!h || l < dm)) { h = x; dm = Math.min(dm, l); } } h ??= nuevo(per, o, d, 0.01); if (!h) return null;
  const antes = h.prof >= h.largo; h.calor = Math.min(1, h.calor + dt * 3); h.toca = 0.25; h.prof = Math.min(h.largo, h.prof + dt * 0.15); const llega = h.prof >= h.largo; h.r = Math.min(h.hueso > 1 ? 0.05 : 0.047, h.r + dt * (llega ? 0.018 : 0.012)); pinta(per);
  return { h, pasa: llega, recien: llega && !antes, p: h.b.localToWorld(_p.copy(h.a).addScaledVector(h.d, h.prof)).clone() };
}
export function balazo(b, p, d, r = 0.011) { const h = nuevo(b.p, p.clone().addScaledVector(d, -0.4), d, r); if (h) { h.prof = h.largo; h.calor = 0.5; pinta(b.p); } return h; }
export function boquete(b, p, d, r) { const h = nuevo(b.p, p.clone().addScaledVector(d, -0.5), d, r); if (h) { h.prof = h.largo; pinta(b.p); } return h; }
export function rajar(b, p, d, eje, L = 0.09, r = 0.016, prof = 0.05) { const h = nuevo(b.p, p.clone().addScaledVector(d, -0.5), d, r, { eje, L }); if (h) { h.prof = Math.min(prof, h.largo * 0.7); pinta(b.p); } return h; }
export function abrirMas(per, h, r) { h.r = Math.min(r, h.r + 0.012); h.L = Math.min(0.13, h.L + 0.01); pinta(per); }
// moretón (0) o sangre pegada (1), donde el cuerpo esté más cerca de ese punto
export function marca(per, p, r, tipo = 0) {
  const g = per.malla.geometry, P = g.attributes.position, S = g.attributes.skinIndex, R = []; per.grupo.updateWorldMatrix(true, true); for (let h = 0; h < 12; h++) { const b = per.esq.bones[h]; if (b.scale.x < 0.01) continue; R[h] = p.clone().applyMatrix4(_m.copy(b.matrixWorld).invert()); } let m = 1e9, q = -1; for (let i = 0; i < P.count; i += 2) { const l = R[S.getX(i)]; if (!l) continue; const x = P.getX(i) - l.x, y = P.getY(i) - l.y, z = P.getZ(i) - l.z, d = x * x + y * y + z * z; if (d < m) { m = d; q = i; } } if (q < 0) return;
  const u = conMaterial(per).userData.u, h = S.getX(q); per.marcas ??= []; const v = per.marcas.find(x => x.h === h && x.t === tipo && Math.hypot(x.x - P.getX(q), x.y - P.getY(q), x.z - P.getZ(q)) < r * 0.7); if (v) v.r = Math.min(0.17, v.r + r * 0.18); else { if (per.marcas.length >= MAR) per.marcas.shift(); per.marcas.push({ h, t: tipo, x: P.getX(q), y: P.getY(q), z: P.getZ(q), r }); } u.mN.value = per.marcas.length; per.marcas.forEach((x, i) => { u.mA.value[i].set(x.x, x.y, x.z, x.r); u.mB.value[i].set(x.h, x.t, 0, 0); });
}
// corta la pieza con un plano y le pone su tapa de carne
let gC = null, gT = null, gM = null; const matCarne = mate({ roughness: 0.3 });
function carne(h) {
  const disco = (o, r, c, z, sx = 1, sy = 1) => o.pon(new THREE.CircleGeometry(r, 26), c, 0, 0, z, 0, 0, 0, sx, sy, 1);
  if (h === 1) { if (!gC) { const o = new Obra(); disco(o, 0.124, 0x9c1218, 0, 0.98, 1.08); disco(o, 0.112, 0xefe3cc, 0.001, 0.98, 1.08); disco(o, 0.1, 0x7a0c12, 0.002, 0.98, 1.08); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.pon(new THREE.TorusGeometry(0.03 - i * 0.002, 0.0125, 6, 14, 4.2), i % 2 ? 0xe79aa2 : 0xd98590, s * 0.036, 0.055 - i * 0.03, 0.004, 0, 0, i * 1.3 + (s > 0 ? 0 : 3.1)); o.caja(0.05, 0.012, 0.008, 0xf6efe0, 0, -0.082, 0.006); gC = o.geo(); } return gC; }
  if (!gT) { const o = new Obra(); disco(o, 0.151, 0xd9b26a, 0, 1, 0.68); disco(o, 0.142, 0x9c1218, 0.001, 1, 0.67); disco(o, 0.1, 0x6d0a10, 0.002, 1, 0.66); o.cil(0.022, 0.022, 0.03, 0xf2e9d6, 0, -0.062, 0.006, Math.PI / 2); o.cil(0.008, 0.008, 0.034, 0xb98a8a, 0, -0.062, 0.007, Math.PI / 2); for (let i = 0; i < 6; i++) o.bola(0.02, i % 2 ? 0xe59a96 : 0xcf7d7c, Math.cos(i) * 0.05, Math.sin(i * 1.7) * 0.03 + 0.01, 0.006); gT = o.geo(); } return gT;
}
export function cortar(per, hueso, n, w) { const u = conMaterial(per).userData.u; u.cH.value = hueso; u.cP.value.set(n.x, n.y, n.z, w); const c = new THREE.Mesh(carne(hueso), matCarne); c.quaternion.setFromUnitVectors(V(0, 0, 1), n); if (hueso === 0) c.quaternion.setFromRotationMatrix(_m.makeBasis(V(Math.sign(n.y), 0, 0), V(0, 0, -1), V(0, Math.sign(n.y), 0))); c.position.copy(n).multiplyScalar(w - 0.001); per.esq.bones[hueso].add(c); (per.extras ??= []).push(c); }
// el muñón: carne y hueso donde antes seguía algo
export function munon(per, hueso, x, y, z, d, r = 0.05) { if (!gM) { const o = new Obra(); o.bola(1, 0x9c1218, 0, 0, 0, 1, 1, 0.4); for (let i = 0; i < 6; i++) o.bola(0.3, i % 2 ? 0xb81c22 : 0x7a0c12, Math.cos(i * 1.05) * 0.62, Math.sin(i * 1.05) * 0.62, 0.26); o.cil(0.26, 0.3, 0.9, 0xf2e9d6, 0, 0, 0.42, Math.PI / 2); gM = o.geo(); } const m = new THREE.Mesh(gM, matCarne); m.scale.setScalar(r); m.position.set(x, y, z); m.quaternion.setFromUnitVectors(V(0, 0, 1), d); per.h[hueso].add(m); (per.extras ??= []).push(m); return m; }
export function enfriar(per, dt) { if (!per.hoyos?.length) return; let c = false; for (const h of per.hoyos) { if (h.toca > 0) { h.toca -= dt; continue; } if (h.calor > 0) { h.calor = Math.max(0, h.calor - dt * 0.45); c = true; } } if (c) pinta(per); }
export function tapar(per) { if (!per) return; for (const h of per.hoyos || []) { h.g.removeFromParent(); h.f.material.dispose(); } for (const m of per.extras || []) m.removeFromParent(); per.hoyos = per.marcas = per.extras = null; J.fx.sinHeridas(per); if (per.malla.material !== matPersona) { per.malla.material.dispose(); per.malla.material = matPersona; } }
