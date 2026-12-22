// Disparar: qué toca la bala (gente, muebles, piso) y sus efectos. Balas infinitas y de mentiras.
import * as THREE from 'three';
import { J } from './j.js';
import { OBJETOS } from '../comun/ciudad.js';
const V = (...a) => new THREE.Vector3(...a), _p = V();
export const SUP = [['cabeza', 0, 0, 0.15], ['torso', 1, 0.36, 0.2], ['torso', 1, 0.1, 0.18], ['supI', 2, -0.14, 0.09], ['anteI', 2, -0.14, 0.08], ['supD', 3, -0.14, 0.09], ['anteD', 3, -0.14, 0.08], ['musI', 4, -0.22, 0.1], ['espI', 4, -0.22, 0.09], ['musD', 5, -0.22, 0.1], ['espD', 5, -0.22, 0.09]], RP = [1, 1, 1, 1, 1, 0, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5];
const esf = (o, d, p, r) => { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, b = x * d.x + y * d.y + z * d.z, q = x * x + y * y + z * z - b * b; return b > 0 && q < r * r ? b - Math.sqrt(r * r - q) : -1; };
const _a = V(), _b = V(), _c = V(), _s = V(), _u = V(), TROZO = 0.07;
function lejos(p, a, b) { _u.subVectors(b, a); const t = Math.max(0, Math.min(1, _s.subVectors(p, a).dot(_u) / _u.lengthSq())); return _s.copy(a).addScaledVector(_u, t).distanceTo(p); }
export class Armas {
  constructor() { this.mechas = []; }
  // la hoja o el bate de verdad: corta lo que toca si la mueves con fuerza
  blandir(j, m, o, dt) {
    o.hoja(_a, _b); _c.lerpVectors(_a, _b, 0.65); const an = o.antes ??= { c: _c.clone(), a: _a.clone(), b: _b.clone() }, v = _c.clone().sub(an.c).divideScalar(Math.max(dt, 0.005)), r = v.length(); if (r > 25 || r < 0.9) { an.c.copy(_c); an.a.copy(_a); an.b.copy(_b); return; }
    if (r > 3 && performance.now() > (o.son || 0)) { o.son = performance.now() + 420; J.audio.efecto('aire', _c); }
    for (const b of J.bots.en(j.lugar)) { if (b.donde().distanceTo(_c) > 1.8 || performance.now() < (b.sigCorte || 0)) continue; let q = -1, dm = 1; const prueba = (p, R, k) => { const d = Math.min(lejos(p, _a, _b), lejos(p, an.a, an.b), lejos(p, an.b, _b)) - R; if (d < TROZO && d < dm) { dm = d; q = k; } }; if (b.rag) b.rag.p.forEach((p, i) => prueba(p, 0.08, i === 4 ? 0 : RP[i])); else for (const [h, k, y, R] of SUP) { const e = b.p.h[h]; _p.set(0, y, 0).applyQuaternion(e.quaternion).add(e.position); b.p.grupo.localToWorld(_p); prueba(_p, R * 0.85, k); } if (q >= 0 && (r > 1.7 || (q === 0 && o.tipo !== 'bate'))) { J.vibrar(m, 0.9, 60); this.corta(b, q, v, o); } }
    an.c.copy(_c); an.a.copy(_a); an.b.copy(_b);
  }
  corta(b, pieza, v, o) {   // las hojas separan la pieza; el bate avienta
    b.sigCorte = performance.now() + 380; const d = v.clone().clampLength(0, 9), filo = o.tipo !== 'bate', p = b.donde().clone(); J.audio.efecto(filo ? 'corte' : 'golpe', p, 1.3); if (b.rag) { b.rag.empujar(d.multiplyScalar(filo ? 0.5 : 1.1), pieza); if (filo) b.rag.desprender(pieza); J.fx.pintura(p, null, 8); if (!b.caido) J.bots.golpear(b, [d.x, 1, d.z], pieza, filo); return; }
    const e = filo ? 0.45 : 1.15; J.bots.golpear(b, [d.x * e, filo ? 1.2 : 3.2, d.z * e], filo ? pieza : 1, filo);
  }
  tajo(j, m, o) {   // en la compu: un clic, un golpe
    if (o.anim) return; o.anim = { t: 0, que: 'tajo' }; J.audio.efecto('aire'); setTimeout(() => { if (m.obj !== o) return; const r = j.origen(m), h = this.rayo(j.lugar, r.origin.clone(), r.direction.clone()); if (h.t > 2.3) return; if (h.bot) this.corta(h.bot, h.pieza, r.direction.clone().multiplyScalar(6), o); else if (h.caja || h.piso) { J.fx.chispas(h.p, 5, 0xffe2a0, 1.2); J.audio.efecto('dado', h.p); if (h.caja?.item) J.escenario.balazo(h.caja.item); } }, 170);
  }
  prende(o) { if (o.mecha) return; o.mecha = OBJETOS.granada.mecha; o.update(0); this.mechas.push(o); J.audio.efecto('cargador'); }
  update(dt) {
    for (const o of this.mechas) { const a = Math.ceil(o.mecha * 3); o.mecha -= dt; const p = o.grupo.getWorldPosition(V()); if (Math.ceil(o.mecha * 3) !== a) J.audio.efecto('bip', p); if (o.mecha > 0) continue; this.mechas = this.mechas.filter(x => x !== o); const y = J.yo, m = y.m.find(m => m.obj === o), s = J.sueltas.l.find(s => s.o === o); if (m) y.poner(null, m); if (s) J.sueltas.quitar(s); if (m || (s && s.L === y.lugar)) J.bots.explosion(p, 5); }
  }
  persona(o, d, per, max) { const g = per.grupo; g.getWorldPosition(_p); if (per.ragdoll) { let m = null; per.ragdoll.p.forEach((q, i) => { const t = esf(o, d, q, 0.13); if (t > 0 && t < (m?.t ?? max)) m = { t, pieza: RP[i] }; }); return m; } if (esf(o, d, _p, 1.35) < 0 && _p.distanceTo(o) > 1.35) return null; let m = null; for (const [h, k, y, r] of SUP) { const b = per.h[h]; _p.set(0, y, 0).applyQuaternion(b.quaternion).add(b.position); g.localToWorld(_p); const t = esf(o, d, _p, r); if (t > 0 && t < (m?.t ?? max)) m = { t, pieza: k }; } return m; }
  rayo(L, o, d, menos) {
    let h = { t: 50, n: V(0, 1, 0) }; const y = -o.y / d.y; if (d.y < 0 && y < h.t) h = { t: y, n: V(0, 1, 0), piso: true }; for (const k of J.cajas(L)) { const lo = [k.x0, k.y || 0, k.z0], hi = [k.x1, k.h, k.z1], O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; let a = 0, b = h.t, e = -1; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-7) { if (O[i] < lo[i] || O[i] > hi[i]) { a = 1e9; break; } continue; } let u = (lo[i] - O[i]) / D[i], v = (hi[i] - O[i]) / D[i]; if (u > v) [u, v] = [v, u]; if (u > a) { a = u; e = i; } b = Math.min(b, v); } if (a < b && e >= 0) h = { t: a, n: V().setComponent(e, -Math.sign(D[e])), caja: k }; }
    for (const b of J.bots.en(L)) { if (b === menos) continue; const r = this.persona(o, d, b.p, h.t); if (r) h = { ...r, bot: b }; } if (!menos) for (const a of J.avatares.values()) if (a.L === L && a.p.malla.visible) { const r = this.persona(o, d, a.p, h.t); if (r) h = { ...r, jug: a }; } h.p = o.clone().addScaledVector(d, h.t); return h;
  }
  disparar(j, m, obj) {
    const tipo = obj.tipo, L = j.lugar, de = obj.canon.getWorldPosition(V()); obj.tirar(); J.audio.efecto('disparo', de, tipo); J.vibrar?.(m, tipo === 'escopeta' ? 0.9 : 0.5, tipo === 'mini' ? 40 : 70); const base = j.vr ? V(0, 0, -1).applyQuaternion(obj.grupo.getWorldQuaternion(new THREE.Quaternion())) : j.origen(m).direction.clone(), O = j.vr ? de : j.cam.getWorldPosition(V()); const n = tipo === 'escopeta' ? 7 : 1, ab = { escopeta: 0.07, mini: 0.03, ak: 0.014 }[tipo] || 0.004, dados = new Set();
    for (let i = 0; i < n; i++) { const d = base.clone().add(V((Math.random() - 0.5) * ab, (Math.random() - 0.5) * ab, (Math.random() - 0.5) * ab).multiplyScalar(i ? 2 : 1)).normalize(), h = this.rayo(L, O, d); J.fx.trazo(de, h.p); if (h.bot && !dados.has(h.bot)) { dados.add(h.bot); const b = h.bot; if (b.local2) { b.vida = (b.vida ?? 100) - OBJETOS[tipo].dano * (h.pieza === 0 ? 2.5 : 1); J.bots.herir(b, h.p, d, h.pieza, tipo, b.vida <= 0 && !b.caido); if (b.caido) b.rag?.empujar(d.clone().multiplyScalar(1.2), h.pieza); } else if (b.caido || dados.size === 1) J.bots.herir(b, h.p, d, h.pieza, tipo, false); else if (dados.size > 1) J.bots.golpear(b, [d.x * 6, 1.8, d.z * 6], h.pieza, true); } if (!h.bot && !h.jug) { J.fx.chispas(h.p, 3, h.piso ? 0xb8ab98 : 0xe9dcc0, 1.1); if (h.caja?.item) J.escenario.balazo(h.caja.item); } if (i === 0 || (h.bot && dados.size === 1 && !this.ya)) { this.msg = { t: 'disparo', o: de, d, p: h.p, ...(h.bot && !h.bot.local2 && !h.bot.caido ? { n: h.bot.id, k: h.pieza } : h.jug ? { j: h.jug.id, k: h.pieza } : {}) }; this.ya = !!h.bot; } }
    this.ya = false; const r = v => v.toArray().map(x => +x.toFixed(3)), g = this.msg; J.red.enviar({ ...g, o: r(g.o), d: r(g.d), p: r(g.p) });
  }
}
