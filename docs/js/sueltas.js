// Armas y paraguas sueltos: caen, rebotan, giran, se resbalan y se quedan donde caen hasta que alguien los recoge.
import * as THREE from 'three';
import { Objeto } from './objetos.js';
import { J } from './j.js';
const V = (...a) => new THREE.Vector3(...a), _r = V(), _x = V(), _u = V(), _n = V(), _t = V(), _c = V(), _d = V(), _q = new THREE.Quaternion(), _iq = new THREE.Quaternion();
const MAXIMO = 16;
export class Sueltas {
  constructor() { this.l = []; }
  // p y q: dónde está la empuñadura; v: velocidad; w: giro en radianes por segundo; mio: la aventaste tú
  agregar(que, L, p, q, v = V(), w = V(), mio = false) {
    const o = typeof que === 'string' ? new Objeto(que) : que, tipo = o.tipo, g = o.grupo; g.removeFromParent(); g.position.set(0, 0, 0); g.quaternion.identity(); o.retro = 0; o.jala = null; o.anim = null; o.update(0); if (o.fogon) o.fogon.visible = false; const caja = new THREE.Box3(); g.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh && m.visible && m !== o.fogon) { m.geometry.computeBoundingBox(); caja.union(_caja.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } });
    const c = caja.getCenter(V()), h = caja.getSize(V()).multiplyScalar(0.5), k = new THREE.Vector3(Math.max(h.x, 0.045), Math.max(h.y, 0.045), Math.max(h.z, 0.045)), s = { tipo, L, o, g, c, h, mio, q: q.clone(), p: c.clone().applyQuaternion(q).add(p), v: v.clone(), w: w.clone(), quieta: 0, son: 0, r: Math.max(0.13, h.length() * 0.55), inv: V(3 / (k.y * k.y + k.z * k.z), 3 / (k.x * k.x + k.z * k.z), 3 / (k.x * k.x + k.y * k.y)), esq: [] };
    const mx = Math.max(h.x, h.y, h.z), tr = a => a === mx ? [-1, -0.6, -0.2, 0.2, 0.6, 1] : [-1, 1]; for (const x of tr(h.x)) for (const y of tr(h.y)) for (const z of tr(h.z)) s.esq.push(V(x * h.x, y * h.y, z * h.z));   // puntos a lo largo, para que descanse en la orilla de una mesa
    J.escena.add(g); this.l.push(s); while (this.l.length > MAXIMO) this.quitar(this.l[0]); this.pinta(s); return s;
  }
  quitar(s) { s.g.removeFromParent(); this.l = this.l.filter(x => x !== s); }
  limpiar() { for (const s of [...this.l]) this.quitar(s); }
  pinta(s) { s.g.quaternion.copy(s.q); s.g.position.copy(s.c).applyQuaternion(s.q).negate().add(s.p); }
  onda(p, R) { for (const s of this.l) { const d = s.p.distanceTo(p); if (d < R) { s.quieta = 0; s.v.add(_d.subVectors(s.p, p).setY(0).normalize().multiplyScalar(6 * (1 - d / R)).setY(5 * (1 - d / R))); s.w.set(Math.random() * 16 - 8, Math.random() * 16 - 8, Math.random() * 16 - 8); } } }
  giro(s, a) { _iq.copy(s.q).invert(); return a.applyQuaternion(_iq).multiply(s.inv).applyQuaternion(s.q); }   // inercia inversa en el mundo
  choque(s, x) {   // qué tan metido está el punto x y hacia dónde sale
    let m = 0; const [a, b, c, d] = s.L.limites, pon = (k, nx, ny, nz) => { if (k > m) { m = k; _n.set(nx, ny, nz); } }; if (x.y < 0) pon(-x.y, 0, 1, 0); if (x.x < s.L.off + a) pon(s.L.off + a - x.x, 1, 0, 0); if (x.x > s.L.off + c) pon(x.x - s.L.off - c, -1, 0, 0); if (x.z < b) pon(b - x.z, 0, 0, 1); if (x.z > d) pon(x.z - d, 0, 0, -1); if (m) return m;
    for (const k of s.cajas) { const y0 = k.y || 0; if (x.x <= k.x0 || x.x >= k.x1 || x.z <= k.z0 || x.z >= k.z1 || x.y <= y0 || x.y >= k.h) continue; const l = [k.h - x.y, x.x - k.x0, k.x1 - x.x, x.z - k.z0, k.z1 - x.z, y0 > 0 ? x.y - y0 : 9], i = l.indexOf(Math.min(...l)); if (l[i] > m) { m = l[i]; _n.set(i === 1 ? -1 : i === 2 ? 1 : 0, i === 0 ? 1 : i === 5 ? -1 : 0, i === 3 ? -1 : i === 4 ? 1 : 0); } } return m;
  }
  paso(s, h) {
    s.v.y -= 9.8 * h; s.p.addScaledVector(s.v, h); const a = s.w.length(); if (a > 1e-4) s.q.premultiply(_q.setFromAxisAngle(_d.copy(s.w).divideScalar(a), a * h)).normalize(); let toca = false;
    for (const e of s.esq) {
      _r.copy(e).applyQuaternion(s.q); _x.copy(s.p).add(_r); const m = this.choque(s, _x); if (!m) continue; toca = true; s.p.addScaledVector(_n, Math.min(m, 0.05) * 0.35); _u.crossVectors(s.w, _r).add(s.v); const vn = _u.dot(_n); if (vn >= 0) continue;
      _c.crossVectors(_r, _n); this.giro(s, _c); const j = -(1 + (vn < -0.7 ? 0.28 : 0)) * vn / (1 + _d.crossVectors(_c, _r).dot(_n)); s.v.addScaledVector(_n, j); s.w.add(this.giro(s, _c.crossVectors(_r, _n).multiplyScalar(j)));
      _t.copy(_u).addScaledVector(_n, -vn); const vt = _t.length(); if (vt > 1e-4) { _t.divideScalar(vt); _c.crossVectors(_r, _t); this.giro(s, _c); const f = -Math.min(0.55 * j, vt / (1 + _d.crossVectors(_c, _r).dot(_t))); s.v.addScaledVector(_t, f); s.w.add(this.giro(s, _c.crossVectors(_r, _t).multiplyScalar(f))); }
      const n = performance.now(); if (vn < -0.9 && n > s.son) { s.son = n + 90; J.audio.efecto('dado', s.p, Math.min(2, -vn * 0.5)); }
    }
    s.w.multiplyScalar(toca ? 1 - 2.5 * h : 1 - 0.3 * h); return toca;
  }
  update(dt) {
    if (!dt) return; const L = J.yo.lugar; for (const s of this.l) {
      s.g.visible = s.L === L; if (s.quieta > 0.5) continue; const R = s.h.length() + 0.1; s.cajas = J.cajas(s.L).filter(k => s.p.x > k.x0 - R && s.p.x < k.x1 + R && s.p.z > k.z0 - R && s.p.z < k.z1 + R); const n = Math.max(1, Math.ceil(dt / 0.004)); let toca = false; for (let i = 0; i < n; i++) toca = this.paso(s, dt / n) || toca; s.quieta = toca && s.v.length() < 0.12 && s.w.length() < 0.5 ? s.quieta + dt : 0; if (s.p.y < -2) s.p.y = 0.5; this.pinta(s);
      if (s.mio && s.v.length() > 3.2) for (const b of J.bots.en(s.L)) { if (b.rag || b.caido) continue; const c = b.donde(); if (Math.hypot(c.x - s.p.x, c.z - s.p.z) < 0.36 && Math.abs(c.y + 0.25 - s.p.y) < 0.75) { J.bots.golpear(b, [s.v.x * 0.45, 1.4, s.v.z * 0.45], 1); s.v.multiplyScalar(-0.25); s.mio = false; break; } }
    }
  }
}
const _caja = new THREE.Box3();
