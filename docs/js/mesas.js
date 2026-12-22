// Dibuja las mesas a partir de lo que manda el servidor: cartas, fichas, ruleta, dados y rodillos,
// y arma la consola de botones de tu lugar.
import * as THREE from 'three';
import { Obra, mate, lienzo, plano, mover, redondo } from './obra.js';
import { ACOSTADA, CARTA, colorFicha } from './instancias.js';
import { ORO, CREMA, TITULO } from './tablero.js';
import { RUEDA, APUESTAS, colorDe } from '../comun/ruleta.js';
import { RODILLO, TRES } from '../comun/tragamonedas.js';
import { J } from './j.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ALTO = 0.78, _v = V(), _q = new THREE.Quaternion();
export const LUGARES = {   // dónde está cada mesa del salón
  bj1: [-9.6, 3.2], bj2: [-9.6, -1], bj3: [-9.6, -5.2], ru1: [-3.9, 3.3], ru2: [-3.9, -4.6], cr1: [3, 2.4], po1: [2.7, -4.3], po2: [8.2, -2.2],
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['tr' + (i + 1), [13.15, -9.6 + i * 1.02]])),
};
const PALOS = '♠♥♦♣', cartaT = c => c < 0 ? '?' : 'A,2,3,4,5,6,7,8,9,10,J,Q,K'.split(',')[c % 13] + PALOS[Math.floor(c / 13)];
export const dinero = n => Math.round(n).toLocaleString('es-MX');

export class MesaVista {
  constructor(id, tipo) { this.id = id; this.tipo = tipo; this.x = LUGARES[id][0]; this.z = LUGARES[id][1]; this.e = null; this.monto = 0; }
  w(x, y, z) { return V(this.x + x, y, this.z + z); }
  get yo() { return J.sitio?.mesa === this.id ? J.sitio.i : -1; }
  resta() { return this.e?.resta ? Math.max(0, Math.ceil((this.e.resta - (performance.now() - this.llego)) / 1000)) : 0; }
  poner(e) { const a = this.e; this.e = e; this.llego = performance.now(); this.cambio(e, a); }
  cambio() { } update() { } pagar() { }
  jugar(a, o = {}) { J.red.enviar({ t: 'mesa', a, ...o }); }
  apostar(clave, monto) { this.jugar('apostar', { clave, monto }); this.ultima = null; }
  bases() { return { min: this.e?.min || 5, max: this.e?.max || 500 }; }
  denominaciones() { const m = this.bases().min; return m >= 100 ? [100, 500, 1000, 5000] : m >= 25 ? [25, 100, 500, 1000] : [5, 25, 100, 500].map(x => m === 10 && x === 5 ? 10 : x); }
  sonido(n, k) { J.audio.efecto(n, this.w(0, 0.9, 0), k); }
  resultado(gano) { if (gano > 0) { J.audio.efecto('gana'); J.decir?.(`+${dinero(gano)} fichas`, 'premio'); } }
}
const barra = (t, texto, sub, color) => { t.texto(texto, 24, 30, 27, { peso: 700, color: color || CREMA, ancho: t.W - 300 }); if (sub) t.texto(sub, 24, 62, 21, { color: '#cdbfa4', ancho: t.W - 200 }); t.texto(`${dinero(J.perfil?.fichas || 0)} fichas`, t.W - 24, 30, 25, { alinear: 'right', color: ORO, peso: 700 }); };
const fila = (t, bs, y = 88, h = 92) => { bs = bs.filter(Boolean); const g = 12, w = (t.W - 40 - g * (bs.length - 1)) / bs.length; bs.forEach(([tx, f, o], i) => t.boton(tx, 20 + i * (w + g), y, w, h, f, { tam: 27, ...o })); };

// ---------- blackjack ----------
export class VistaBlackjack extends MesaVista {
  static asiento(i) { const a = (i - 2) * -0.54; return { x: Math.sin(a) * 1.5, z: -0.35 + Math.cos(a) * 1.42, a }; }
  asiento(i) { return VistaBlackjack.asiento(i); }
  zona(x, z) { const i = this.yo; if (i < 0) return null; const p = this.sitioApuesta(i); return Math.hypot(x - p.x, z - p.z) < 0.16 ? { clave: 'mano', ...p } : null; }
  sitioApuesta(i, m = 0) { const a = (i - 2) * -0.54 + m * 0.13; return { x: Math.sin(a) * 0.63, z: -0.42 + Math.cos(a) * 0.68 }; }
  cambio(e, ant) {
    const vivas = new Set(), zap = this.w(0.72, 0.9, -0.35), pre = this.id + ':'; let n = 0; if (ant && ant.ronda !== e.ronda) J.cartas.quitar(pre);
    const carta = (k, c, x, z, i, giro, arriba = true) => { const cl = pre + k; vivas.add(cl); const nueva = !J.cartas.items.has(cl); J.cartas.poner(cl, c, this.w(x, ALTO + 0.004 + i * 0.0013, z), ACOSTADA(giro, arriba), { desde: zap, espera: nueva ? n++ * 0.22 : 0 }); };
    e.asientos.forEach((s, i) => s?.manos.forEach((h, m) => { const a = (i - 2) * -0.54, k = s.manos.length > 1 ? (m - (s.manos.length - 1) / 2) * 0.17 : 0, ax = a + k / 0.5; h.cartas.forEach((c, j) => { const bx = Math.sin(ax) * 0.42 + Math.cos(a) * (j * 0.027 - 0.012), bz = -0.42 + Math.cos(ax) * 0.45 - Math.sin(a) * (j * 0.027 - 0.012) - j * 0.012; carta(`${i}.${m}.${j}`, c, bx, bz, j, a + (h.fin && j === 2 && h.cartas.length === 3 && h.apuesta > s.apuesta ? 1.57 : 0)); }); }));
    e.casa.forEach((c, j) => carta('casa' + j, c, -0.045 + j * 0.085 - Math.max(0, e.casa.length - 2) * 0.03, -0.3, j, 0, c >= 0)); J.cartas.limpiar(pre, vivas);
    const f = []; e.asientos.forEach((s, i) => { if (!s) return; const ms = s.manos.length ? s.manos : s.apuesta ? [{ apuesta: s.apuesta }] : []; ms.forEach((h, m) => { const p = this.sitioApuesta(i, m - (ms.length - 1) / 2); f.push({ x: this.x + p.x, y: ALTO, z: this.z + p.z, monto: h.apuesta }); if (h.res && e.fase === 'fin' && ['gana', 'blackjack'].includes(h.res)) f.push({ x: this.x + p.x + 0.045, y: ALTO, z: this.z + p.z, monto: h.res === 'gana' ? h.apuesta : Math.floor(h.apuesta * 1.5) }); }); if (s.seguro) f.push({ x: this.x + Math.sin((i - 2) * -0.54) * 0.3, y: ALTO, z: this.z - 0.36 + Math.cos((i - 2) * -0.54) * 0.3, monto: s.seguro }); });
    if (J.fichas.poner(this.id, f) && f.length) this.sonido('ficha'); if (e.fase === 'fin' && ant?.fase !== 'fin') { const s = e.asientos[this.yo]; if (s?.gano != null) this.resultado(s.gano); this.croupier?.gesto?.(e.totalCasa > 21 ? 'triste' : 'feliz'); }
  }
  consola(t) {
    const e = this.e, s = e?.asientos[this.yo]; if (!s) return; const r = this.resta();
    if (e.fase === 'apuestas') { barra(t, s.apuesta ? `Apostaste ${dinero(s.apuesta)}` : 'Pon tus fichas en tu círculo', `De ${e.min} a ${dinero(e.max)}${r ? ` · reparte en ${r}` : ''}`); fila(t, [[`Poner ${dinero(this.monto)}`, () => this.apostar('mano', this.monto)], ['Quitar', () => this.jugar('quitar'), { apagado: !s.apuesta }], ['Repartir', () => this.jugar('listo'), { activo: true, apagado: !s.apuesta || s.listo }]]); }
    else if (e.fase === 'seguro') { barra(t, 'La casa muestra un as', `¿Quieres seguro por ${dinero(Math.floor(s.apuesta / 2))}? · ${r}`); fila(t, [['Seguro', () => this.jugar('seguro'), { apagado: s.decidio || !s.apuesta }], ['No, gracias', () => this.jugar('no'), { apagado: s.decidio || !s.apuesta }]]); }
    else if (e.opciones) { const h = s.manos[s.activa]; barra(t, `Tienes ${h.total}${s.manos.length > 1 ? ` (mano ${s.activa + 1} de ${s.manos.length})` : ''} · la casa ${e.totalCasa}`, `Tu turno · ${r}`, ORO); fila(t, [['Pedir', () => this.jugar('pedir'), { activo: true }], ['Plantarse', () => this.jugar('plantarse')], ['Doblar', () => this.jugar('doblar'), { apagado: !e.opciones.doblar }], ['Dividir', () => this.jugar('dividir'), { apagado: !e.opciones.dividir }]]); }
    else if (e.fase === 'fin') { const N = { gana: 'Ganaste', blackjack: '¡Blackjack!', empate: 'Empate', pierde: 'Gana la casa', pasado: 'Te pasaste' }; barra(t, s.manos.map(h => N[h.res]).join(' · ') || 'Fin de la ronda', `La casa tiene ${e.totalCasa}`, s.gano > 0 ? '#8fe08f' : CREMA); if (s.gano != null) t.texto(`${s.gano >= 0 ? '+' : ''}${dinero(s.gano)}`, t.W / 2, 135, 56, { alinear: 'center', color: s.gano > 0 ? '#8fe08f' : s.gano < 0 ? '#ff9d8a' : CREMA, peso: 800 }); }
    else { barra(t, s.manos.length ? `Tienes ${s.manos.map(h => h.total).join(' y ')}` : 'Espera la siguiente ronda', e.fase === 'casa' ? 'Juega la casa' : `Juega ${e.asientos[e.turno]?.nombre || ''}`); if (e.casa.length) t.texto(`Casa: ${e.casa.map(cartaT).join('  ')}`, t.W / 2, 135, 34, { alinear: 'center' }); }
  }
}

// ---------- ruleta ----------
export const RP = { x0: -0.3, z0: -0.27, cw: 0.112, ch: 0.105 };   // paño: número 3 arriba (lejos), 1 abajo (cerca)
const centro = n => n === 0 ? [RP.x0 - RP.cw / 2, RP.z0 + RP.ch * 1.5] : [RP.x0 + (Math.floor((n - 1) / 3) + 0.5) * RP.cw, RP.z0 + (2.5 - (n - 1) % 3) * RP.ch], SIMP = ['falta', 'par', 'rojo', 'negro', 'non', 'pasa'];
export function lugarApuesta(c) {
  const { x0, z0, cw, ch } = RP, abajo = z0 + ch * 3; if (c.startsWith('docena')) return [x0 + cw * (4 * +c[6] - 2), abajo + ch * 0.5]; if (c.startsWith('columna')) return [x0 + cw * 12.5, z0 + (3.5 - +c[7]) * ch]; const s = SIMP.indexOf(c); if (s >= 0) return [x0 + cw * (2 * s + 1), abajo + ch * 1.5];
  const ns = c.slice(2).split('-').map(Number), p = ns.map(centro); let x = p.reduce((a, q) => a + q[0], 0) / p.length, z = p.reduce((a, q) => a + q[1], 0) / p.length; if (ns[0] === 0 && ns.length > 1) { x = x0; if (ns.length === 4) z = abajo; else { const o = ns.slice(1).map(centro); z = o.reduce((a, q) => a + q[1], 0) / o.length; } } else if ((ns.length === 3) || ns.length === 6) z = abajo; return [x, z];
}
export function apuestaEn(x, z) {
  const { x0, z0, cw, ch } = RP, u = (x - x0) / cw, v = (z - z0) / ch; if (v >= 3.2 && v < 4 && u >= 0 && u < 12) return 'docena' + (Math.floor(u / 4) + 1); if (v >= 4 && v < 5 && u >= 0 && u < 12) return SIMP[Math.floor(u / 2)]; if (u >= 12.2 && u < 13 && v >= 0 && v < 3) return 'columna' + (3 - Math.floor(v)); if (u >= -1 && u < -0.2 && v >= 0 && v < 3) return 'n-0'; if (u < -0.2 || u > 12.2 || v < 0 || v >= 3.2) return null;
  const cu = Math.min(11, Math.max(0, Math.floor(u))), cv = Math.min(2, Math.floor(v)), fu = u - cu, fv = v - cv, E = 0.23, n = cu * 3 + 3 - cv, ns = [n]; let izq = fu < E, der = fu > 1 - E && cu < 11, arr = fv < E && cv > 0, aba = fv > 1 - E; if (cv === 2 && aba) { const b = [n, n + 1, n + 2]; if (izq && cu === 0) return 'n-0-1-2-3'; const k = izq ? b.map(q => q - 3).concat(b) : der ? b.concat(b.map(q => q + 3)) : b; return 'n-' + k.join('-'); }
  if (izq && cu === 0) { if (arr || aba) { const m = arr ? n + 1 : n - 1; return 'n-' + [0, Math.min(n, m), Math.max(n, m)].join('-'); } return 'n-0-' + n; } if (izq) ns.push(n - 3); if (der) ns.push(n + 3); if (arr) ns.push(...ns.map(q => q + 1)); else if (aba) ns.push(...ns.map(q => q - 1)); const c = 'n-' + ns.sort((a, b) => a - b).join('-'); return APUESTAS.has(c) ? c : 'n-' + n;
}
const NOMAP = { rojo: 'Rojo', negro: 'Negro', par: 'Par', non: 'Non', falta: '1 a 18', pasa: '19 a 36' };
export const nombreApuesta = c => NOMAP[c] || (c.startsWith('docena') ? `Docena ${c[6]}` : c.startsWith('columna') ? `Columna ${c[7]}` : c.slice(2).split('-').join(' · '));
export const texRuleta = () => lienzo(1568, 560, (g, W, H) => {
  const k = W / (RP.cw * 14), x = u => (u + 1) * RP.cw * k, y = v => v * RP.ch * k; g.fillStyle = '#0f4a30'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f0dfb0'; g.lineWidth = 4; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 46px Georgia';
  const c = (u, v, w, h, t, col, rot) => { if (col) { g.fillStyle = col; g.fillRect(x(u), y(v), x(u + w) - x(u), y(h)); } g.strokeRect(x(u), y(v), x(u + w) - x(u), y(h)); g.fillStyle = '#fff'; g.save(); g.translate(x(u + w / 2), y(v + h / 2)); if (rot) g.rotate(-Math.PI / 2); g.fillText(t, 0, 3); g.restore(); };
  c(-1, 0, 1, 3, '0', '#137a45'); for (let n = 1; n <= 36; n++) c(Math.floor((n - 1) / 3), 2 - (n - 1) % 3, 1, 1, n, colorDe(n) === 'rojo' ? '#b3161f' : '#15161a', false); g.font = '700 38px Georgia'; for (const i of [0, 1, 2]) { c(i * 4, 3, 4, 1, ['1ª docena', '2ª docena', '3ª docena'][i]); c(12, i, 1, 1, '2 a 1', null, true); } ['1-18', 'PAR', '', '', 'NON', '19-36'].forEach((t, i) => c(i * 2, 4, 2, 1, t, i === 2 ? '#b3161f' : i === 3 ? '#15161a' : null));
});
export class VistaRuleta extends MesaVista {
  static asiento(i) { return i === 5 ? { x: 1.78, z: -0.1, a: Math.PI / 2 } : { x: -0.75 + i * 0.55, z: 0.95, a: 0 }; }
  asiento(i) { return VistaRuleta.asiento(i); }
  zona(x, z) { if (this.yo < 0) return null; const c = apuestaEn(x, z); if (!c) return null; const [a, b] = lugarApuesta(c); return { clave: c, x: a, z: b, texto: `${nombreApuesta(c)} · paga ${APUESTAS.get(c).paga} a 1` }; }
  crear(grupo) {   // rueda con números y bola
    const R = 0.36, n = 37, tex = lienzo(1024, 1024, g => { g.translate(512, 512); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = Math.PI / n; g.fillStyle = { verde: '#137a45', rojo: '#b3161f', negro: '#121317' }[colorDe(RUEDA[i])]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 505, a - b - Math.PI / 2, a + b - Math.PI / 2); g.fill(); g.save(); g.rotate(a); g.fillStyle = '#fff'; g.font = '800 44px Georgia'; g.textAlign = 'center'; g.fillText(RUEDA[i], 0, -446); g.restore(); } g.strokeStyle = '#d9b463'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 410, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 500, 0, 7); g.stroke(); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(Math.cos(a) * 290, Math.sin(a) * 290); g.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); g.lineWidth = 3; g.stroke(); } g.fillStyle = '#5c2c14'; g.beginPath(); g.arc(0, 0, 290, 0, 7); g.fill(); g.lineWidth = 8; g.stroke(); });
    this.rueda = new THREE.Group(); this.rueda.position.set(this.x - 1.02, ALTO + 0.045, this.z - 0.02); const d = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })); this.rueda.add(d); const o = new Obra(); o.cil(0.02, 0.07, 0.05, 0xd9b463, 0, 0.02, 0, 0, 0, 0, 24); o.bola(0.024, 0xf2cf7a, 0, 0.065, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; o.cil(0.007, 0.007, 0.13, 0xd9b463, Math.cos(a) * 0.065, 0.045, Math.sin(a) * 0.065, 0, -a, Math.PI / 2, 10); o.bola(0.014, 0xf2cf7a, Math.cos(a) * 0.13, 0.045, Math.sin(a) * 0.13); } this.rueda.add(o.malla(J.matOro)); this.bola = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })); this.bola.visible = false; grupo.add(this.rueda, this.bola); this.giro = 0;
  }
  cambio(e, ant) {
    const f = []; e.asientos.forEach((s, i) => s && Object.entries(s.apuestas).forEach(([c, m]) => { const [x, z] = lugarApuesta(c); f.push({ x: this.x + x + (i % 3 - 1) * 0.012, y: ALTO, z: this.z + z + (Math.floor(i / 3) - 0.5) * 0.014, monto: m }); })); if (J.fichas.poner(this.id, f) && f.length) this.sonido('ficha');
    if (e.fase === 'girando' && ant?.fase !== 'girando') { this.t0 = 0; this.dur = 7.4; this.ini = this.giro; J.audio.ruletaGira(this.w(-1, 0.85, 0), 6.5); } if (e.fase === 'girando' && !ant) this.t0 = 9 - e.resta / 1000;
    if (e.fase === 'fin' && ant?.fase !== 'fin') { const s = e.asientos[this.yo]; if (s?.gano != null) this.resultado(s.gano); this.croupier?.di?.(`${e.numero} ${colorDe(e.numero)}`); } if (e.fase === 'apuestas') this.t0 = null;
  }
  update(dt) {
    if (!this.rueda) return; this.giro -= dt * (this.t0 != null && this.t0 < this.dur ? 1.5 : 0.35); this.rueda.rotation.y = this.giro; this.bola.visible = this.t0 != null; if (this.t0 == null) return; this.t0 += dt; const k = Math.min(1, this.t0 / this.dur), idx = RUEDA.indexOf(this.e.numero), meta = -idx / 37 * Math.PI * 2 + Math.PI / 2;   // ángulo del casillero dentro de la rueda
    const s = 1 - k, extra = s * s * 34, cae = THREE.MathUtils.smoothstep(k, 0.62, 0.92), r = 0.43 - cae * 0.145, a = this.giro + meta + extra * (1 - 0), rebote = k > 0.66 && k < 0.95 ? Math.abs(Math.sin((k - 0.66) * 60)) * 0.028 * (0.95 - k) * 3.4 : 0; this.bola.position.set(this.rueda.position.x + Math.cos(a) * r, this.rueda.position.y + 0.012 + (1 - cae) * 0.035 + rebote, this.rueda.position.z - Math.sin(a) * r); if (rebote > 0.012 && Math.random() < dt * 14) this.sonido('bola');
  }
  consola(t) {
    const e = this.e, s = e?.asientos[this.yo]; if (!s) return; const r = this.resta();
    if (e.fase === 'apuestas') { barra(t, s.puesto ? `Apostaste ${dinero(s.puesto)}` : 'Pon fichas en el paño', `Ficha de ${dinero(this.monto)}${r ? ` · gira en ${r}` : ''}`); fila(t, [['Rojo', () => this.apostar('rojo', this.monto), { color: '#8d1620' }], ['Negro', () => this.apostar('negro', this.monto), { color: '#15161a' }], ['Quitar', () => this.jugar('quitar'), { apagado: !s.puesto }], ['Girar', () => this.jugar('listo'), { activo: true, apagado: !s.puesto || s.listo }]]); }
    else { barra(t, e.fase === 'girando' ? 'No va más…' : `Salió ${e.numero} ${colorDe(e.numero)}`, e.historial.length ? 'Últimos: ' + e.historial.slice(0, 8).join('  ') : ''); if (e.fase === 'fin' && s.gano != null) t.texto(`${s.gano >= 0 ? '+' : ''}${dinero(s.gano)}`, t.W / 2, 135, 56, { alinear: 'center', color: s.gano > 0 ? '#8fe08f' : s.gano < 0 ? '#ff9d8a' : CREMA, peso: 800 }); }
  }
}

// ---------- craps ----------
export const CP = (() => {   // zonas del paño: [clave, x, z, ancho, alto, texto, sub]
  const z = [], p = (...a) => z.push(a), X = -1.12; [4, 5, 6, 8, 9, 10].forEach((n, i) => p('num' + n, X + 0.3 + i * 0.205, -0.42, 0.2, 0.2, { 6: 'SEIS', 9: 'NUEVE' }[n] || String(n)));
  p('noven', X, -0.42, 0.29, 0.2, 'NO VEN', '12 empata'); p('ven', X, -0.21, 1.525, 0.17, 'VEN'); p('campo', X, -0.03, 1.525, 0.15, 'CAMPO', '2 · 3 · 4 · 9 · 10 · 11 · 12'); p('nopase', X, 0.13, 0.76, 0.12, 'NO PASE', '12 empata'); p('noodds', X + 0.77, 0.13, 0.37, 0.12, 'Respaldo', 'no pase'); p('odds', X + 1.15, 0.13, 0.375, 0.12, 'Respaldo', 'pase'); p('pase', X, 0.26, 1.525, 0.16, 'LÍNEA DE PASE');
  const Y = 0.46; p('siete', Y, -0.42, 0.66, 0.13, 'SIETE', '4 a 1'); [['dura4', '2-2', '7 a 1'], ['dura10', '5-5', '7 a 1'], ['dura6', '3-3', '9 a 1'], ['dura8', '4-4', '9 a 1']].forEach(([c, t, s], i) => p(c, Y + (i % 2) * 0.333, -0.28 + Math.floor(i / 2) * 0.17, 0.327, 0.165, t, s)); p('dos', Y, 0.065, 0.327, 0.12, '1-1', '30 a 1'); p('doce', Y + 0.333, 0.065, 0.327, 0.12, '6-6', '30 a 1'); p('once', Y, 0.19, 0.327, 0.11, 'ONCE', '15 a 1'); p('craps', Y + 0.333, 0.19, 0.327, 0.11, 'CRAPS', '7 a 1'); return z;
})();
const NC = { pase: 'Línea de pase', nopase: 'No pase', ven: 'Ven', noven: 'No ven', odds: 'Respaldo del pase', noodds: 'Respaldo del no pase', campo: 'Campo', siete: 'Cualquier siete', craps: 'Cualquier craps', once: 'Once', dos: 'Doble uno', doce: 'Doble seis' }, nombreC = c => NC[c] || (c.startsWith('num') ? `Número ${c.slice(3)}` : c.startsWith('dura') ? `${c.slice(4)} duro` : c.startsWith('noven') ? `No ven ${c.slice(5)}` : `Ven ${c.slice(3)}`);
export const texCraps = () => lienzo(1800, 840, (g, W, H) => { g.fillStyle = '#0d4530'; g.fillRect(0, 0, W, H); const k = W / 2.4, X = x => (x + 1.2) * k, Z = z => (z + 0.5) * k; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [c, x, z, w, h, t, s] of CP) { g.fillStyle = { ven: 'rgba(179,22,31,0.35)', pase: 'rgba(255,240,200,0.08)', siete: 'rgba(179,22,31,0.5)' }[c] || 'rgba(0,0,0,0.14)'; redondo(g, X(x), Z(z), w * k, h * k, 10); g.fill(); g.strokeStyle = '#f0dfb0'; g.lineWidth = 3; g.stroke(); g.fillStyle = c.startsWith('num') ? '#ffd45e' : c === 'ven' ? '#ff8d7a' : '#fff'; const T = c === 'pase' || c === 'ven' ? 62 : c.startsWith('num') ? 44 : 34; g.font = `700 ${T}px Georgia`; g.fillText(t, X(x + w / 2), Z(z + h / 2) - (s ? 14 : 0)); if (s) { g.font = '600 24px Georgia'; g.fillStyle = '#e9d9a8'; g.fillText(s, X(x + w / 2), Z(z + h / 2) + 22); } } });
const CARAS = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] };   // gira esa cara hacia arriba
function geoDado() { const o = new Obra(), L = 0.026; o.suave(L, L, L, 0.004, 0xb3161f, 0, 0, 0); const pts = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }; for (const n in CARAS) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...CARAS[n])).invert(); for (const [a, b] of pts[n]) { const p = V(a * 0.0068, L / 2 + 0.0001, b * 0.0068).applyQuaternion(q), g = new THREE.CylinderGeometry(0.0027, 0.0027, 0.0006, 10); g.applyQuaternion(q); o.pon(g, 0xffffff, p.x, p.y, p.z); } } return o.geo(); }
export class VistaCraps extends MesaVista {
  static asiento(i) { return i < 5 ? { x: -1.1 + i * 0.55, z: 0.98, a: 0, pie: true } : i === 5 ? { x: 1.68, z: 0.15, a: Math.PI / 2, pie: true } : i === 6 ? { x: -1.68, z: 0.15, a: -Math.PI / 2, pie: true } : { x: -1.05, z: -1.0, a: Math.PI, pie: true }; }
  asiento(i) { return VistaCraps.asiento(i); }
  denominaciones() { return [5, 25, 100, 500]; }
  crear(grupo) { const g = geoDado(), m = mate({ roughness: 0.25 }); this.dados = [0, 1].map(i => { const d = new THREE.Mesh(g, m); d.position.copy(this.w(-0.03 + i * 0.05, ALTO + 0.013, 0.02)); grupo.add(d); d.userData.dado = this; return d; }); this.disco = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 28), [new THREE.MeshStandardMaterial({ color: 0x111111 }), new THREE.MeshStandardMaterial({ map: lienzo(128, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#111'; g.font = '900 50px Georgia'; g.textAlign = 'center'; g.fillText('ON', 64, 80); }) }), new THREE.MeshStandardMaterial({ color: 0x111111 })]); this.disco.rotation.y = Math.PI / 2; grupo.add(this.disco); this.disco.visible = false; }
  zona(x, z) { if (this.yo < 0) return null; const r = CP.find(([, a, b, w, h]) => x >= a && x <= a + w && z >= b && z <= b + h); return r ? { clave: r[0], x: r[1] + r[3] / 2, z: r[2] + r[4] / 2, texto: nombreC(r[0]) } : null; }
  lugar(c) { const n = c.match(/^(no)?ven(\d+)$/); const r = CP.find(z => z[0] === (n ? 'num' + n[2] : c)); return [r[1] + r[3] / 2 + (n ? (n[1] ? 0.06 : -0.06) : 0), r[2] + r[4] / 2 + (n ? 0.06 : c.startsWith('num') ? -0.05 : 0)]; }
  final(i, n) { return new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (this.e.ronda * 1.7 + i * 2.3) % 6.28).multiply(_q.setFromEuler(new THREE.Euler(...CARAS[n]))); }
  cambio(e, ant) {
    const f = []; e.asientos.forEach((s, i) => s && Object.entries(s.apuestas).forEach(([c, m]) => { const [x, z] = this.lugar(c); f.push({ x: this.x + x + (i % 4 - 1.5) * 0.042, y: ALTO, z: this.z + z + (Math.floor(i / 4) - 0.5) * 0.045, monto: m }); })); if (J.fichas.poner(this.id, f) && f.length) this.sonido('ficha'); if (this.disco) { this.disco.visible = e.punto > 0; if (e.punto) { const r = CP.find(z => z[0] === 'num' + e.punto); this.disco.position.copy(this.w(r[1] + 0.05, ALTO + 0.008, r[2] + 0.045)); } }
    if (e.fase === 'rodando' && ant?.fase !== 'rodando') { this.t0 = 0; this.toques = 0; const v = e.lanzamiento, t = this.asiento(Math.max(0, e.tirador)); this.sale = v ? V(v[0], v[1], v[2]).sub(V(J.off?.casino || 0)) : this.w(t.x * 0.7, 1.05, t.z * 0.7); if (this.sale.distanceTo(this.w(0, 1, 0)) > 3) this.sale = this.w(t.x * 0.7, 1.05, t.z * 0.7); this.giros = [0, 1].map(() => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()); }
    if (e.fase === 'apuestas' && ant?.fase === 'rodando') { const s = e.asientos[this.yo]; if (s?.gano != null) this.resultado(s.gano); this.croupier?.di?.(e.texto); }
  }
  update(dt) {
    if (this.t0 == null || !this.dados) return; this.t0 += dt; const k = Math.min(1, this.t0 / 2.3); this.dados.forEach((d, i) => {
      const muro = this.w(1.12, 0, -0.2 + i * 0.12), fin = this.w(0.55 - (this.e.ronda * 0.37 % 0.8) + i * 0.07, 0, -0.1 + (this.e.ronda * 0.23 % 0.35) - i * 0.05), a = Math.min(1, k / 0.42), b = THREE.MathUtils.clamp((k - 0.42) / 0.5, 0, 1); if (a < 1) d.position.lerpVectors(this.sale, muro, a); else d.position.lerpVectors(muro, fin, 1 - (1 - b) ** 2);
      const y0 = this.sale.y - ALTO; const y = a < 0.55 ? y0 * (1 - (a / 0.55) ** 2) + 0.1 * Math.sin(a / 0.55 * Math.PI) : a < 1 ? 0.12 * Math.sin((a - 0.55) / 0.45 * Math.PI * 0.8) : Math.abs(Math.sin(b * 9 + 0.6)) * 0.07 * (1 - b) ** 2; d.position.y = ALTO + 0.013 + Math.max(0, y); const F = this.final(i, this.e.dados[i]), s = (1 - Math.min(1, k / 0.92)) ** 1.4; d.quaternion.copy(_q.setFromAxisAngle(this.giros[i], s * 38)).multiply(F); });
    const tq = k > 0.9 ? 5 : k > 0.75 ? 4 : k > 0.6 ? 3 : k > 0.42 ? 2 : k > 0.23 ? 1 : 0; if (tq > this.toques) { this.toques = tq; J.audio.efecto('dado', this.dados[0].position, 1 - tq * 0.13); } if (k >= 1) this.t0 = null;
  }
  consola(t) {
    const e = this.e, s = e?.asientos[this.yo]; if (!s) return; const r = this.resta(), p = Object.values(s.apuestas).reduce((a, b) => a + b, 0), mio = e.tirador === this.yo; barra(t, e.texto, `${e.punto ? 'Punto ' + e.punto : 'Tirada de salida'} · en juego ${dinero(p)} · ${mio ? 'Tú tienes los dados' : 'Tira ' + (e.asientos[e.tirador]?.nombre || 'nadie')}${r ? ' · ' + r : ''}`, s.gano > 0 ? '#8fe08f' : ORO);
    if (e.fase === 'rodando') { t.texto('Rodando…', t.W / 2, 135, 44, { alinear: 'center' }); return; }
    fila(t, [e.punto ? ['Ven', () => this.apostar('ven', this.monto)] : ['Pase', () => this.apostar('pase', this.monto)], e.punto ? ['Respaldo', () => this.apostar('odds', this.monto), { apagado: !s.apuestas.pase }] : ['No pase', () => this.apostar('nopase', this.monto)], ['Campo', () => this.apostar('campo', this.monto)], ['Quitar', () => this.jugar('quitar'), { apagado: !p }], ['Lanzar', () => this.jugar('lanzar'), { activo: true, apagado: !mio || !p }]]);
  }
}

// ---------- texas ----------
export class VistaPoker extends MesaVista {
  static asiento(i) { const a = [-1.95, -1.15, -0.4, 0.4, 1.15, 1.95][i], x = Math.sin(a) * 1.72, z = Math.cos(a) * 1.22 + 0.08; return { x, z, a: Math.atan2(x, z * 1.5) }; }
  asiento(i) { return VistaPoker.asiento(i); }
  zona(x, z) { return this.yo >= 0 && Math.hypot(x / 1.3, z / 0.75) < 0.75 && this.e.opciones ? { clave: 'subir', x: 0, z: 0.2, texto: 'Subir' } : null; }
  denominaciones() { const c = this.e?.ciega || 5; return c >= 50 ? [100, 500, 1000, 5000] : [10, 50, 100, 500]; }
  apostar(c, m) { const o = this.e.opciones; if (!o) return; const s = this.e.asientos[this.yo]; this.jugar('subir', { hasta: Math.min(o.max, Math.max(o.min, this.e.apuesta + m)) }); }
  cambio(e, ant) {
    const pre = this.id + ':', vivas = new Set(), zap = this.w(0, 0.86, -0.5); if (ant && ant.ronda !== e.ronda) J.cartas.quitar(pre); let n = 0;
    const carta = (k, c, p, q, esp) => { const cl = pre + k; vivas.add(cl); const nueva = !J.cartas.items.has(cl); J.cartas.poner(cl, c, p, q, { desde: zap, espera: nueva ? esp ?? n++ * 0.16 : 0 }); };
    e.asientos.forEach((s, i) => { if (!s || !s.enMano || (s.retirado && i !== this.yo)) return; const a = this.asiento(i), g = a.a, rx = Math.cos(g), rz = -Math.sin(g), mia = i === this.yo; s.cartas.forEach((c, j) => { const d = mia ? 0.52 : 0.6, off = (j - 0.5) * (mia ? 0.078 : 0.05), p = this.w(a.x * d + rx * off, ALTO + 0.004 + j * 0.001, a.z * d + rz * off); let q = ACOSTADA(g, c >= 0); if (mia) { p.y += 0.032; q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), g).multiply(_q.setFromAxisAngle(V(1, 0, 0), -0.95)); } carta(`${i}.${j}`, c, p, q); }); });
    e.comunes.forEach((c, j) => carta('c' + j, c, this.w((j - 2) * 0.092, ALTO + 0.004, -0.1), ACOSTADA(0), (j < 3 ? j : 0) * 0.25)); J.cartas.limpiar(pre, vivas);
    const f = []; let bote = e.bote; e.asientos.forEach((s, i) => { if (!s) return; const a = this.asiento(i), g = a.a, lx = Math.cos(g) * 0.17, lz = -Math.sin(g) * 0.17; if (s.pila) f.push(...repartir(s.pila, 3).map((m, k) => ({ x: this.x + a.x * 0.66 + lx * (1 + k * 0.26), y: ALTO, z: this.z + a.z * 0.66 + lz * (1 + k * 0.26), monto: m }))); if (s.ronda) { bote -= s.ronda; f.push({ x: this.x + a.x * 0.44, y: ALTO, z: this.z + a.z * 0.42 + 0.02, monto: s.ronda }); } }); if (bote > 0) f.push(...repartir(bote, 3).map((m, k) => ({ x: this.x + (k - 1) * 0.05, y: ALTO, z: this.z + 0.1, monto: m }))); if (J.fichas.poner(this.id, f) && f.length) this.sonido('ficha');
    if (this.botonD) { this.botonD.visible = e.boton >= 0 && !!e.asientos[e.boton]; if (this.botonD.visible) { const a = this.asiento(e.boton); this.botonD.position.copy(this.w(a.x * 0.52 - Math.cos(a.a) * 0.14, ALTO + 0.006, a.z * 0.52 + Math.sin(a.a) * 0.14)); } }
    if (e.opciones && !ant?.opciones) { this.sube = e.opciones.min; J.audio.efecto('clic'); } if (e.fase === 'fin' && ant?.fase !== 'fin') { const g = e.resultado?.ganan || [], s = g.find(x => x.i === this.yo); if (s) this.resultado(s.monto); if (g[0]) this.croupier?.di?.(`Gana ${g.map(x => x.nombre).join(' y ')}${g[0].mano ? ': ' + g[0].mano.toLowerCase() : ''}`); }
    for (const [i, b] of this.bots || []) b.visible = !!e.asientos[i]?.bot; this.alBots?.(e);
  }
  crear(grupo) { this.botonD = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 24), [new THREE.MeshStandardMaterial({ color: 0xffffff }), new THREE.MeshStandardMaterial({ map: lienzo(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#111'; g.font = '900 40px Georgia'; g.textAlign = 'center'; g.fillText('D', 32, 46); }) }), new THREE.MeshStandardMaterial({ color: 0xffffff })]); this.botonD.visible = false; grupo.add(this.botonD); }
  consola(t) {
    const e = this.e, s = e?.asientos[this.yo]; if (!s) return; const r = this.resta(), o = e.opciones;
    if (o) { this.sube = Math.min(o.max, Math.max(o.min, this.sube || o.min)); const mas = d => { const u = e.ciega * 2; this.sube = Math.min(o.max, Math.max(o.min, this.sube + d * u)); }; barra(t, `Tu turno · bote ${dinero(e.bote)}${e.miMano ? ' · ' + e.miMano : ''}`, `Te quedan ${dinero(s.pila)} en la mesa · ${r}`, ORO); fila(t, [['Retirarse', () => this.jugar('retirarse'), { tam: 23 }], o.debe ? [`Igualar`, () => this.jugar('igualar'), { activo: true, sub: dinero(o.debe) }] : ['Pasar', () => this.jugar('pasar'), { activo: true }], o.subir && ['−', () => mas(-1), { tam: 44 }], o.subir && [`Subir`, () => this.jugar('subir', { hasta: this.sube }), { sub: 'a ' + dinero(this.sube) }], o.subir && ['+', () => mas(1), { tam: 44 }], o.subir && ['All-in', () => this.jugar('allin'), { tam: 23 }]]); return; }
    const g = e.resultado?.ganan; barra(t, g?.length ? `Gana ${g.map(x => `${x.nombre} (${dinero(x.monto)})`).join(', ')}` : e.fase === 'espera' ? 'Empieza la siguiente mano…' : `Bote ${dinero(e.bote)} · juega ${e.asientos[e.turno]?.nombre || '…'}`, g?.[0]?.mano ? 'Con ' + g[0].mano.toLowerCase() : e.miMano ? 'Tienes ' + e.miMano.toLowerCase() : `Tienes ${dinero(s.pila)} en la mesa`);
    fila(t, [['Volver a comprar', () => this.jugar('recomprar'), { apagado: s.pila >= e.minCompra * 2 || (s.enMano && !s.retirado && e.fase !== 'fin') }], ['Salir de la mesa', () => J.levantarse()]]);
  }
}
const repartir = (m, n) => { const r = []; let q = m; for (let i = 0; i < n && q > 0; i++) { const p = i === n - 1 ? q : Math.max(1, Math.floor(q / (n - i) / 10) * 10 || q); r.push(p); q -= p; } return r.filter(Boolean); };

// ---------- tragamonedas ----------
export const texRodillo = () => lienzo(128, 4096, (g, W, H) => { const n = RODILLO.length, h = H / n; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; RODILLO.forEach((s, i) => { const y = H - (i + 0.5) * h; g.save(); g.translate(64, y); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.strokeRect(0 - 64, -h / 2, 128, h); if (s < 3) { g.font = '88px "Segoe UI Emoji", sans-serif'; g.fillStyle = '#000'; g.fillText(['🍒', '🍋', '🍇'][s], 0, 4); } else if (s === 3) { g.font = '88px "Segoe UI Emoji", sans-serif'; g.fillText('🔔', 0, 4); } else if (s === 4) { g.fillStyle = '#15161a'; redondo(g, -54, -28, 108, 56, 10); g.fill(); g.fillStyle = '#ffd45e'; g.font = '900 44px Georgia'; g.fillText('BAR', 0, 3); } else if (s === 5) { g.fillStyle = '#c4161f'; g.font = '900 112px Georgia'; g.strokeStyle = '#ffd45e'; g.lineWidth = 7; g.strokeText('7', 0, 5); g.fillText('7', 0, 5); } else { g.fillStyle = '#d9a92e'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#7a4d10'; g.stroke(); g.fillStyle = '#5a1020'; g.font = '900 72px Georgia'; g.fillText('A', 0, 5); } g.restore(); }); });
export const RR = 0.27;
export class VistaTraga extends MesaVista {
  static asiento() { return { x: -0.92, z: 0, a: -Math.PI / 2 }; }
  asiento() { return VistaTraga.asiento(); }
  zona() { return null; } denominaciones() { return []; }
  constructor(id, tipo, rodillos, base) { super(id, tipo); this.rod = rodillos; this.base = base; this.ang = [0, 0, 0]; this.vel = [0, 0, 0]; this.meta = null; this.palanca = 0; this.sucio = true; this.monto = 10; }
  meter(p) { return p / RODILLO.length * Math.PI * 2; }
  cambio(e, ant) { if (e.fase === 'girando' && ant?.fase !== 'girando') { this.t0 = 0; this.palanca = 1; this.de = [...this.ang]; const T = Math.PI * 2; this.a = e.paradas.map((p, i) => { const m = this.meter(p), d = this.de[i]; return d + T * (3 + i) + ((m - d) % T + T) % T; }); this.sonido('rodillo'); this.par = 0; } else if (!ant) { this.ang = e.paradas.map(p => this.meter(p)); this.sucio = true; } if (ant?.fase === 'girando' && e.fase === 'libre' && this.yo >= 0) { if (e.gano > 0) { J.audio.efecto('gana'); if (e.gano >= e.apuesta * 30) J.confeti?.(this.w(-0.4, 1.7, 0)); } } }
  update(dt) {
    this.palanca = Math.max(0, this.palanca - dt * 1.6); if (this.t0 != null) { this.t0 += dt; const D = [1.3, 1.75, 2.25]; for (let i = 0; i < 3; i++) { const k = Math.min(1, this.t0 / D[i]); this.ang[i] = this.de[i] + (this.a[i] - this.de[i]) * (1 - (1 - k) ** 2.4); if (k >= 1 && this.par === i) { this.par++; this.sonido('rodillo'); } } if (this.t0 > 2.3) { this.t0 = null; this.ang = this.ang.map(a => a % (Math.PI * 2)); } this.sucio = true; }
    if (this.sucio || this.palanca) { this.sucio = false; for (let i = 0; i < 3; i++) this.rod.pone(this.base + i, this.x - 0.035 + 0.0, 1.17, this.z + (i - 1) * 0.135, this.ang[i]); this.rod.jala(this.base / 3, this.x - 0.14, 0.98, this.z + 0.36, Math.sin(this.palanca * Math.PI) * 1.1); }
  }
  consola(t) {
    const e = this.e; if (!e?.asientos[0]) return; const g = e.fase === 'girando'; barra(t, g ? '¡Suerte!' : e.gano ? `¡Ganaste ${dinero(e.gano)}!` : `Apuesta ${this.monto}`, `Tres ♛A pagan ${dinero(TRES[6] * this.monto)} · tres 7: ${dinero(TRES[5] * this.monto)} · dos cerezas: ${3 * this.monto}`, e.gano ? '#8fe08f' : CREMA);
    const A = [5, 10, 25, 50, 100]; fila(t, [...A.map(m => [String(m), () => { this.monto = m; }, { activo: this.monto === m }]), ['GIRAR', () => this.jugar('girar', { monto: this.monto }), { color: '#a3161f', apagado: g, tam: 32 }]]);
  }
}
export const TIPOS = { blackjack: VistaBlackjack, ruleta: VistaRuleta, craps: VistaCraps, poker: VistaPoker, tragamonedas: VistaTraga };
export { ALTO, colorFicha, CARTA, mover, plano };
