// Lo de adentro: órganos con su propia física, tripas de cuerda, muñones, cortes en dos y el pulso de cada quien.
import * as THREE from 'three';
import { Obra, mate } from './obra.js';
import { Persona, ANCHO, HOMBRO } from './personajes.js';
import { Ragdoll } from './ragdoll.js';
import { Tablero, ORO } from './tablero.js';
import { boquete, rajar, abrirMas, marca, cortar, munon, otroMaterial } from './hoyos.js';
import { J } from './j.js';
const V = (...a) => new THREE.Vector3(...a), _a = V(), _b = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), Y = V(0, 1, 0), CERO = new THREE.Matrix4().makeScale(0, 0, 0), rnd = k => (Math.random() - 0.5) * k;
export const ESPACIO = 165;   // arriba de aquí ya no hay gravedad
const HACE = {
  corazon: o => { o.bola(0.05, 0xb3121c, 0, 0, 0, 1, 1.2, 0.9); o.bola(0.036, 0x9a0e18, 0.026, 0.026, 0.008, 1, 1.1, 1); o.bola(0.034, 0xa81420, -0.028, 0.024, 0.004, 1, 1.1, 1); o.cil(0.015, 0.017, 0.055, 0xd8504a, 0.006, 0.075, 0, 0, 0, -0.25); o.cil(0.011, 0.013, 0.05, 0x4a5fae, -0.022, 0.068, 0.006, 0, 0, 0.4); o.cil(0.01, 0.012, 0.04, 0xd8504a, 0.032, 0.058, -0.006, 0, 0, -0.7); for (const [x, y, a] of [[0.012, -0.012, 0.4], [-0.018, -0.006, -0.5], [0.03, 0.004, 0.9]]) o.cil(0.0028, 0.002, 0.06, 0x5d0a22, x, y, 0.045 - Math.abs(x) * 0.3, 0.15, 0, a, 5); },
  pulmon: o => { o.bola(0.06, 0xe08f92, 0, 0, 0, 0.8, 1.55, 0.75); o.bola(0.045, 0xd67f84, 0.018, -0.045, 0.004, 1, 1.1, 0.9); o.cil(0.01, 0.012, 0.05, 0xf0d8cc, -0.03, 0.05, 0, 0, 0, 0.7); },
  higado: o => { o.bola(0.07, 0x7a1f1a, 0, 0, 0, 1.35, 0.72, 0.8); o.bola(0.045, 0x8a2720, -0.065, -0.008, 0, 1.1, 0.7, 0.8); o.bola(0.016, 0x4f8a3a, 0.03, -0.042, 0.03, 1, 1.4, 1); },
  estomago: o => { o.bola(0.05, 0xe5a088, 0, 0, 0, 1, 1.3, 0.85); o.bola(0.035, 0xdc9079, 0.032, -0.045, 0, 1.2, 0.9, 0.9); o.cil(0.012, 0.014, 0.05, 0xefb9a4, -0.012, 0.075, 0, 0, 0, 0.3); },
  rinon: o => { o.bola(0.028, 0x8f2a24, 0, 0.012, 0, 1, 1.2, 0.8); o.bola(0.028, 0x8f2a24, 0.006, -0.018, 0, 1, 1.1, 0.8); o.cil(0.005, 0.005, 0.04, 0xf0d0a0, -0.028, 0, 0, 0, 0, 1.4, 6); },
  cerebro: o => { for (const s of [-1, 1]) { o.bola(0.05, 0xe59aa4, s * 0.024, 0, 0, 0.8, 0.95, 1.3); for (let i = 0; i < 6; i++) o.pon(new THREE.TorusGeometry(0.03 + Math.sin(i / 5 * 3.14) * 0.014, 0.008, 5, 12, 3.3), i % 2 ? 0xd98792 : 0xeca9b1, s * 0.028, 0, -0.055 + i * 0.022, 0, 0, s > 0 ? -1.6 : 1.5); } o.bola(0.02, 0xd98792, 0, -0.045, -0.03, 1, 1.4, 1); },
  hueso: o => { o.cil(0.009, 0.009, 0.11, 0xf2e9d6, 0, 0, 0, 0, 0, 0, 8); for (const y of [-1, 1]) for (const s of [-1, 1]) o.bola(0.012, 0xf2e9d6, s * 0.008, y * 0.055, 0); },
};
const NOMBRE = { corazon: 'el corazón', pulmon: 'un pulmón', higado: 'el hígado', estomago: 'el estómago', rinon: 'un riñón', cerebro: 'el cerebro', hueso: 'un hueso' }, RAD = { corazon: 0.055, pulmon: 0.06, higado: 0.05, estomago: 0.055, rinon: 0.03, cerebro: 0.055, hueso: 0.014 };
const NT = 22, PT = 0.052, MT = 8, MAXO = 44, H = 1 / 72;
// un latido: 0 en reposo, 1 en el golpe
const late = f => Math.exp(-((f - 0.1) ** 2) / 0.004) + 0.6 * Math.exp(-((f - 0.32) ** 2) / 0.006);
const ecg = f => 0.13 * Math.exp(-((f - 0.16) ** 2) / 0.0012) - 0.16 * Math.exp(-((f - 0.27) ** 2) / 0.00018) + Math.exp(-((f - 0.3) ** 2) / 0.00022) - 0.3 * Math.exp(-((f - 0.335) ** 2) / 0.0002) + 0.24 * Math.exp(-((f - 0.55) ** 2) / 0.003);
export class Visceras {
  constructor() {
    this.l = []; this.cuerdas = []; this.t = 0; this.mat = mate({ roughness: 0.24 }); this.geos = {}; for (const k in HACE) { const o = new Obra(); HACE[k](o); this.geos[k] = o.geo(); }
    const seg = new THREE.CapsuleGeometry(0.0165, PT * 0.8, 3, 8).rotateX(Math.PI / 2); this.tri = new THREE.InstancedMesh(seg, new THREE.MeshStandardMaterial({ roughness: 0.25 }), NT * MT); this.tri.frustumCulled = false; this.tri.count = 0; const c = new THREE.Color(); for (let i = 0; i < NT * MT; i++) { this.tri.setMatrixAt(i, CERO); this.tri.setColorAt(i, c.set(i % 2 ? 0xe79d95 : 0xd9857f)); } J.escena.add(this.tri);
    this.ver = localStorage.aurum_pulso !== 'no'; this.hist = new Float32Array(150); this.ih = 0; this.fase = 0; this.pul = new Tablero(0.62, 0.3, 520, t => this.pintaPulso(t)); this.pul.malla.visible = false; this.pul.malla.material.depthTest = false; this.pul.malla.renderOrder = 33; J.escena.add(this.pul.malla);
    this.ens = Object.values(this.geos).map(g => { const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.scale.setScalar(0.0001); J.escena.add(m); return m; });   // para que estén listos desde el inicio
  }
  listo() { for (const m of this.ens) m.removeFromParent(); this.ens = []; }
  // ---------- vida ----------
  vital(b) { return b.vit ??= { s: 100, fuga: 0, sus: 0, muerto: b.caido ? 9 : 0 }; }
  dano(b, n, fuga = 0) { if (!b) return; const v = this.vital(b); if (b.caido) return; v.s = Math.max(0, v.s - n); v.fuga = Math.min(9, v.fuga + fuga); v.sus = 1; }
  mata(b, v = [0, 0.3, 0], pieza = 1) { this.vital(b).s = 0; if (b.caido) return; J.bots.golpear(b, v, pieza, false, true); if (!b.caido) { b.caido = true; b.p.cara('ko'); J.bots.testigos(b); } }
  bpm(b) { const v = b.vit; if (b.sinCorazon || b.caido) return 0; if (!v) return 74; const miedo = v.sus * 38 + (b.rag ? 18 : 0) + (b.dolor > 0 ? 14 : 0); return Math.round(v.s > 45 ? 74 + miedo + (100 - v.s) * 0.75 : Math.max(18, (74 + miedo + 41) * (v.s / 45) ** 0.8)); }
  // ---------- órganos ----------
  suelta(tipo, p, v = V()) {
    const m = new THREE.Mesh(this.geos[tipo], this.mat), x = { tipo, m, p: p.clone(), v: v.clone(), w: V(rnd(14), rnd(14), rnd(14)), r: RAD[tipo], L: J.yo.lugar, quieto: 0, mano: null, vive: tipo === 'corazon' ? 90 : 0, f: 0, gota: 0 }; m.quaternion.setFromEuler(new THREE.Euler(rnd(6), rnd(6), rnd(6))); J.escena.add(m); this.l.push(x); if (this.l.length > MAXO) this.quita(this.l.find(o => !o.mano)); return x;
  }
  quita(x) { if (!x) return; if (x.mano) x.mano.organo = null; x.m.removeFromParent(); this.l = this.l.filter(o => o !== x); }
  limpiar() { for (const x of [...this.l]) this.quita(x); for (const m of J.yo.m) m.organo = m.dentro = null; this.cuerdas = []; this.tri.count = 0; }
  // tripas: una cuerda; si trae dueño, el primer punto sigue pegado a la panza
  tripa(b, p, v) { const c = { b, L: J.yo.lugar, p: [], a: [], quieto: 0 }; for (let i = 0; i < NT; i++) { const q = p.clone().add(V(rnd(0.05), -i * 0.004, rnd(0.05))); c.p.push(q); c.a.push(q.clone().addScaledVector(v, -H * (0.4 + i / NT)).add(V(rnd(0.012), rnd(0.01), rnd(0.012)))); } this.cuerdas.push(c); if (this.cuerdas.length > MT) this.cuerdas.shift(); return c; }
  adentro(b, y = 0.17, z = 0.1, x = 0) { const t = b.p.h.torso; b.p.grupo.updateWorldMatrix(true, false); t.updateWorldMatrix(true, false); return t.localToWorld(V(x, y, z)); }
  frente(b) { return V(0, 0, 1).transformDirection(b.p.h.torso.matrixWorld); }
  tiene(b, k) { return !(b.sinOrg ??= {})[k]; }
  saca(b, k, p, v) { if (!this.tiene(b, k)) return null; b.sinOrg[k] = true; const [t] = k.split('_'); return k === 'tripa' ? this.tripa(b, p, v) : this.suelta(t, p, v); }
  // ---------- cortes ----------
  raja(b, punto, v) {   // el filo abre la ropa y la carne por donde pasó
    const c = this.adentro(b, 0.24, 0), d = c.clone().sub(punto); const f = this.frente(b); if (d.setY(d.y * 0.3).lengthSq() < 0.0009) d.copy(f).negate(); d.normalize(); const e = v.clone().addScaledVector(d, -v.dot(d)); if (e.lengthSq() < 1e-5) e.set(1, 0.5, 0); const h = rajar(b, punto.clone().setY(punto.y), d, e.normalize(), 0.05 + Math.min(0.06, v.length() * 0.008), 0.011, 0.045); if (h) marca(b.p, punto, 0.08, 1); return h;
  }
  destripa(b, v = V()) {
    if (b.abierto) return; b.abierto = true; const f = this.frente(b), p = this.adentro(b, 0.15, 0.13), h = rajar(b, p, f.clone().negate(), V(1, 0.25, 0).applyQuaternion(b.p.h.torso.getWorldQuaternion(_q)), 0.09, 0.014, 0.06); b.herida = h ? { h, t: 0 } : null; marca(b.p, p, 0.13, 1); const s = f.clone().multiplyScalar(1.1).addScaledVector(v, 0.12);
    J.audio.efecto('viscera', p, 1.2); J.fx.gotas(p, 34, 1.3, f); this.saca(b, 'tripa', p, s); b.sale = [[0.25, 'estomago'], [0.6, 'higado'], [1, 'rinon_1'], [1.4, 'rinon_2']]; J.fx.chorro(() => b.p?.grupo.parent && b.abierto ? { p: this.adentro(b, 0.14, 0.12), d: this.frente(b) } : null, 7, 0.7);
    this.dano(b, 38, 5); if (!b.caido) { J.bots.derriba(b, [s.x, 0.5, s.z], 1); b.dolor = 20; }
  }
  // sangre y hueso en los dos lados de donde se separó algo
  corte(b, k, otro) {
    const T = b.p, q = T.k; if ((b.cortes ??= new Set()).has(k)) return; b.cortes.add(k); const [x, y, z, d] = [[0, 0.575, 0, V(0, 1, 0)], null, [ANCHO * q, HOMBRO, 0, V(1, 0, 0)], [-ANCHO * q, HOMBRO, 0, V(-1, 0, 0)], [0.085, -0.045, 0, V(0, -1, 0)], [-0.085, -0.045, 0, V(0, -1, 0)]][k], r = k === 0 ? 0.052 : k < 4 ? 0.052 : 0.075; munon(T, 'torso', x, y, z, d, r); munon(otro, ['cabeza', '', 'supI', 'supD', 'musI', 'musD'][k], 0, k === 0 ? -0.105 : 0, 0, k === 0 ? V(0, -1, 0) : V(0, 1, 0), r * 0.95);
    J.fx.chorro(() => T.grupo.parent && b.cortes?.has(k) ? { p: this.adentro(b, y, z, x), d: d.clone().transformDirection(T.h.torso.matrixWorld) } : null, k === 0 ? 11 : 9, k === 0 ? 1.25 : 1); const n = ['cabeza', '', 'supI', 'supD', 'musI', 'musD'][k]; J.fx.chorro(() => otro.grupo.parent && otro.h[n].scale.x > 0.1 ? { p: otro.h[n].getWorldPosition(V()), d: null } : null, 6, 0.4); marca(T, this.adentro(b, y - 0.06, 0.08, x * 0.9), 0.11, 1); J.audio.efecto('viscera', this.adentro(b, y, z, x));
  }
  trozo(b, pieza, faltan, mat) {   // una copia del cuerpo que solo enseña lo que se separó
    const r = J.bots.ragdoll(b), p = new Persona(b.ropa, { geo: b.p.malla.geometry }); b.L.grupo.add(p.grupo); p.grupo.position.copy(b.p.grupo.position); p.grupo.quaternion.copy(b.p.grupo.quaternion); p.malla.material = mat; for (const q of faltan) p.faltan.add(q); const L = b.L, rag = new Ragdoll(p, { suelo: J.bots.suelo(L), cajas: c => J.cajas(L).filter(x => c.x > x.x0 - 1.4 && c.x < x.x1 + 1.4 && c.z > x.z0 - 1.4 && c.z < x.z1 + 1.4 && x !== J.carros?.choque) });
    r.p.forEach((q, n) => { rag.p[n].copy(q); rag.a[n].copy(r.a[n]); }); p.h.cabeza.quaternion.copy(b.p.h.cabeza.quaternion); for (const q of faltan) if (q !== 1) rag.desprender(q); if (pieza === 0) rag.desprender(0); p.cara('ko'); p.ocultar(); const g = { p, rag, L, pieza, caido: true }; J.bots.guardaTrozo(g); return g;
  }
  parteCabeza(b, m1, m2) {
    if (b.p.faltan.has(0)) return false; const c = (b.rag ? b.rag.p[5] : b.cabeza).clone(), suelta = b.rag?.suelta; this.mata(b, [rnd(0.6), 0.4, rnd(0.6)], 1); const r = J.bots.ragdoll(b), g = [1, -1].map(s => { const g = this.trozo(b, 0, [1, 2, 3, 4, 5], otroMaterial(b.p)); cortar(g.p, 1, V(-s, 0, 0), 0); return g; }); const lado = V(1, 0, 0).applyQuaternion(b.p.h.cabeza.getWorldQuaternion(_q)); if (!suelta) { this.corte(b, 0, b.p); r.desprender(0); } b.p.faltan.add(0); b.p.ocultar();
    g.forEach((x, i) => { const s = i ? -1 : 1, q = x.rag; q.p[5].copy(c).addScaledVector(lado, s * 0.03); q.a[5].copy(q.p[5]).addScaledVector(lado, -s * 0.022).y -= 0.016; }); for (const m of J.yo.m) if (m.trozo?.b === b && m.trozo.pieza === 0) m.trozo = null; [m1, m2].forEach((m, i) => { if (m) m.trozo = { b: g[i], i: 5, pieza: 0 }; });
    this.saca(b, 'cerebro', c, V(rnd(0.8), 1.4, rnd(0.8))); J.audio.efecto('viscera', c, 1.4); J.audio.efecto('corte', c, 1.3); J.fx.gotas(c, 60, 2, V(0, 0.6, 0)); J.fx.pintura(c, null, 12); return true;
  }
  parteCuerpo(b, v = V()) {
    if (b.partido || b.p.faltan.has(1)) return; b.partido = true; this.destripa(b, v); this.mata(b, [v.x * 0.2, 0.8, v.z * 0.2]); const F = b.p.faltan, r = J.bots.ragdoll(b), g = this.trozo(b, F.has(4) ? 5 : 4, new Set([0, 2, 3, ...F]), otroMaterial(b.p)); cortar(g.p, 0, V(0, 1, 0), 0.15); cortar(b.p, 0, V(0, -1, 0), -0.15); g.media = true;
    for (const k of [4, 5]) { F.add(k); r.desprender(k); } b.sinPie = true; b.p.ocultar(); const p = this.adentro(b, 0.15, 0), up = Y.clone().transformDirection(b.p.h.torso.matrixWorld); r.empujar(up.clone().multiplyScalar(1.6).add(V(v.x * 0.2, 0.7, v.z * 0.2)), 1, 0.3); g.rag.empujar(up.multiplyScalar(-1).add(V(-v.x * 0.1, 0.4, -v.z * 0.1)), 1, 0.3);
    J.audio.efecto('corte', p, 1.5); J.audio.efecto('viscera', p, 1.5); J.fx.gotas(p, 70, 2); J.fx.pintura(p, null, 16); for (const k of ['pulmon_1', 'pulmon_2', 'higado', 'estomago', 'rinon_1', 'rinon_2']) this.saca(b, k, p.clone().add(V(rnd(0.1), rnd(0.1), rnd(0.1))), V(rnd(2.4), 1 + Math.random() * 1.6, rnd(2.4)));
  }
  revienta(b, fuerza = 5, v0 = V()) {   // en mil pedazos
    if (b.pedazos) return; b.pedazos = true; const c = b.donde().clone(), T0 = J.bots.trozos.length; this.mata(b, [0, 1, 0]); if (!b.partido) this.parteCuerpo(b); for (const k of [2, 3, 4, 5]) if (!b.p.faltan.has(k)) J.bots.arrancaVivo(b, k, null, null, true); if (Math.random() < 0.5 || b.rag.suelta) this.parteCabeza(b); else if (!b.p.faltan.has(0)) J.bots.arranca(null, b, 0);
    for (const k of ['corazon', 'cerebro']) if (k !== 'corazon' || !b.sinCorazon) this.saca(b, k, c, V(rnd(4), 3, rnd(4))); b.sinCorazon = true; for (let i = 0; i < 5; i++) this.suelta('hueso', c, V(rnd(fuerza), 2 + Math.random() * 3, rnd(fuerza))); for (const x of this.l) if (x.p.distanceTo(c) < 1) x.v.add(V(rnd(fuerza * 1.6), Math.random() * fuerza * 0.7, rnd(fuerza * 1.6))).add(v0);
    const lanza = g => g.rag.empujar(V(rnd(fuerza * 1.7), 1 + Math.random() * fuerza * 0.6, rnd(fuerza * 1.7)).add(v0), 1, 2); lanza(b); J.bots.trozos.slice(Math.max(0, Math.min(T0, J.bots.trozos.length - 8))).forEach(g => { if (g.rag.p[g.pieza ? 0 : 5].distanceTo(c) < 3) lanza(g); }); J.fx.gotas(c, 170, fuerza * 0.8); J.fx.polvo(c, 7, 0.55, J.fx.modo === 'sangre' ? 0x8a1016 : 0x7a35c0); if (c.y < 3) { for (let i = 0; i < 12; i++) J.fx.mancha(V(c.x + rnd(3.4), 0, c.z + rnd(3.4)), Y, 0.3); J.fx.charco(c, 1.1); } J.audio.efecto('viscera', c, 2); J.audio.efecto('bum', c); J.audio.efecto('plop', c, 1.5);
  }
  // ---------- el puño adentro ----------
  atraviesa(b, m, p, v) {
    const d = v.clone().normalize(), c = this.adentro(b, 0.2, 0), q = p.clone(); q.lerp(c, 0.3); const h = boquete(b, q, d, 0.056); if (!h) return false; const sale = h.b.localToWorld(h.a.clone().addScaledVector(h.d, h.largo)), entra = h.b.localToWorld(h.a.clone()); m.dentro = { b, h, t: 0, listo: !b.sinCorazon, ancla: b.rag ? [b.rag.p[2].clone(), b.rag.p[3].clone()] : null }; marca(b.p, entra, 0.13, 1); marca(b.p, sale, 0.15, 1); J.fx.gotas(sale, 60, 2.6, d.clone().multiplyScalar(3)); J.fx.gotas(entra, 18, 1.2, d.clone().negate()); J.fx.pintura(sale, d.clone().multiplyScalar(2), 14); J.audio.efecto('viscera', p, 1.6); J.audio.efecto('golpe', p, 1.8); J.vibrar(m, 1, 220); this.dano(b, 30, 3); b.dolor = 20; b.clavado = 1; b.p.cara('susto'); if (!b.caido) J.audio.efecto('grito', p, b.voz * 0.8); return true;
  }
  sacaCorazon(m) {   // la mano sale… con algo
    const { b } = m.dentro; m.dentro = null; if (!b.p) return; const p = m.sosten.getWorldPosition(V()); J.audio.efecto('viscera', p, 1.6); J.fx.gotas(p, 40, 1.4); J.fx.chorro(() => b.p?.grupo.parent && b.sinCorazon ? { p: this.adentro(b, 0.24, 0.1), d: this.frente(b) } : null, 10, 1); if (b.sinCorazon) return; b.sinCorazon = true; (b.sinOrg ??= {}).corazon = true; const x = this.suelta('corazon', p); this.toma(m, x); J.vibrar(m, 1, 160); b.firme = true; this.mata(b, [0, 0.2, 0]); b.firme = false; J.decir('Tienes su corazón', 'giro');
  }
  // ---------- agarrar ----------
  toma(m, x) { if (x.mano) x.mano.organo = null; x.mano = m; m.organo = x; x.quieto = 0; J.vibrar(m, 0.5, 40); J.audio.efecto('plop', x.p); }
  cerca(m, p) {   // la mano toca un órgano o una tripa
    let q = null, d = 0.13; for (const x of this.l) if (x.L === J.yo.lugar && x.mano !== m) { const e = x.p.distanceTo(p) - x.r * 0.6; if (e < d) { d = e; q = x; } } if (q) { this.toma(m, q); return true; }
    for (const c of this.cuerdas) if (c.L === J.yo.lugar) for (let i = c.b ? 1 : 0; i < NT; i++) if (c.p[i].distanceTo(p) < d * 0.8) { m.organo = { cuerda: c, i }; J.vibrar(m, 0.4, 40); return true; } return false;
  }
  libera(m, v) { const x = m.organo; if (!x) return; m.organo = null; if (x.cuerda) return; x.mano = null; x.v.copy(v).multiplyScalar(1.15); x.w.set(rnd(9), rnd(9), rnd(9)); x.quieto = 0; }
  aplasta(m) { const x = m.organo; if (!x || x.cuerda) return; const p = x.p.clone(); this.quita(x); J.fx.gotas(p, 46, 1.7); J.fx.pintura(p, null, 8); J.audio.efecto('viscera', p, 1.8); J.audio.efecto('plop', p, 1.4); J.vibrar(m, 1, 150); }
  apunta(esf, mejor, m) { if (m.organo || m.obj) return; for (const x of this.l) if (x.L === J.yo.lugar && !x.mano) { const t = esf(x.p.x, x.p.y, x.p.z, x.r + 0.05); if (t > 0 && t < 3.2) mejor({ t, organo: x, texto: 'Tomar ' + NOMBRE[x.tipo], f: () => this.toma(m, x) }); } }
  // ---------- arrastrar contra el piso ----------
  arrastra(b, dt) {
    const r = b.rag, P = r.p; let q = null, vm = 0; for (const i of [5, 2, 3, 0, 1]) { if (b.p.faltan.has(i === 5 ? 0 : 1) || P[i].y > 0.24) continue; const v = _a.subVectors(P[i], (b.rastro ??= {})[i] || P[i]).setY(0).length() / Math.max(dt, 0.005); if (v > vm && v < 40) { vm = v; q = i; } } const antes = b.rastro || {}, d = q == null ? null : P[q].clone().sub(antes[q] || P[q]).setY(0); b.rastro = {}; for (const i of [0, 1, 2, 3, 5]) b.rastro[i] = P[i].clone();
    if (q != null && vm > 1.2 && (!b.ultR || b.ultR.distanceTo(P[q]) > 0.16)) { const p = b.ultR = P[q].clone(), f = Math.min(1, vm / 7); if (!b.ultL || b.ultL.distanceTo(p) > 0.34) { b.ultL = p; J.fx.grieta(p, 0.3 + f * 0.32, f > 0.3 ? 2 : 1); } J.fx.embarra(p, d.lengthSq() ? d : V(1, 0, 0), 0.14 + f * 0.1); if (Math.random() < 0.6) J.fx.polvo(p, 1, 0.22 + f * 0.25); J.fx.gotas(p, 3, 1, d.normalize()); marca(b.p, V(p.x, p.y - 0.09, p.z), 0.07 + f * 0.03, Math.random() < 0.6 ? 0 : 1); J.audio.efecto('grieta', p, 0.5 + f); for (const m of J.yo.m) if (m.bot === b) J.vibrar(m, 0.4 + f * 0.6, 40); this.dano(b, 0.4 + f * 0.9, 0.02); b.dolor = Math.max(b.dolor || 0, 6); if (!b.caido && Math.random() < 0.12) J.audio.efecto('quejido', p, b.voz * 1.2); }
  }
  azota(b, v) {   // cayó o lo estrellaste: se rompe el piso
    const c = b.donde(), n = performance.now(); if (c.y > 1.2 || n < (b.sigAz || 0)) return; b.sigAz = n + 450; const f = Math.min(1.6, v / 9), p = V(c.x, 0, c.z); J.fx.grieta(p, 0.6 + f * 0.9, 5 + Math.round(f * 5)); J.fx.polvo(p, 3 + Math.round(f * 4), 0.4 + f * 0.4); J.audio.efecto('grieta', c, 1.4); J.audio.efecto('golpe', c, 1.6); J.fx.pintura(c, null, 8); for (let i = 0; i < 3; i++) marca(b.p, V(c.x + rnd(0.3), c.y - 0.1, c.z + rnd(0.3)), 0.09, i ? 0 : 1); for (const m of J.yo.m) if (m.bot === b) J.vibrar(m, 1, 130); this.dano(b, 6 + f * 14, 0.2); b.dolor = Math.max(b.dolor || 0, 9);
  }
  // ---------- manos sucias: se manchan de lo que tocan y de lo que les salpica, y así se quedan ----------
  salpica(p, n) { const y = J.yo; if (!y?.lugar) return; for (const m of y.m) { if (!m.grupo.visible) continue; const d = m.sosten.getWorldPosition(_s).distanceTo(p), R = y.vr ? 0.45 : 1.5; if (d < R) m.sucia = Math.min(1, m.sucia + Math.min(n, 30) * (y.vr ? 0.012 : 0.006) * (1 - d / R)); } }
  mancha(m, k) { m.sucia = Math.max(m.sucia, k); }
  sucias(dt) { for (const m of J.yo.m) { if (m.dentro) this.mancha(m, 1); else if (m.organo) this.mancha(m, 0.85); else if (m.trozo) this.mancha(m, 0.7); else { const b = m.bot; if (b && (b.cortes?.size || b.abierto || b.vit?.fuga > 0.4)) this.mancha(m, 0.5); } m.suc.value += (m.sucia - m.suc.value) * Math.min(1, dt * 5); } }
  // ---------- cada cuadro ----------
  cuerpo(b, dt) {   // lo que le va pasando a cada persona herida
    const v = b.vit, r = b.rag; if (b.herida && (b.herida.t += dt) < 1.6 && b.p.hoyos?.includes(b.herida.h)) { if ((b.herida.n = (b.herida.n || 0) - dt) < 0) { b.herida.n = 0.12; abrirMas(b.p, b.herida.h, 0.05); } } if (b.sale) { b.tSale = (b.tSale || 0) + dt; while (b.sale.length && b.tSale > b.sale[0][0]) { const [, k] = b.sale.shift(); this.saca(b, k, this.adentro(b, 0.14, 0.14), this.frente(b).multiplyScalar(0.9)); J.audio.efecto('plop', b.donde()); } if (!b.sale.length) { b.sale = null; b.tSale = 0; } }
    if (!v) return; if (b.caido) { v.muerto += dt; if (!v.charco && r && v.muerto > 0.8 && b.donde().y < 0.6) { v.charco = true; J.fx.charco(b.donde(), 0.75); } return; }
    v.sus = Math.max(0, v.sus - dt * 0.25); if (v.s <= 0) { this.mata(b); J.decir('Se quedó sin pulso'); return; } if (v.fuga > 0) { v.s -= v.fuga * dt; if (v.fuga < 1) v.fuga = Math.max(0, v.fuga - dt * 0.02); if ((v.g = (v.g || 0) - dt) < 0) { v.g = Math.max(0.12, 0.7 - v.fuga * 0.2); J.fx.gotas(this.adentro(b, 0.1 + Math.random() * 0.2, 0.13), 1, 0.1); if (r && !v.charco && r.quieto > 0.1 && b.donde().y < 0.5) { v.charco = true; J.fx.charco(b.donde(), 0.45); } } } else if (v.s < 100) v.s = Math.min(100, v.s + dt * 0.5);
    if (v.s <= 0) { this.mata(b); J.decir('Se quedó sin pulso'); }
  }
  update(dt, t) {
    const y = J.yo, L = y.lugar; this.t = t; this.sucias(dt); const ha = Math.min(dt, 0.033);
    for (const m of y.m) {
      const D = m.dentro; if (D) { D.t += dt; const b = D.b; if (!b.p || !b.p.hoyos?.includes(D.h)) m.dentro = null; else { b.clavado = 0.4; const q = D.h.b.localToWorld(D.h.a.clone()), p = m.sosten.getWorldPosition(V()), f = D.h.d.clone().transformDirection(D.h.b.matrixWorld), s = p.clone().sub(q).dot(f); if ((D.g = (D.g || 0) - dt) < 0) { D.g = 0.07; J.fx.gotas(q, 2, 0.4, f.clone().negate()); if (D.t > 0.25) J.vibrar(m, 0.25 + 0.5 * late((t * 2) % 1), 50); } if (y.vr ? D.t > 0.12 && (s < -0.1 || p.distanceTo(q) > 0.55) : D.t > 0.5) { if (y.vr ? m.lat > 0.4 || m.gat > 0.4 : true) this.sacaCorazon(m); else m.dentro = null; } } }
      const T = m.trozo; if ((T || m.organo) && (m.gota = (m.gota || 0) - dt) < 0) { m.gota = 0.14 + Math.random() * 0.16; J.fx.gotas(m.sosten.getWorldPosition(_a).add(_b.set(0, -0.05, 0)), 1, 0.08); } if (m.organo && !m.organo.cuerda && y.vr) { if (m.gat > 0.85 && m.eraG < 0.5) this.aplasta(m); m.eraG = m.gat; } else m.eraG = 1;
    }
    const [A, B] = y.m; if (A.trozo && B.trozo && A.trozo.b === B.trozo.b && A.trozo.pieza === 0 && B.trozo.pieza === 0 && J.bots.l.get(A.trozo.b.id) === A.trozo.b) { const p = A.sosten.getWorldPosition(V()), q = B.sosten.getWorldPosition(V()), d = p.distanceTo(q); y.abre ??= d; if (d > y.abre + 0.14) { const b = A.trozo.b, l = V(1, 0, 0).applyQuaternion(b.p.h.cabeza.getWorldQuaternion(_q)), s = p.sub(q).dot(l) > 0; this.parteCabeza(b, s ? A : B, s ? B : A); J.vibrar(A, 1, 150); J.vibrar(B, 1, 150); y.abre = null; } } else y.abre = null;
    for (const x of [...this.l]) {
      x.m.visible = x.L === L; if (x.L !== L) continue; if (x.vive > 0) { x.vive -= x.mano ? dt * 0.3 : dt; const f = x.f; x.f = (x.f + dt * (x.vive > 25 ? 1.35 : 0.35 + x.vive / 25)) % 1; if (x.f < f || (f < 0.02 && !x.son)) { x.son = 1; J.audio.efecto('latido', x.p, x.mano ? 1.3 : 0.6); if (x.mano) J.vibrar(x.mano, 0.8, 60); if (x.mano || Math.random() < 0.4) J.fx.gotas(x.p, 3, 0.7, _b.set(0, 1.2, 0)); } const k = 1 - 0.16 * late(x.f); x.m.scale.set(k, 1 + (1 - k) * 0.35, k); }
      if (x.mano) { if (!x.mano.grupo.visible && y.vr) { this.libera(x.mano, V()); continue; } x.p.copy(x.mano.sosten.getWorldPosition(_a)); if (!y.vr) x.p.add(_b.set(0, 0.045, 0)); x.mano.sosten.getWorldQuaternion(_q); x.m.quaternion.slerp(_q, 0.25); x.m.position.copy(x.p); continue; }
      if (x.quieto > 0.6) continue; const g = x.p.y > ESPACIO ? 0 : 9.8; x.v.y -= g * ha; x.p.addScaledVector(x.v, ha); const w = x.w.length(); if (w > 0.05) x.m.quaternion.premultiply(_q.setFromAxisAngle(_a.copy(x.w).divideScalar(w), w * ha)); let toca = false; const R = x.r * 0.75;
      if (x.p.y < R) { if (x.v.y < -2) { J.audio.efecto('plop', x.p, Math.min(1.3, -x.v.y * 0.2)); J.fx.mancha(V(x.p.x, 0, x.p.z), Y, 0.09); } x.p.y = R; x.v.y = x.v.y < -1 ? -x.v.y * 0.22 : 0; toca = true; }
      for (const k of J.cajas(L)) { if (k.agua || x.p.x < k.x0 - R || x.p.x > k.x1 + R || x.p.z < k.z0 - R || x.p.z > k.z1 + R || x.p.y > k.h + R || x.p.y < (k.y || 0) - R || J.ruinas?.pasa(k, x.p)) continue; const l = [k.h + R - x.p.y, x.p.x - k.x0 + R, k.x1 + R - x.p.x, x.p.z - k.z0 + R, k.z1 + R - x.p.z], i = l.indexOf(Math.min(...l)); if (!i) { x.p.y = k.h + R; if (x.v.y < 0) x.v.y *= -0.2; toca = true; } else if (i < 3) { x.p.x += (i === 1 ? -1 : 1) * l[i]; x.v.x *= -0.3; } else { x.p.z += (i === 3 ? -1 : 1) * l[i]; x.v.z *= -0.3; } }
      if (toca) { const f = Math.exp(-dt * 5); x.v.x *= f; x.v.z *= f; x.w.multiplyScalar(f); x.quieto = x.v.lengthSq() < 0.004 && !(x.vive > 0) ? x.quieto + dt : 0; } x.m.position.copy(x.p);
    }
    let n = 0; for (const c of this.cuerdas) {
      if (c.L !== L) continue; const fijo = []; for (const m of y.m) if (m.organo?.cuerda === c) fijo.push([m.organo.i, m.sosten.getWorldPosition(V())]); if (c.b) { if (!c.b.p?.grupo.parent || !c.b.abierto) c.b = null; else { const q = this.adentro(c.b, 0.14, 0.09); if (q.distanceTo(c.p[0]) > 0.02) c.quieto = 0; fijo.push([0, q]); for (const [i, v] of fijo) if (i && v.distanceTo(q) > i * PT * 1.7) { c.b = null; J.audio.efecto('viscera', v); J.fx.gotas(v, 14, 1); fijo.pop(); break; } } } if (fijo.some(([i]) => i)) c.quieto = 0;
      if (c.quieto < 1) { let mov = 0; const g = c.p[0].y > ESPACIO ? 0 : 9.8, pasos = Math.max(1, Math.min(2, Math.round(dt * 72))); for (let s = 0; s < pasos; s++) { for (let i = 0; i < NT; i++) { const p = c.p[i], a = c.a[i]; _a.subVectors(p, a).multiplyScalar(0.975).clampLength(0, 0.12); mov = Math.max(mov, _a.lengthSq()); a.copy(p); p.add(_a); p.y -= g * H * H; } for (let k = 0; k < 6; k++) { for (let i = 1; i < NT; i++) { const p = c.p[i - 1], q = c.p[i]; _a.subVectors(q, p); const l = _a.length() || 1e-5; _a.multiplyScalar((l - PT) / l * 0.5); p.add(_a); q.sub(_a); if (i > 2) { const o = c.p[i - 3]; _a.subVectors(q, o); const e = _a.length() || 1e-5; if (e < 0.075) { _a.multiplyScalar((e - 0.075) / e * 0.4); o.add(_a); q.sub(_a); } } } for (const [i, v] of fijo) c.p[i].copy(v); } for (let i = 0; i < NT; i++) { const p = c.p[i], a = c.a[i]; if (p.y < 0.017) { p.y = 0.017; a.x += (p.x - a.x) * 0.45; a.z += (p.z - a.z) * 0.45; } } } c.quieto = mov < 4e-6 ? c.quieto + dt : 0; }
      for (let i = 1; i < NT; i++) { const p = c.p[i - 1], q = c.p[i]; _a.subVectors(q, p); const l = _a.length() || 1e-5; const k = 1 + 0.16 * Math.sin(i * 1.7); this.tri.setMatrixAt(n++, _m.compose(_b.addVectors(p, q).multiplyScalar(0.5), _q.setFromUnitVectors(_s.set(0, 0, 1), _a.divideScalar(l)), _s.set(k, k, Math.max(0.5, l / PT)))); }
    } if (n || this.tri.count) { this.tri.count = n; this.tri.instanceMatrix.needsUpdate = true; }
    this.pulso(dt, t);
  }
  pulso(dt, t) {   // el monitor flota junto a quien esté herido, agarrado o apuntado
    const y = J.yo, o = y.cabeza(V()), d = V(0, 0, -1).applyQuaternion(J.cam.getWorldQuaternion(_q)); let q = null, M = 1.2; if (this.ver && !y.muerto && !J.menu.abierto) for (const b of J.bots.en(y.lugar)) { const tomado = y.m.some(m => m.bot === b || m.dentro?.b === b); if (!(b.vit || tomado || b.ame > 0 || J.poder.traje) || (b.caido && !(b.vit?.muerto < 6))) continue; const p = b.donde().sub(o), l = p.length(); if (l > (b.vit ? 6 : 2.6) && !tomado) continue; const a = tomado ? 0 : p.divideScalar(l || 1).angleTo(d) + l * 0.04; if (a < M) { M = a; q = b; } }
    const m = this.pul.malla; if (q !== this.quien) { this.quien = q; this.hist.fill(0); this.fase = 0; } m.visible = !!q; if (!q) return; const B = this.bpm(q), v = q.vit, s = v ? Math.max(0, v.s) : 100, a = this.fase; this.fase = (this.fase + dt * B / 60) % 1; const roto = v && s < 45 ? (45 - s) / 45 : 0, x = B ? ecg(this.fase) * (1 - roto * 0.35) + rnd(0.05 + roto * 0.5) * (Math.random() < 0.25 + roto * 0.5 ? 1 : 0.2) : rnd(0.02); this.cuadro = (this.cuadro || 0) + dt; while (this.cuadro > 1 / 60) { this.cuadro -= 1 / 60; this.hist[this.ih = (this.ih + 1) % 150] = x; } this.bp = B; this.sp = s;
    if (B && this.fase < a && q.donde().distanceTo(o) < 3.2) J.audio.efecto('pulso', q.donde(), B); if (v && !B && !v.plano) { v.plano = true; J.audio.efecto('plano', q.donde()); }
    const c = q.donde(), l = Math.max(0.5, c.distanceTo(o)), der = _a.set(1, 0, 0).applyQuaternion(_q); const k = Math.max(0.62, Math.min(2.6, l * 0.52)); m.position.copy(c).addScaledVector(der.setY(0).normalize(), 0.34 + k * 0.26); m.position.y = Math.max(0.5, c.y + (q.rag ? 0.25 : 0.42)); if (l < 0.9) m.position.addScaledVector(d, 0.5); m.scale.setScalar(k); m.lookAt(o); if ((this.tp = (this.tp || 0) - dt) < 0) { this.tp = y.vr ? 0.05 : 0.033; this.pul.sucio = true; this.pul.update(); }
  }
  pintaPulso(t) {
    const g = t.g, W = t.W, h = t.H, B = this.bp, s = this.sp, c = !B ? '#ff5a52' : s > 60 ? '#58e08a' : s > 30 ? '#ffc94a' : '#ff5a52'; g.fillStyle = 'rgba(8,14,14,.86)'; g.beginPath(); g.roundRect(3, 3, W - 6, h - 6, 24); g.fill(); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(120,200,170,.13)'; g.lineWidth = 1; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(16 + i * 28, 62); g.lineTo(16 + i * 28, h - 48); g.stroke(); }
    t.texto(this.quien?.nombre?.split(',')[0] || '', 20, 34, 25, { peso: 650, ancho: 300 }); g.strokeStyle = c; g.lineWidth = 4.5; g.lineJoin = 'round'; g.beginPath(); const y0 = h * 0.6, e = h * 0.3, N = 150; for (let i = 0; i < N; i++) { const v = this.hist[(this.ih + 1 + i) % N], x = 16 + i / (N - 1) * 336; i ? g.lineTo(x, y0 - v * e) : g.moveTo(x, y0 - v * e); } g.stroke();
    const p = B ? 1 + 0.2 * late(this.fase) : 1, X = W - 82, Y0 = 62; g.save(); g.translate(X, Y0); g.scale(p, p); g.fillStyle = B ? '#e5383f' : '#5b3336'; g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-44, -4, -26, -36, 0, -14); g.bezierCurveTo(26, -36, 44, -4, 0, 26); g.fill(); if (s < 55 || !B) { g.strokeStyle = 'rgba(8,14,14,.95)'; g.lineWidth = s < 25 ? 6 : 3.5; g.beginPath(); g.moveTo(3, -18); g.lineTo(-7, -5); g.lineTo(6, 4); g.lineTo(-2, 24); g.stroke(); } g.restore(); t.texto(B || '—', X, 132, 44, { alinear: 'center', peso: 750, color: c }); t.texto(B ? 'latidos' : 'sin pulso', X, 166, 19, { alinear: 'center', color: '#b9cfc6' });
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(18, h - 34, W - 36, 14, 7); g.fill(); g.fillStyle = c; if (s > 0) { g.beginPath(); g.roundRect(18, h - 34, Math.max(12, (W - 36) * s / 100), 14, 7); g.fill(); } void ORO;
  }
}
