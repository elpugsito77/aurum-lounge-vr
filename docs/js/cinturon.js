// Lo que llevas en las piernas (funda a la derecha, cargadores a la izquierda) y todo lo que la otra mano le hace al arma:
// quitar y meter el cargador, jalar la corredera, sostener el cañón y pasarla de mano.
import * as THREE from 'three';
import { Obra, mate } from './obra.js';
import { Objeto, piezaMalla } from './objetos.js';
import { J } from './j.js';
const V = (...a) => new THREE.Vector3(...a), _v = V(), _w = V(), _d = V(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), ABAJO = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), CUERO = 0x3a2418, NEGRO = 0x17181c, dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export class Cinturon {
  constructor(j, escena) {
    this.j = j; this.g = new THREE.Group(); escena.add(this.g); this.giro = null; const o = new Obra(), m = mate({ roughness: 0.75 });
    o.suave(0.05, 0.17, 0.075, 0.014, CUERO, 0.19, -0.1, -0.035); o.suave(0.056, 0.02, 0.08, 0.008, NEGRO, 0.19, -0.03, -0.035); o.caja(0.012, 0.16, 0.035, NEGRO, 0.172, 0.05, 0); for (const y of [-0.06, -0.14]) o.caja(0.054, 0.012, 0.079, NEGRO, 0.19, y, -0.035);
    for (const z of [-0.045, 0.005]) o.suave(0.036, 0.085, 0.042, 0.008, CUERO, -0.19, -0.06, z); o.caja(0.012, 0.13, 0.035, NEGRO, -0.174, 0.04, -0.02); this.g.add(o.malla(m));
    for (const z of [-0.045, 0.005]) { const c = piezaMalla('pistola'); c.position.set(-0.19, -0.012, z); c.rotation.x = Math.PI; this.g.add(c); }
    this.funda = new THREE.Group(); this.funda.position.set(0.19, -0.005, -0.045); this.funda.quaternion.copy(ABAJO); this.bolsa = new THREE.Object3D(); this.bolsa.position.set(-0.19, 0.0, -0.02); this.g.add(this.funda, this.bolsa); this.obj = null; this.pon(new Objeto('pistola'));
  }
  pon(o) { this.obj = o; o.retro = 0; o.anim = null; o.jala = null; o.update(0); this.funda.add(o.grupo); o.grupo.position.set(0, 0, 0); o.grupo.quaternion.identity(); if (!o.arma) { o.grupo.quaternion.copy(HOJA); o.grupo.position.set(0, -0.03, 0); } J.audio?.efecto('cargador'); }   // las hojas van con la punta hacia abajo
  saca() { const o = this.obj; this.obj = null; o.grupo.removeFromParent(); return o; }
  guarda(o, p) { if (this.obj || !this.g.visible || this.funda.getWorldPosition(_v).distanceTo(p) > 0.2) return false; this.pon(o); return true; }
  dar(m, tipo) { m.pieza?.malla.removeFromParent(); const malla = piezaMalla(tipo); malla.quaternion.copy(ABAJO); malla.position.set(m.i ? -0.022 : 0.022, -0.035, -0.02); m.sosten.add(malla); m.pieza = { tipo, malla, t: performance.now() }; J.audio.efecto('vacio'); J.vibrar(m, 0.4, 30); }
  arma(m) { const o = this.j.m[1 - m.i].obj; return o?.arma ? o : null; }
  olvida(o) { o.jala = null; for (const m of this.j.m) { if (m.tira?.o === o) m.tira = null; if (m.apoya === o) m.apoya = null; } }
  toma(m, p) {   // ¿qué agarró esta mano?
    const j = this.j, otra = j.m[1 - m.i], o = this.arma(m), l = []; const ve = (n, r, x, f) => { if (x) { const d = x.distanceTo(p) / r; if (d < 1) l.push([d, f]); } };
    if (o?.tambor) ve('t', 0.11, o.grupo.localToWorld(V(0, 0.044, -0.042)), () => this.tambor(o, m)); else if (o) {
      if (o.lleno) ve('c', 0.1, o.punto('cargador', V()), () => { o.sacaCargador(); J.audio.efecto('cargador', p); this.dar(m, o.tipo); });
      ve('s', 0.1, o.punto('corredera', V()), () => { m.tira = { o, z: o.grupo.worldToLocal(p.clone()).z - o.corr * o.f.carrera, max: 0 }; if (o.tipo === 'escopeta') m.apoya = o; J.vibrar(m, 0.3, 25); }); if (o.tipo === 'ak') ve('a', 0.13, o.punto('apoyo', V()), () => { m.apoya = o; J.vibrar(m, 0.3, 25); });
    }
    if (otra.obj) ve('m', 0.1, otra.obj.grupo.getWorldPosition(V()), () => { const x = otra.obj; j.poner(null, otra); j.poner(x, m); m.apreto = true; J.vibrar(m, 0.4, 40); });
    if (this.g.visible) { if (this.obj) ve('f', 0.2, this.funda.getWorldPosition(V()), () => { j.poner(this.saca(), m); m.apreto = true; J.audio.efecto('corredera', p); J.vibrar(m, 0.6, 50); }); ve('b', 0.19, this.bolsa.getWorldPosition(V()), () => { const t = [o, this.obj].find(x => x?.f.carg && x.arma); this.dar(m, t ? t.tipo : 'pistola'); }); }
    if (!l.length) return false; l.sort((a, b) => a[0] - b[0])[0][1](); return true;
  }
  suelta(m) {   // la mano se abrió
    if (m.pieza) { const g = m.pieza.malla, p = g.getWorldPosition(V()), q = g.getWorldQuaternion(new THREE.Quaternion()); g.removeFromParent(); const t = m.pieza.tipo; m.pieza = null; if (!(this.g.visible && this.bolsa.getWorldPosition(_v).distanceTo(p) < 0.15)) J.sueltas.agregar('cargador:' + t, this.j.lugar, p, q, this.j.velMano(m), this.j.giroMano(m)); return true; }
    const si = !!(m.tira || m.apoya); if (m.tira) { const { o, max } = m.tira; o.jala = null; m.tira = null; if (max > 0.65 && o.tipo !== 'escopeta') this.monta(o, m); } m.apoya = null; return si;
  }
  monta(o, m) { const tenia = o.monta(); J.audio.efecto('corredera', o.grupo.getWorldPosition(V())); J.vibrar(m, 0.6, 40); if (tenia) J.fx.chispas(o.punto('corredera', V()), 1, 0xe0b040, 1.6); }
  tira(o) { const c = o.sacaCargador(); if (!c) return; J.audio.efecto('cargador', c.p); J.sueltas.agregar('cargador:' + o.tipo, this.j.lugar, c.p, c.q, V(0, -1.6, 0).applyQuaternion(c.q), V(Math.random() * 3, 0, Math.random() * 3)); }
  bala(o, pon) {   // revólver: una bala afuera o adentro
    if (o.anim) return; const p = o.grupo.localToWorld(V(0, 0.044, 0)); if (pon ? !o.ponBala() : !o.quitaBala()) { J.decir(pon ? 'El tambor está lleno' : 'El tambor está vacío'); return; } J.audio.efecto(pon ? 'cargador' : 'vacio', p); if (!pon) J.fx.chispas(p, 1, 0xe0a83a, 0.9); J.decir(o.balas === 1 ? 'Queda 1 bala' : o.balas + ' balas');
  }
  tambor(o, m) { if (o.gv > 4) return; o.gira(); J.audio.efecto('tambor', o.grupo.getWorldPosition(V())); if (m) J.vibrar(m, 0.5, 200); }
  boton(m) { const o = m.obj; if (o.tambor) return this.bala(o); if (o.lleno && o.mcarg) this.tira(o); else if (o.traba) this.monta(o, m); }   // B: tira el cargador
  recarga(m) { const o = m.obj; if (o.tambor) return this.bala(o, true); if (o.anim || !o.f.toma) return; o.anim = { t: 0, que: 'recarga', tira: () => this.tira(o), suena: n => J.audio.efecto(n) }; }
  inspecciona(m) { const o = m.obj; if (o?.arma && !o.anim) o.anim = { t: 0, que: 'ver' }; }
  update() {
    const j = this.j, c = j.cabeza(V()), a = j.vr ? j.mirando() : j.yaw; if (this.giro == null) this.giro = a; const d = dif(a, this.giro), libre = Math.max(0, Math.abs(d) - (j.vr ? 0.5 : 0)); this.giro += Math.sign(d) * libre * (j.vr ? 0.15 : 1); const cam = Math.hypot(...(j.ejes || [0, 0])); if (cam > 0.2) this.giro += d * 0.06;   // la cadera sigue a la cabeza cuando giras de verdad
    this.g.visible = !j.muerto && !(j.asiento && (j.asiento.mesa || j.asiento.carro != null)) && !!j.lugar; const atras = 0.05; this.g.position.set(c.x + Math.sin(this.giro) * atras, Math.max(0.3, c.y * 0.53), c.z + Math.cos(this.giro) * atras); this.g.rotation.y = this.giro; this.g.updateMatrixWorld(true);
    for (const m of j.m) {
      const o = this.arma(m), p = m.sosten.getWorldPosition(_w); if ((m.tira && m.tira.o !== o) || (m.apoya && m.apoya !== o)) { m.tira = m.apoya = null; }
      if (m.tira) { const t = m.tira, x = Math.max(0, Math.min(1, (o.grupo.worldToLocal(_v.copy(p)).z - t.z) / o.f.carrera)); o.jala = x; if (x > 0.95 && t.max <= 0.95) { J.vibrar(m, 0.5, 30); J.audio.efecto('vacio', p); } t.max = Math.max(t.max, x); if (o.tipo === 'escopeta' && t.max > 0.65 && x < 0.15) { t.max = 0; this.monta(o, m); } }
      if (m.pieza && performance.now() - m.pieza.t > 350 && o?.tambor && o.balas < 6 && o.grupo.localToWorld(V(0, 0.044, -0.03)).distanceTo(m.pieza.malla.getWorldPosition(V())) < 0.1) { m.pieza.malla.removeFromParent(); m.pieza = null; this.bala(o, true); J.vibrar(m, 0.6, 40); } else if (m.pieza && performance.now() - m.pieza.t > 350 && o && !o.tambor && o.tipo === m.pieza.tipo && !(o.mcarg && o.lleno)) { const b = o.punto('boca', V()), q = m.pieza.malla.getWorldPosition(V()); if (b && b.distanceTo(q) < 0.085) { m.pieza.malla.removeFromParent(); m.pieza = null; if (o.mcarg) o.meteCargador(); J.audio.efecto('cargador', b); J.vibrar(m, 0.8, 50); J.vibrar(j.m[1 - m.i], 0.5, 40); if (o.mcarg && !o.recam) J.decir('Ahora jala la corredera'); } }
      // aviso en la mano al llegar a la pierna
      const cerca = j.vr && this.g.visible && !m.obj && ((this.obj && this.funda.getWorldPosition(_v).distanceTo(p) < 0.2) || this.bolsa.getWorldPosition(_v).distanceTo(p) < 0.19); if (cerca && !m.enPierna) J.vibrar(m, 0.25, 20); m.enPierna = cerca;
      // con las dos manos, el arma apunta hacia la mano de adelante
      if (j.vr && m.obj?.arma) { const g = m.obj.grupo, r = j.m[1 - m.i]; g.quaternion.identity(); if (r.apoya === m.obj) { const l = m.obj.f.toma.apoyo; m.rayo.getWorldQuaternion(_q).invert(); g.getWorldPosition(_d); _d.subVectors(r.sosten.getWorldPosition(_v), _d).applyQuaternion(_q).normalize(); _v.set(l[0], l[1], l[2]).normalize(); if (_d.angleTo(_v) < 0.9) { g.quaternion.copy(_p.setFromUnitVectors(_v, _d)); m.grupo.quaternion.copy(m.rayo.quaternion).multiply(g.quaternion).multiply(EMP); } else r.apoya = r.tira = null; } }
    }
  }
}
const HOJA = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI * 1.5);
const EMP = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 1.35);
