// Juego de azar con el revólver: una bala, tambor girado y un globo para cada quien. Se turnan; pierde el globo al que le toca.
import * as THREE from 'three';
import { Bot } from './bots.js';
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
  // Escena: el rival pierde, se enoja y te traiciona. Con chaleco, el giro es que te levantas.
  traicion(chaleco) {
    const y = J.yo; if (y.muerto || y.asiento) return J.decir('Primero levántate', 'mal'); this.terminar(); J.ir('estudio', [0, 1, 0], true); this.empezar(); if (!this.g.visible) return;
    const c = y.cabeza(V()), r = this.l[1].position, d = V(r.x - c.x, 0, r.z - c.z).normalize(), x = r.x + d.x * 0.75, z = r.z + d.z * 0.75, b = J.bots.mas(new Bot('vico', this.L, { ropa: 0x1d1d24, pantalon: 0x1d1d24, pelo: 3, colorPelo: 0x15100c, piel: 0xd9a27c, estilo: 1 }, { x: x - this.L.off, z, a: Math.atan2(c.x - x, c.z - z), local2: true, modo: 'fijo', nombre: 'Vico', cara0: 'seria' })); b.crear(); J.bots.armar(b, 'revolver'); this.e = { b, chaleco, n: 0, f: '', t: 0, x: c.x - this.L.off, z: c.z }; b.di('Una bala. El que pierda, se calla.');
  }
  escena(dt) {
    const e = this.e, b = e.b, y = J.yo, c = y.cabeza(V()); if (!e.f && (b.caido || b.rag)) { J.decir('Vico ya no puede jugar'); return this.terminar(); } e.t -= dt; const q = c.clone(), apunta = () => { b.a = Math.atan2(q.x - b.x, q.z - b.z); b.p.manos([0.02, 0.4, 0.42], [-0.05, 0.42, 0.46]); };
    if (!e.f) { if (this.turno === 1) b.p.manos([0.1, 0.32, 0.36], [-0.1, 0.32, 0.4]); else b.p.colgar(); return; }
    if (e.f === 'pierde' && e.t < 0) { e.f = 'apunta'; e.t = 1.9; b.p.cara('enojada'); b.di('…Yo nunca pierdo.', 3); }
    else if (e.f === 'apunta') { apunta(); if (e.t < 0.5) J.tiempo = 0.2; if (e.t < 0) { const o = b.arma, de = o ? o.canon.getWorldPosition(V()) : b.cabeza.clone(), p = c.clone(); p.y -= 0.35; const d = p.clone().sub(de).normalize(); o?.tirar(); J.fx.trazo(de, p); J.audio.efecto('disparo', de, 'revolver'); e.f = 'cae'; e.t = 1.7; e.dir = d; if (!y.muerto) J.red.enviar({ t: 'golpe', v: [d.x * 2.4, 1.4, d.z * 2.4] }); } }
    else if (e.f === 'cae') {
      if (y.muerto && !e.vi) { e.vi = true; J.decir('Vico te traicionó', 'mal'); if (y.vr) { y.rig.position.x += e.dir.x * 1.2 + e.dir.z * 1.6; y.rig.position.z += e.dir.z * 1.2 - e.dir.x * 1.6; } else { y.yaw += 0.7; y.pitch = -0.2; } this.fuera = true; }
      if (e.t < 0) { J.tiempo = 1; e.f = 'final'; b.p.colgar(); b.p.cara('feliz'); b.di('No era personal.', 3); }
    } else if (e.f === 'final' && !y.muerto) {
      this.fuera = false; if (!e.chaleco) return this.terminar(); J.ir('estudio', [e.x, e.z, 0], true); y.yaw = Math.atan2(-(b.x - this.L.off - e.x), -(b.z - e.z)); e.f = 'vuelve'; e.t = 5; J.decir('Traías chaleco. Te toca a ti', 'premio'); b.gesto('susto'); b.tCara = 9; b.quitaArma?.(); if (y.objeto !== 'revolver') y.poner('revolver'); b.di('¡¿Qué?! ¡Pero si te di!', 4);
    } else if (e.f === 'vuelve') { if (!b.caido && !b.rag) b.p.manos([0.27, 0.8, 0.12], [-0.27, 0.8, 0.12]); if (e.t < 0) { this.e = null; this.terminar(); setTimeout(() => { if (!this.e) this.quita(b); }, 25000); } }
  }
  quita(b) { if (J.bots.l.get(b.id) !== b) return; for (const m of J.yo.m) if (m.bot === b) J.yo.libera(m); b.rag?.quitar(); b.rag = null; b.p.liberar(); J.bots.l.delete(b.id); }
  ronda() { this.g.visible = true; for (const o of this.l) o.visible = true; this.o = null; this.turno = 0; this.fin = 0; this.espera = 0; J.decir('Una bala y seis lugares. El globo azul es tuyo: dispárale'); }
  terminar() { this.g.visible = false; this.o = null; this.fuera = false; if (this.e) { const b = this.e.b; this.e = null; J.tiempo = 1; if (!b.caido) this.quita(b); } }
  arma() { return J.yo.m.map(m => m.obj).find(o => o?.tambor); }
  update(dt, t) {
    if (!this.g.visible) return; if (J.yo.lugar !== this.L) return this.terminar(); if (this.e) { this.escena(dt); if (!this.e || this.e.f) return; } this.l.forEach((o, i) => { o.position.y = o.base + Math.sin(t * 1.6 + i * 2) * 0.025; o.rotation.z = Math.sin(t * 1.1 + i) * 0.05; });
    const o = this.arma(); if (!o) { this.sin = (this.sin || 0) + dt; if (this.sin > 4) this.terminar(); return; } this.sin = 0;
    if (this.o !== o) { this.o = o; o.tambor.fill(0); o.tambor[0] = 1; o.infinito = false; o.gira(); if (this.e) { o.tambor.fill(0); o.tambor[(o.k + 5) % 6] = 1; } J.audio.efecto('tambor', o.grupo.getWorldPosition(V())); }
    if (this.fin > 0) { this.fin -= dt; if (this.fin <= 0) this.ronda(); return; }
    if (this.turno === 1 && (this.espera -= dt) <= 0) { const bala = o.tambor[o.k], p = this.l[1].position; if (this.e && ++this.e.n >= 2) { J.audio.efecto('disparo', p, 'revolver'); this.l[1].visible = false; J.audio.efecto('plop', p, 1.4); J.fx.chispas(p, 18, COL[1], 2.4); J.decir('Reventó el rojo. ¡Ganaste!', 'premio'); this.e.f = 'pierde'; this.e.t = 1.8; return; } if (bala) { o.tambor[o.k] = 0; o.avanza(); J.audio.efecto('disparo', p, 'revolver'); this.revienta(1); } else { o.avanza(); J.audio.efecto('vacio', p); this.turno = 0; J.decir('Clic. El rojo se salvó, te toca'); } }
  }
  da(i, O, d) { const w = this.l[i].position.clone().sub(O), t = w.dot(d); return t > 0 && w.addScaledVector(d, -t).length() < 0.24; }
  tiro(O, d) { if (!this.g.visible || this.fin > 0) return; for (const i of [0, 1]) if (this.l[i].visible && this.da(i, O, d)) return this.revienta(i); }
  clic(O, d) { if (!this.g.visible || this.fin > 0 || this.turno) return; if (!this.da(0, O, d)) return J.decir('Apúntale a tu globo, el azul'); this.turno = 1; this.espera = 1.5; J.decir('Clic. Te salvaste, le toca al rojo'); }
  get bloquea() { return this.g.visible && (this.turno === 1 && !this.e?.f || this.fin > 0) && !!this.o; }
  revienta(i) { const o = this.l[i]; o.visible = false; J.audio.efecto('plop', o.position, 1.4); J.fx.chispas(o.position, 18, COL[i], 2.4); this.fin = 4; if (i) { J.fx.confeti(o.position); J.audio.efecto('gana'); J.decir('Reventó el rojo. ¡Ganaste!', 'premio'); } else J.decir('Reventó tu globo. Otra ronda…', 'mal'); }
}
