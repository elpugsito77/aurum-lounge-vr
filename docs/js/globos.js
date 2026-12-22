// Juego de azar con el revólver: una bala, tambor girado y un globo para cada quien. Se turnan; pierde el globo al que le toca.
import * as THREE from 'three';
import { J } from './j.js';
const V = (...a) => new THREE.Vector3(...a), COL = [0x2f8fff, 0xe0364a];
export class Globos {
  constructor() {
    this.g = new THREE.Group(); this.g.visible = false; J.escena.add(this.g); const geo = new THREE.SphereGeometry(0.19, 20, 14).scale(1, 1.2, 1), hilo = new THREE.CylinderGeometry(0.003, 0.003, 1.2, 5).translate(0, -0.82, 0), nudo = new THREE.ConeGeometry(0.03, 0.05, 8).translate(0, -0.245, 0);
    this.l = COL.map(c => { const o = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.25 }); o.add(new THREE.Mesh(geo, m), new THREE.Mesh(nudo, m), new THREE.Mesh(hilo, new THREE.MeshBasicMaterial({ color: 0xf0ece4 }))); this.g.add(o); return o; });
  }
  empezar() {
    const y = J.yo; if (y.muerto || y.asiento) return J.decir('Primero levántate', 'mal'); if (y.objeto !== 'revolver') y.poner('revolver'); const c = y.cabeza(V()), a = y.vr ? y.mirando() : y.yaw, f = V(-Math.sin(a), 0, -Math.cos(a)), d = V(Math.cos(a), 0, -Math.sin(a)); this.L = y.lugar; this.l.forEach((o, i) => { o.position.copy(c).addScaledVector(f, 2.1).addScaledVector(d, i ? 0.5 : -0.5); o.position.y = Math.max(1.3, c.y - 0.1); o.base = o.position.y; }); this.ronda();
  }
  ronda() { this.g.visible = true; for (const o of this.l) o.visible = true; this.o = null; this.turno = 0; this.fin = 0; this.espera = 0; J.decir('Una bala y seis lugares. El globo azul es tuyo: dispárale'); }
  terminar() { this.g.visible = false; this.o = null; }
  arma() { return J.yo.m.map(m => m.obj).find(o => o?.tambor); }
  update(dt, t) {
    if (!this.g.visible) return; if (J.yo.lugar !== this.L) return this.terminar(); this.l.forEach((o, i) => { o.position.y = o.base + Math.sin(t * 1.6 + i * 2) * 0.025; o.rotation.z = Math.sin(t * 1.1 + i) * 0.05; });
    const o = this.arma(); if (!o) { this.sin = (this.sin || 0) + dt; if (this.sin > 4) this.terminar(); return; } this.sin = 0;
    if (this.o !== o) { this.o = o; o.tambor.fill(0); o.tambor[0] = 1; o.infinito = false; o.gira(); J.audio.efecto('tambor', o.grupo.getWorldPosition(V())); }
    if (this.fin > 0) { this.fin -= dt; if (this.fin <= 0) this.ronda(); return; }
    if (this.turno === 1 && (this.espera -= dt) <= 0) { const bala = o.tambor[o.k], p = this.l[1].position; if (bala) { o.tambor[o.k] = 0; o.avanza(); J.audio.efecto('disparo', p, 'revolver'); this.revienta(1); } else { o.avanza(); J.audio.efecto('vacio', p); this.turno = 0; J.decir('Clic. El rojo se salvó, te toca'); } }
  }
  da(i, O, d) { const w = this.l[i].position.clone().sub(O), t = w.dot(d); return t > 0 && w.addScaledVector(d, -t).length() < 0.24; }
  tiro(O, d) { if (!this.g.visible || this.fin > 0) return; for (const i of [0, 1]) if (this.l[i].visible && this.da(i, O, d)) return this.revienta(i); }
  clic(O, d) { if (!this.g.visible || this.fin > 0 || this.turno) return; if (!this.da(0, O, d)) return J.decir('Apúntale a tu globo, el azul'); this.turno = 1; this.espera = 1.5; J.decir('Clic. Te salvaste, le toca al rojo'); }
  get bloquea() { return this.g.visible && (this.turno === 1 || this.fin > 0) && !!this.o; }
  revienta(i) { const o = this.l[i]; o.visible = false; J.audio.efecto('plop', o.position, 1.4); J.fx.chispas(o.position, 18, COL[i], 2.4); this.fin = 4; if (i) { J.fx.confeti(o.position); J.audio.efecto('gana'); J.decir('Reventó el rojo. ¡Ganaste!', 'premio'); } else J.decir('Reventó tu globo. Otra ronda…', 'mal'); }
}
