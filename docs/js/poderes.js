// Los trajes con poderes: Centella (corre como rayo y frena el tiempo) y Titán (vuela y lanza rayos por los ojos). Y la capa.
import * as THREE from 'three';
import { J } from './j.js';
import { perforar, precalentar, marca } from './hoyos.js';
import { Persona } from './personajes.js';
const V = (...a) => new THREE.Vector3(...a), _a = V(), _b = V(), _c = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _uno = V(1, 1, 1);
export const HEROES = {
  centella: { nombre: 'Centella', sub: 'supervelocidad', capa: 0x35e0ff, ayuda: ['Palanca a fondo: corres como rayo y tumbas lo que toques. X frena el tiempo. A brinca más alto.', 'Corres como rayo con WASD. X frena el tiempo. Espacio brinca más alto.'] },
  titan: { nombre: 'Titán', sub: 'vuela y rayos en los ojos', capa: 0x8f1230, ayuda: ['A dos veces: vuelas (otras dos, bajas). A apretada te eleva hasta el espacio. Puño cerrado: atraviesa el pecho y al sacarlo traes el corazón (gatillo lo aplasta). Tres golpes tiran un edificio. Agarra a alguien y arrástralo contra el piso. X: rayos.', 'Espacio dos veces: vuelas; apretado te lleva hasta el espacio y Z baja. Clic: puñetazo, al pecho le sacas el corazón (otro clic lo aplasta). Tres golpes tiran un edificio. Clic derecho agarra: mira al piso y arrástralo. X: rayos. E: hablar.'] },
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
    this.traje = null; this.conCapa = false; this.capa = new Capa(); this.usa = false; this.golpes = new Map(); const lz = (color, opacity, a, b2) => { const g = new THREE.CylinderGeometry(a, b2, 1, 10, 1, true).rotateX(Math.PI / 2), m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }); return [0, 1].map(() => { const r = new THREE.Mesh(g, m); r.visible = false; r.frustumCulled = false; J.escena.add(r); return r; }); };
    this.rayos = [...lz(0xff2408, 0.42, 0.034, 0.02), ...lz(0xff7a1c, 0.75, 0.017, 0.011), ...lz(0xfff6d8, 1, 0.007, 0.0045)]; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, '#fffbe6'); gr.addColorStop(0.22, '#ffb03c'); gr.addColorStop(0.5, 'rgba(255,60,10,.45)'); gr.addColorStop(1, 'rgba(255,30,0,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); const mb = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }); this.brillos = [0, 1, 2].map(() => { const x = new THREE.Sprite(mb); x.visible = false; J.escena.add(x); return x; });
  }
  desmayo() { if (J.yo.muerto) return; J.red.enviar({ t: 'golpe', v: [0, 2.2, 0] }); setTimeout(() => { if (J.yo.muerto) J.decir('Te desmayaste. Ahorita te levantas en la entrada'); }, 60); }
  poner(k) { if (this.lento) this.frena(false); this.traje = this.traje === k ? null : k; this.conCapa = this.traje === 'titan'; J.yo.vuela = false; this.apaga(); this.vestirme(); this.capa.fuera(); if (this.traje === 'titan' && !precalentar.m) { const p = new Persona({}, { clave: 'ensayo' }); J.escena.add(p.grupo); precalentar(p); p.liberar(); } if (this.traje) { J.decir(HEROES[k].nombre); J.fx.chispas(J.yo.cabeza(V()).setY(1), 40, k === 'titan' ? 0xffc94a : 0x35e0ff, 2.4); J.audio.efecto('gana'); } J.menu.sucio(); }
  vestirme() { const a = { ...J.perfil.aspecto, heroe: this.traje }; J.yo.vestir(a); J.mi.vestir(a); J.reflejar(); }
  get rapidez() { return this.traje === 'centella' ? 5 : this.traje === 'titan' ? 1.6 : 1; }
  get brinco() { return this.traje ? 7.4 : 3.7; }
  frena(si) { this.lento = si; J.tiempo = si ? 0.12 : 1; J.decir(si ? 'El tiempo va lento' : 'Tiempo normal'); J.audio.efecto(si ? 'frena' : 'acelera'); }
  boton(si) { if (this.traje === 'centella') { if (si) this.frena(!this.lento); } else if (this.traje === 'titan') { this.usa = si; if (!si) this.apaga(); } }
  apaga() { this.usa = false; this.fz = 0; this.quema = null; for (const r of this.rayos) r.visible = false; for (const r of this.brillos) r.visible = false; }
  update(dt, t) {
    const y = J.yo; if (this.traje && this.conCapa) { this.capa.mat.color.set(HEROES[this.traje].capa); this.capa.update(dt, t); } else if (this.capa.malla.visible) this.capa.fuera(); if (!this.traje || y.muerto) { if (this.usa) this.apaga(); return; }
    if (this.traje === 'titan' && this.usa) this.ojos(dt);
    // a toda velocidad: estela y a volar quien se atraviese
    const c = y.cabeza(V()), v = this.antes ? c.clone().sub(this.antes).divideScalar(Math.max(dt, 0.005)) : V(); this.antes = c.clone(); const r = v.length(); if (r > 5.5 && r < 40 && !y.asiento) { if (this.traje === 'centella' && (this.sigE = (this.sigE || 0) - dt) < 0) { this.sigE = 0.035; const a = c.clone().add(V((Math.random() - 0.5) * 0.4, -0.3 - Math.random() * 1.1, (Math.random() - 0.5) * 0.4)); J.fx.trazo(a, a.clone().addScaledVector(v, -0.12).add(V(0, (Math.random() - 0.5) * 0.3, 0))); J.fx.chispas(a, 1, Math.random() < 0.5 ? 0x35e0ff : 0xf4fbff, 0.7); }
      for (const b of J.bots.en(y.lugar)) if (!b.caido && !b.rag) { const p = b.donde(); if (Math.hypot(p.x - c.x, p.z - c.z) < 0.55 && Math.abs(p.y - c.y + 0.5) < 1) J.bots.atropellar(b, [v.x * 0.55, 3, v.z * 0.55]); } }
    if (y.vr) for (const m of y.m) this.puno(m); else this.golpes2(y.m[1], dt);
  }
  puno(m) {   // puñetazo de verdad: puño cerrado y rápido
    if (m.obj || m.bot || m.trozo || m.vaso || m.pieza || m.organo || m.dentro || !(m.lat > 0.5 || m.gat > 0.5) || m.hist.length < 4) return; const v = J.yo.velMano(m), r = v.length(); if (r < 2.2) return; const p = m.sosten.getWorldPosition(V()), T = this.traje === 'titan';
    if (T && r > 2.8 && J.ruinas?.L === J.yo.lugar && performance.now() > (this.sigMuro || 0)) for (const k of J.ruinas.L.cajas) if (J.ruinas.alta(k) && p.x > k.x0 - 0.15 && p.x < k.x1 + 0.15 && p.z > k.z0 - 0.15 && p.z < k.z1 + 0.15 && p.y < k.h) { this.sigMuro = performance.now() + 420; J.ruinas.golpea(k, p.clone().addScaledVector(v, -0.2), v, 1.1 + r * 0.12, r > 6 ? 2 : 1); J.vibrar(m, 1, 200); return; }
    for (const b of J.bots.en(J.yo.lugar)) { if (performance.now() < (b.sigCorte || 0) || b.donde().distanceTo(p) > 1.4) continue; const h = J.bots.parteCerca(b, p); if (!h || h.d > 0.1) continue; b.sigCorte = performance.now() + 450; if (T && h.pieza === 1 && r > 2.5 && J.vis.atraviesa(b, m, p, v)) return; this.pega(b, h.pieza, p, v, r); J.vibrar(m, 1, 80); }
  }
  pega(b, k, p, v, r) { const T = this.traje === 'titan', f = T ? 2.1 : 1.3, w = [v.x * f, 2.6, v.z * f]; marca(b.p, p, 0.085, 0); J.vis.dano(b, T ? 12 : 5); if (J.bots.desgasta(b, k, r * (T ? 12 : 7))) { if (k > 1) J.bots.arranca(null, b, k); else if (T && k === 0) J.vis.parteCabeza(b); else J.bots.golpear(b, w, k, false, k === 0); } else if (T) J.bots.golpear(b, w, 1); else J.bots.herir(b, p, v.clone().normalize(), k, 'mano', false); if (b.rag) b.rag.empujar(v.clone().multiplyScalar(f * 0.6), k); J.audio.efecto('golpe', p, 1.4); }
  // en la compu, con el traje de Titán: clic es un puñetazo
  golpea(y) {
    const m = y.m[1]; if (m.organo) { J.vis.aplasta(m); return true; } if (this.traje !== 'titan' || y.muerto || y.asiento || m.obj || m.bot || m.trozo || m.vaso || m.golpe || m.dentro) return false; if (m.hit?.panel || m.hit?.f && !m.hit.bot) return false; const o = y.origen(m), d = o.direction.clone(), h = J.armas.rayo(y.lugar, o.origin.clone(), d); if (h.bot ? h.t > 2.7 : !(h.caja && h.t < 5 && J.ruinas.L === y.lugar && J.ruinas.alta(h.caja))) { if (m.hit?.f) return false; h.t = 1; h.p = o.origin.clone().addScaledVector(d, 1); h.bot = h.caja = null; } m.golpe = { t: 0, p: h.p, d, h }; J.audio.efecto('aire'); return true;
  }
  golpes2(m, dt) { const g = m.golpe; if (!g) return; g.t += dt; if (g.t > 0.12 && !g.ya) { g.ya = true; const { h, d, p } = g, v = d.clone().multiplyScalar(6); if (h.bot?.p) { if (h.pieza !== 1 || !J.vis.atraviesa(h.bot, m, p, v)) this.pega(h.bot, h.pieza, p, v, 5); } else if (h.caja && J.ruinas.L.cajas.includes(h.caja)) J.ruinas.golpea(h.caja, p.clone().addScaledVector(d, -0.5), d, 1.9); } if (m.dentro) g.t = Math.min(g.t, 0.16); if (g.t > 0.42) m.golpe = null; }
  ojos(dt) {   // los rayos van abriendo un hoyo: cruzan la cabeza o el pecho, y separan un brazo si insistes
    const y = J.yo, cam = J.cam, d = V(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(_q)).normalize(), c = y.cabeza(V()); let h = J.armas.rayo(y.lugar, c, d); const b = h.bot; if (b) {
      const r = perforar(b, c, d, dt); if (!r) h = J.armas.rayo(y.lugar, c, d, b); else { const { h: o } = r; J.vis.dano(b, dt * 9, dt * 0.4); if (!b.caido) { if (!b.rag && !b.enCarro) b.clavado = 0.3; b.dolor = Math.max(b.dolor || 0, 6); b.gesto('susto'); if ((b.sigL = (b.sigL || 0) - dt) < 0) { b.sigL = 0.55; J.audio.efecto('quejido', r.p, b.voz * 1.2); } } if (r.pasa) { h = J.armas.rayo(y.lugar, c, d, b); if ((this.sigG = (this.sigG || 0) - dt) < 0) { this.sigG = 0.09; J.fx.pintura(r.p.clone(), d, 4); } } else { h = { ...h, p: r.p, carne: true }; }
        if (r.pasa && !o.hecho) { const w = [d.x * 1.2, 0.3, d.z * 1.2]; if (o.pieza === 0 && o.r > 0.034) { o.hecho = true; if (!b.caido) J.bots.golpear(b, w, 0, false, true); } else if (o.pieza === 1) { o.hecho = true; if (!b.caido) J.bots.golpear(b, w, 1, false, J.bots.corazon(b, c, d)); } else if (o.pieza > 1 && o.r > 0.042) { o.hecho = true; J.bots.arranca(null, b, o.pieza); } } }
    }
    this.fz = Math.min(1, (this.fz || 0) + dt * 7); const f = this.fz, vib = 0.85 + Math.random() * 0.3; this.rayos.forEach((r, i) => { const o = _a.set(i % 2 ? 0.034 : -0.034, -0.07, -0.5).applyQuaternion(_q).add(c), l = o.distanceTo(h.p), k = i > 1 ? vib * (0.9 + Math.random() * 0.25) : vib; r.visible = true; r.position.copy(o).add(h.p).multiplyScalar(0.5); r.quaternion.setFromUnitVectors(_b.set(0, 0, 1), _c.subVectors(h.p, o).normalize()); r.scale.set(k * f, k * f, l); });
    this.brillos.forEach((s, i) => { s.visible = true; if (i === 2) { s.position.copy(h.p).addScaledVector(d, -0.05); s.scale.setScalar((0.4 + Math.min(1.6, h.t * 0.05)) * (0.8 + Math.random() * 0.45)); } else { s.position.set(i ? 0.034 : -0.034, -0.07, -0.5).applyQuaternion(_q).add(c); s.scale.setScalar(0.05 + Math.random() * 0.02); } });
    if ((this.sigZ = (this.sigZ || 0) - dt) < 0) { this.sigZ = 0.06; if ((this.nz = (this.nz || 0) + 1) % 2) J.audio.efecto('laser', h.p); J.fx.chispas(h.p, 5, [0xffb62e, 0xfff0b0, 0xff4a1a], 2.2, h.n); if (!h.carne && h.t < 49 && h.p.y < 160 && !h.caja?.item) { if (!this.ultQ || this.ultQ.distanceTo(h.p) > 0.09) { this.ultQ = h.p.clone(); J.fx.mancha(h.p, h.n, 0.13, 0x0d0907); J.fx.brasa(h.p, h.n); } if (Math.random() < 0.35) J.fx.polvo(h.p, 1, 0.22, 0x4a4440); } if (h.caja?.item) J.escenario.balazo(h.caja.item); }
    const Q = this.quema, k = h.caja; if (k && J.ruinas.L === y.lugar && J.ruinas.alta(k) && Q?.k === k && Q.p.distanceTo(h.p) < 1.1) { if ((Q.t += dt) > 0.6) { J.ruinas.abre(k, c, d, 0.5, 1.6); J.fx.polvo(h.p, 4, 0.6, 0x5a5048); this.quema = null; } } else this.quema = k ? { k, p: h.p.clone(), t: 0 } : null;
  }
}
