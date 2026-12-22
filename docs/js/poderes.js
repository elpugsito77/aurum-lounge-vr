// Los trajes con poderes: Centella (corre como rayo y frena el tiempo) y Titán (vuela y lanza rayos por los ojos). Y la capa.
import * as THREE from 'three';
import { J } from './j.js';
const V = (...a) => new THREE.Vector3(...a), _a = V(), _b = V(), _c = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _uno = V(1, 1, 1);
export const HEROES = {
  centella: { nombre: 'Centella', sub: 'supervelocidad', capa: 0x35e0ff, ayuda: ['Palanca a fondo: corres como rayo y tumbas lo que toques. X frena el tiempo. A brinca más alto.', 'Corres como rayo con WASD. X frena el tiempo. Espacio brinca más alto.'] },
  titan: { nombre: 'Titán', sub: 'vuela y rayos en los ojos', capa: 0x8f1230, ayuda: ['A dos veces: vuelas hacia donde miras. Deja apretada la X: rayos por los ojos. Cierra el puño y golpea.', 'Espacio dos veces: vuelas hacia donde miras (Z baja). Deja apretada la X: rayos por los ojos.'] },
};
const AN = 7, AL = 10, LARGO = 1.22;
class Capa {   // tela de puntos colgada de los hombros
  constructor() {
    const g = this.geo = new THREE.PlaneGeometry(1, 1, AN - 1, AL - 1); this.n = AN * AL; this.p = Array.from({ length: this.n }, () => V()); this.a = this.p.map(() => V()); this.mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62 }); this.malla = new THREE.Mesh(g, this.mat); this.espejo = new THREE.Mesh(g, this.mat); this.espejo.matrixAutoUpdate = false; this.espejo.matrix.makeScale(1, 1, -1).setPosition(0, 0, -26); for (const m of [this.malla, this.espejo]) { m.frustumCulled = false; m.visible = false; J.escena.add(m); } this.t = 0; this.listo = false;
    this.v = []; const L = (i, j, x) => this.v.push([i, j, x]), dy = LARGO / (AL - 1), an = f => (0.36 + 0.42 * f / (AL - 1)) / (AN - 1); for (let f = 0; f < AL; f++) for (let c = 0; c < AN; c++) { const i = f * AN + c; if (c < AN - 1) L(i, i + 1, an(f)); if (f < AL - 1) L(i, i + AN, dy); if (c < AN - 1 && f < AL - 1) { L(i, i + AN + 1, Math.hypot(dy, an(f))); L(i + 1, i + AN, Math.hypot(dy, an(f))); } }
  }
  matriz() { const p = J.mi.p; p.grupo.updateWorldMatrix(true, false); return _m.compose(p.h.torso.position, p.h.torso.quaternion, _uno).premultiply(p.grupo.matrixWorld); }
  update(dt, t) {
    const M = this.matriz(), inv = M.clone().invert(), an = []; for (let c = 0; c < AN; c++) { const x = c / (AN - 1) * 2 - 1; an.push(V(x * 0.185, 0.49 - Math.abs(x) * 0.02, -0.075 - (1 - x * x) * 0.03).applyMatrix4(M)); }
    if (!this.listo || an[3].distanceTo(this.p[3]) > 2) { this.listo = true; this.p.forEach((p, i) => { const f = Math.floor(i / AN); p.copy(an[i % AN]); p.y -= f * LARGO / (AL - 1); p.addScaledVector(_a.set(0, 0, -1).transformDirection(M), 0.02 * f); this.a[i].copy(p); }); }
    const n = Math.max(1, Math.min(3, Math.round(dt * 90))), h = Math.min(dt / n, 0.02), at = V(0, 0, -1).transformDirection(M); for (let s = 0; s < n; s++) {
      for (let i = AN; i < this.n; i++) { const p = this.p[i], a = this.a[i], f = Math.floor(i / AN) / AL; _a.subVectors(p, a).multiplyScalar(0.94).clampLength(0, 0.3); a.copy(p); p.add(_a); p.y -= 6.5 * h * h; p.addScaledVector(at, (0.9 + Math.sin(t * 3.1 + f * 5 + (i % AN)) * 0.8) * f * h * h); }
      for (let c = 0; c < AN; c++) this.p[c].copy(an[c]);
      for (let k = 0; k < 5; k++) for (const [i, j, L] of this.v) { _a.subVectors(this.p[j], this.p[i]); const l = _a.length() || 1e-5, d = (l - L) / l; if (i < AN && j < AN) continue; if (i < AN) this.p[j].addScaledVector(_a, -d); else { this.p[i].addScaledVector(_a, d * 0.5); this.p[j].addScaledVector(_a, -d * 0.5); } }
      for (let i = AN; i < this.n; i++) { const p = this.p[i]; _b.copy(p).applyMatrix4(inv); const x = _b.x / 0.24, z = _b.z / 0.15; if (_b.y > -0.95 && _b.z > -0.15 && Math.abs(x) < 1.3) { const w = -0.15 * Math.sqrt(Math.max(0.15, 1 - Math.min(1, x * x))); if (_b.z > w) { _b.z = w; p.copy(_b.applyMatrix4(M)); } } void z; if (p.y < 0.03 + (J.yo.piso || 0)) p.y = 0.03 + (J.yo.piso || 0); }
    }
    const P = this.geo.attributes.position; for (let i = 0; i < this.n; i++) P.setXYZ(i, this.p[i].x, this.p[i].y, this.p[i].z); P.needsUpdate = true; this.geo.computeVertexNormals(); this.malla.visible = true; this.espejo.visible = J.yo.lugar.id === 'casino';
  }
  fuera() { this.malla.visible = this.espejo.visible = this.listo = false; }
}
export class Poderes {
  constructor() {
    this.traje = null; this.conCapa = false; this.capa = new Capa(); this.usa = false; this.golpes = new Map(); const m = new THREE.MeshBasicMaterial({ color: 0xffb62e, transparent: true, opacity: 0.9, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }); this.rayos = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.008, 1, 8).rotateX(Math.PI / 2), m); r.visible = false; r.frustumCulled = false; J.escena.add(r); return r; });
  }
  poner(k) { if (this.lento) this.frena(false); this.traje = this.traje === k ? null : k; this.conCapa = this.traje === 'titan'; J.yo.vuela = false; this.apaga(); this.vestirme(); this.capa.fuera(); if (this.traje) { J.decir(HEROES[k].nombre); J.fx.chispas(J.yo.cabeza(V()).setY(1), 40, k === 'titan' ? 0xffc94a : 0x35e0ff, 2.4); J.audio.efecto('gana'); } J.menu.sucio(); }
  vestirme() { const a = { ...J.perfil.aspecto, heroe: this.traje }; J.yo.vestir(a); J.mi.vestir(a); J.reflejar(); }
  get rapidez() { return this.traje === 'centella' ? 5 : this.traje === 'titan' ? 1.6 : 1; }
  get brinco() { return this.traje ? 7.4 : 3.7; }
  frena(si) { this.lento = si; J.tiempo = si ? 0.12 : 1; J.decir(si ? 'El tiempo va lento' : 'Tiempo normal'); J.audio.efecto(si ? 'frena' : 'acelera'); }
  boton(si) { if (this.traje === 'centella') { if (si) this.frena(!this.lento); } else if (this.traje === 'titan') { this.usa = si; if (!si) this.apaga(); } }
  apaga() { this.usa = false; for (const r of this.rayos) r.visible = false; }
  update(dt, t) {
    const y = J.yo; if (this.traje && this.conCapa) { this.capa.mat.color.set(HEROES[this.traje].capa); this.capa.update(dt, t); } else if (this.capa.malla.visible) this.capa.fuera(); if (!this.traje || y.muerto) { if (this.usa) this.apaga(); return; }
    if (this.traje === 'titan' && this.usa) this.ojos(dt);
    // a toda velocidad: estela y a volar quien se atraviese
    const c = y.cabeza(V()), v = this.antes ? c.clone().sub(this.antes).divideScalar(Math.max(dt, 0.005)) : V(); this.antes = c.clone(); const r = v.length(); if (r > 5.5 && r < 40 && !y.asiento) { if (this.traje === 'centella' && (this.sigE = (this.sigE || 0) - dt) < 0) { this.sigE = 0.035; const a = c.clone().add(V((Math.random() - 0.5) * 0.4, -0.3 - Math.random() * 1.1, (Math.random() - 0.5) * 0.4)); J.fx.trazo(a, a.clone().addScaledVector(v, -0.12).add(V(0, (Math.random() - 0.5) * 0.3, 0))); J.fx.chispas(a, 1, Math.random() < 0.5 ? 0x35e0ff : 0xf4fbff, 0.7); }
      for (const b of J.bots.en(y.lugar)) if (!b.caido && !b.rag) { const p = b.donde(); if (Math.hypot(p.x - c.x, p.z - c.z) < 0.55 && Math.abs(p.y - c.y + 0.5) < 1) J.bots.atropellar(b, [v.x * 0.55, 3, v.z * 0.55]); } }
    if (y.vr) for (const m of y.m) this.puno(m);
  }
  puno(m) {   // puñetazo de verdad: puño cerrado y rápido
    if (m.obj || m.bot || m.trozo || m.vaso || m.pieza || !(m.lat > 0.5 || m.gat > 0.5) || m.hist.length < 4) return; const v = J.yo.velMano(m), r = v.length(); if (r < 2.2) return; const p = m.sosten.getWorldPosition(V()); for (const b of J.bots.en(J.yo.lugar)) { if (performance.now() < (b.sigCorte || 0) || b.donde().distanceTo(p) > 1.4) continue; const h = J.bots.parteCerca(b, p); if (!h || h.d > 0.1) continue; b.sigCorte = performance.now() + 450; const f = this.traje === 'titan' ? 2.1 : 1.3; J.bots.golpear(b, [v.x * f, 2.6, v.z * f], h.pieza, this.traje === 'titan' && r > 4.5); if (b.rag) b.rag.empujar(v.clone().multiplyScalar(f * 0.6), h.pieza); J.vibrar(m, 1, 80); J.audio.efecto('golpe', p, 1.4); }
  }
  ojos(dt) {
    const y = J.yo, cam = J.cam, d = V(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(_q)).normalize(), c = y.cabeza(V()), h = J.armas.rayo(y.lugar, c, d); this.rayos.forEach((r, i) => { const o = _a.set(i ? 0.034 : -0.034, -0.07, -0.55).applyQuaternion(_q).add(c), l = o.distanceTo(h.p); r.visible = true; r.position.copy(o).add(h.p).multiplyScalar(0.5); r.quaternion.setFromUnitVectors(_b.set(0, 0, 1), _c.subVectors(h.p, o).normalize()); r.scale.set(0.8 + Math.random() * 0.7, 0.8 + Math.random() * 0.7, l); });
    if ((this.sigZ = (this.sigZ || 0) - dt) < 0) { this.sigZ = 0.09; J.audio.efecto('laser', h.p); J.fx.chispas(h.p, 3, [0xffb62e, 0xfff0b0, 0xff6a2a], 1.6); if (h.caja?.item) J.escenario.balazo(h.caja.item); }
    if (h.bot) { this.quema = this.blanco === h.bot ? (this.quema || 0) + dt : 0; this.blanco = h.bot; if (this.quema > 0.22) { this.quema = 0; J.armas.corta(h.bot, h.pieza, d.clone().multiplyScalar(4), { tipo: 'laser' }); } } else this.quema = 0;
  }
}
