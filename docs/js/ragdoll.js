// Muñeco de trapo: puntos unidos por varillas (Verlet). El torso son 4 puntos rígidos; cada brazo, pierna y la
// cabeza se pueden soltar. Al terminar, los huesos del personaje copian a los puntos.
import * as THREE from 'three';
import { ANCHO, HOMBRO, BRAZO, ANTE, MUSLO, ESPINILLA, CABEZA } from './personajes.js';
const V = () => new THREE.Vector3(), _x = V(), _y = V(), _z = V(), _p = V(), _o = V(), _c = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _inv = new THREE.Matrix4(), ABAJO = new THREE.Vector3(0, -1, 0), GIRO = new THREE.Quaternion(0, 1, 0, 0);
const CI = 0, CD = 1, HI = 2, HD = 3, CU = 4, CA = 5, BI = 6, BD = 9, PI = 12, PD = 15, N = 18;   // cadera, hombros, cuello, cabeza, brazos (hombro-codo-mano) y piernas (ingle-rodilla-pie)
const RADIO = [0.1, 0.1, 0.09, 0.09, 0.06, 0.13, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.07, 0.06, 0.05, 0.07, 0.06, 0.05];
export const PIEZA = { cabeza: 0, torso: 1, brazoI: 2, brazoD: 3, piernaI: 4, piernaD: 5 };
const UNION = [[4, null], null, [BI, HI], [BD, HD], [PI, CI], [PD, CD]];

export class Ragdoll {
  // suelo(x, z, y) -> altura del piso; cajas: [{x0,x1,z0,z1,h}] muebles y paredes
  constructor(persona, { suelo = () => 0, cajas = () => [] } = {}) {
    Object.assign(this, { persona, suelo, cajas }); const p = persona, k = p.k; p.grupo.updateWorldMatrix(true, false); const M = p.grupo.matrixWorld, h = p.h, w = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M), de = (b, y) => new THREE.Vector3(0, y, 0).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(M);
    this.p = [w(0.085, 0, 0), w(-0.085, 0, 0), w(ANCHO * k, HOMBRO, 0), w(-ANCHO * k, HOMBRO, 0), w(0, 0.54, 0), w(0, CABEZA, 0), de(h.supI, 0), de(h.anteI, 0), de(h.anteI, -ANTE), de(h.supD, 0), de(h.anteD, 0), de(h.anteD, -ANTE), de(h.musI, 0), de(h.espI, 0), de(h.espI, -ESPINILLA + 0.03), de(h.musD, 0), de(h.espD, 0), de(h.espD, -ESPINILLA + 0.03)];
    this.a = this.p.map(q => q.clone()); this.frente = new THREE.Vector3(0, 0, 1).transformDirection(M); this.inercia = this.frente.clone();
    const d = (i, j, r) => [i, j, r ?? this.p[i].distanceTo(this.p[j]), 1]; this.varillas = [d(CI, CD), d(HI, HD), d(CI, HI), d(CD, HD), d(CI, HD), d(CD, HI), d(HI, CU), d(HD, CU), d(CI, CU), d(CD, CU), d(CU, CA), [HI, CA, d(HI, CA)[2], 0.25], [HD, CA, d(HD, CA)[2], 0.25], d(BI, BI + 1, BRAZO), d(BI + 1, BI + 2, ANTE), d(BD, BD + 1, BRAZO), d(BD + 1, BD + 2, ANTE), d(PI, PI + 1, MUSLO), d(PI + 1, PI + 2, ESPINILLA - 0.03), d(PD, PD + 1, MUSLO), d(PD + 1, PD + 2, ESPINILLA - 0.03)];
    this.pegadas = [null, null, true, true, true, true]; this.suelta = false; this.fijo = null; this.quieto = 0; this.golpes = 0; this.peso = 1; this.tono = 0; p.malla.frustumCulled = false; p.ragdoll = this;
  }
  empujar(v, pieza = 1, giro = 1) {   // v en m/s
    const dt = 1 / 72, zona = [[4, 5], [0, 1, 2, 3, 4], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17]][pieza]; for (let i = 0; i < N; i++) { const f = (zona.includes(i) ? 1.35 : 0.8) * dt; this.a[i].addScaledVector(v, -f); this.a[i].x -= (Math.random() - 0.5) * 1.6 * dt * giro; this.a[i].z -= (Math.random() - 0.5) * 1.6 * dt * giro; } this.quieto = 0;
  }
  desprender(pieza) { if (pieza === 1) return; if (pieza === 0) { if (this.suelta) return; this.suelta = true; this.varillas = this.varillas.filter(([i, j]) => j !== CA); } else { if (!this.pegadas[pieza]) return; this.pegadas[pieza] = false; } this.quieto = 0; }
  update(dt) {
    if (this.quieto > 1.2 && !this.fijo) return; const n = Math.max(1, Math.min(3, Math.round(dt * 72))), h = Math.min(dt / n, 1 / 50); let mov = 0;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < N; i++) { const p = this.p[i], a = this.a[i]; _p.subVectors(p, a).multiplyScalar(this.peso ? 0.992 : 0.9992); const l = _p.length(); if (l > 0.35) _p.multiplyScalar(0.35 / l); mov = Math.max(mov, l); a.copy(p); p.add(_p); p.y -= 9.8 * h * h * this.peso; }
      if (this.fijo) for (const [i, v] of this.fijo) { this.p[i].copy(v); }
      if (this.tono > 0.02) this.firme();
      for (let it = 0; it < 9; it++) {
        for (const [i, j, L, k] of this.varillas) { _p.subVectors(this.p[j], this.p[i]); const l = _p.length() || 1e-5; _p.multiplyScalar((l - L) / l * 0.5 * k); this.p[i].add(_p); this.p[j].sub(_p); }
        for (let u = 2; u < 6; u++) if (this.pegadas[u]) { const [i, j] = UNION[u]; _p.addVectors(this.p[i], this.p[j]).multiplyScalar(0.5); _p.lerp(this.p[j], 0.35); this.p[i].copy(_p); this.p[j].copy(_p); }
        if (this.fijo) for (const [i, v] of this.fijo) this.p[i].copy(v);
        // las rodillas y los codos no se cruzan consigo mismos
        for (const [i, j, m] of [[PI, PI + 2, 0.35], [PD, PD + 2, 0.35], [BI, BI + 2, 0.16], [BD, BD + 2, 0.16], [PI + 1, PD + 1, 0.11], [PI + 2, PD + 2, 0.1], [CA, CI, 0.55], [CA, CD, 0.55]]) { if (this.suelta && i === CA) continue; _p.subVectors(this.p[j], this.p[i]); const l = _p.length() || 1e-5; if (l < m) { _p.multiplyScalar((l - m) / l * 0.5); this.p[i].add(_p); this.p[j].sub(_p); } }
      }
      const cs = this.cajas(this.p[0]);
      for (let i = 0; i < N; i++) {
        const p = this.p[i], a = this.a[i], r = RADIO[i];
        for (const c of cs) if (p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r && p.y < c.h + r && p.y > (c.y || 0) - r) {   // sale por el lado más cercano
          const l = [p.x - c.x0 + r, c.x1 + r - p.x, p.z - c.z0 + r, c.z1 + r - p.z, c.h + r - p.y], m = l.indexOf(Math.min(...l)); if (m === 0) p.x = c.x0 - r; else if (m === 1) p.x = c.x1 + r; else if (m === 2) p.z = c.z0 - r; else if (m === 3) p.z = c.z1 + r; else { p.y = c.h + r; a.x += (p.x - a.x) * 0.3; a.z += (p.z - a.z) * 0.3; }
        }
        const y = this.suelo(p.x, p.z, p.y) + r; if (p.y < y) { const v = a.y - p.y; if (v > 0.03) this.golpes = Math.max(this.golpes, v); p.y = y; a.y = y - Math.min(0.02, v * 0.18) * -1 * 0; a.x += (p.x - a.x) * 0.32; a.z += (p.z - a.z) * 0.32; }
      }
    }
    this.quieto = mov < 0.0035 ? this.quieto + dt : 0; this.copiar();
  }
  // tono: 1 = duro como quien está de pie, 0 = trapo. Lleva cada parte hacia su postura, sin darle vuelo
  _lleva(i, x, y, z, o, K) { const p = this.p[i]; _p.copy(o).addScaledVector(_x, x).addScaledVector(_y, y).addScaledVector(_z, z).sub(p).multiplyScalar(K).clampLength(0, 0.05); p.add(_p); this.a[i].addScaledVector(_p, 0.92); }
  firme() {
    const P = this.p, K = 0.26 * this.tono ** 3, w = this.persona.k, F = this.fijo, de = k => F?.some(([i]) => i >= k && i < k + 3), colgado = F?.some(([i]) => i === HI) && F.some(([i]) => i === HD);
    _o.addVectors(P[HI], P[HD]).multiplyScalar(0.5);
    if (colgado && this.peso) { const s = Math.max(0, Math.min(1, (_o.y - this.suelo(_o.x, _o.z, _o.y) - 0.6) / 0.4)); if (s) { _x.subVectors(P[HI], P[HD]).setY(0).normalize(); _y.set(0, 1, 0); _z.crossVectors(_x, _y); this._lleva(CI, 0.085, -HOMBRO, 0, _o, K * s * 0.6); this._lleva(CD, -0.085, -HOMBRO, 0, _o, K * s * 0.6); } }
    else if (this.peso && F?.some(([i]) => i === CI)) { _c.addVectors(P[CI], P[CD]).multiplyScalar(0.5); const s = Math.max(0, Math.min(1, (_c.y - this.suelo(_c.x, _c.z, _c.y) - 0.35) / 0.3)); if (s) { _x.subVectors(P[CI], P[CD]).setY(0).normalize(); _y.set(0, 1, 0); _z.crossVectors(_x, _y); this._lleva(HI, ANCHO * w, HOMBRO, 0, _c, K * s); this._lleva(HD, -ANCHO * w, HOMBRO, 0, _c, K * s); _o.addVectors(P[HI], P[HD]).multiplyScalar(0.5); } }   // agarrado de la cadera: se sostiene derecho
    _c.addVectors(P[CI], P[CD]).multiplyScalar(0.5); _y.subVectors(_o, _c).normalize(); _x.subVectors(P[HI], P[HD]).add(_p.subVectors(P[CI], P[CD])); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y);
    if (!this.suelta && !F?.some(([i]) => i === CA)) this._lleva(CA, 0, CABEZA, 0, _c, Math.min(0.5, K * 1.6));
    for (const [b, m, u, s] of [[BI, PI, 2, 1], [BD, PD, 3, -1]]) {
      if (this.pegadas[u] && !de(b)) { this._lleva(b + 1, s * 0.035 * w, -BRAZO + 0.003, 0, P[b], K); this._lleva(b + 2, s * 0.045 * w, -BRAZO - ANTE + 0.01, 0.05, P[b], K); }
      if (this.pegadas[u + 2] && !de(m)) { this._lleva(m + 1, s * 0.006, -MUSLO, 0.012, P[m], K); this._lleva(m + 2, s * 0.012, -MUSLO - ESPINILLA + 0.03, 0, P[m], K); }
    }
  }
  get centro() { return _x.addVectors(this.p[CI], this.p[CD]).multiplyScalar(0.5).clone(); }
  _hueso(b, i, j, frente) {   // hueso largo: -Y hacia la punta, con el frente lo más parecido al que se pide
    _y.subVectors(this.p[i], this.p[j]).normalize(); _z.copy(frente).addScaledVector(_y, -frente.dot(_y)); if (_z.lengthSq() < 1e-4) _z.set(0, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z); _m.makeBasis(_x, _y, _z); b.quaternion.setFromRotationMatrix(_m).premultiply(_q); b.position.copy(this.p[i]).applyMatrix4(_inv);
  }
  copiar() {
    const g = this.persona.grupo, h = this.persona.h, P = this.p; g.position.copy(this.centro); if (g.parent) g.parent.worldToLocal(g.position); g.updateWorldMatrix(true, false); _inv.copy(g.matrixWorld).invert(); g.getWorldQuaternion(_q).invert();
    const ce = V().addVectors(P[CI], P[CD]).multiplyScalar(0.5), ho = V().addVectors(P[HI], P[HD]).multiplyScalar(0.5), up = ho.sub(ce).normalize(), der = V().subVectors(P[HI], P[HD]).add(_p.subVectors(P[CI], P[CD])).normalize(), fr = V().crossVectors(der, up).normalize(); der.crossVectors(up, fr); this.frente.copy(fr);
    h.torso.quaternion.setFromRotationMatrix(_m.makeBasis(der, up, fr)).premultiply(_q); h.torso.position.copy(ce).applyMatrix4(_inv);
    if (this.suelta) { this.gira = (this.gira || h.cabeza.quaternion.clone().premultiply(_q.clone().invert())); const v = _p.subVectors(P[CA], this.a[CA]); const l = Math.hypot(v.x, v.z); if (l > 1e-4) this.gira.premultiply(new THREE.Quaternion().setFromAxisAngle(_y.set(v.z / l, 0, -v.x / l), l / 0.13)); h.cabeza.quaternion.copy(this.gira).premultiply(_q); h.cabeza.position.copy(P[CA]).applyMatrix4(_inv); }
    else { this._hueso(h.cabeza, CA, CU, fr); }
    const nf = V().copy(fr).negate(); for (const [K, b, m] of [['I', BI, PI], ['D', BD, PD]]) { this._hueso(h['sup' + K], b, b + 1, fr); this._hueso(h['ante' + K], b + 1, b + 2, fr); const mano = h['mano' + K], ante = h['ante' + K]; mano.position.copy(P[b + 2]).applyMatrix4(_inv); mano.quaternion.copy(ante.quaternion).multiply(GIRO); mano.scale.setScalar(1); h['puno' + K].scale.setScalar(0.0001); this._hueso(h['mus' + K], m, m + 1, fr); this._hueso(h['esp' + K], m + 1, m + 2, fr); } if (this.persona.faltan.size) this.persona.ocultar();
  }
  quitar() { this.persona.malla.frustumCulled = true; this.persona.ragdoll = null; const h = this.persona.h; h.torso.position.set(0, 0, 0); h.torso.quaternion.identity(); h.cabeza.quaternion.identity(); this.persona.acomodar(); }
}
export const PUNTOS = { cabeza: CA, cuello: CU, manoI: BI + 2, manoD: BD + 2, pieI: PI + 2, pieD: PD + 2, pecho: HI };
