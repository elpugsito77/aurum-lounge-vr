// Craps completo: pase, no pase, ven, no ven, respaldo (odds), campo, números, duras y propuestas de una tirada.
import { Mesa } from './mesa.js';
import { entero } from './azar.js';

export const NUMEROS = [4, 5, 6, 8, 9, 10];
const ODDS = { 4: [2, 1], 5: [3, 2], 6: [6, 5], 8: [6, 5], 9: [3, 2], 10: [2, 1] };   // probabilidades justas
const LUGAR = { 4: [9, 5], 5: [7, 5], 6: [7, 6], 8: [7, 6], 9: [7, 5], 10: [9, 5] };
const paga = (m, [a, b]) => Math.floor(m * a / b), pagaNo = (m, [a, b]) => Math.floor(m * b / a);
export const SIMPLES = ['pase', 'nopase', 'ven', 'noven', 'odds', 'noodds', 'campo', ...NUMEROS.map(n => 'num' + n), ...[4, 6, 8, 10].map(n => 'dura' + n), 'siete', 'craps', 'once', 'dos', 'doce'];

// Resuelve una tirada. b = apuestas del jugador { clave: monto }, punto = 0 si es tirada de salida.
// Devuelve { quedan, perdido, regresa } : quedan = apuestas que siguen, regresa = lo que vuelve al jugador.
export function resolverTirada(b, punto, d1, d2) {
  const s = d1 + d2, dura = d1 === d2, q = {}; let puesto = 0, regresa = 0; const detalle = {};
  const fuera = (c, m, r) => { puesto += m; regresa += r; detalle[c] = (detalle[c] || 0) + r - m; };
  const queda = (c, m) => { q[c] = (q[c] || 0) + m; };
  for (const [c, m] of Object.entries(b)) {
    if (!m) continue; const n = +(c.match(/\d+$/) || [0])[0];
    if (c === 'pase' || c === 'ven') {
      const salida = c === 'ven' || !punto;
      if (salida) { if (s === 7 || s === 11) fuera(c, m, 2 * m); else if (s === 2 || s === 3 || s === 12) fuera(c, m, 0); else if (c === 'ven') queda('ven' + s, m); else queda(c, m); }
      else if (s === punto) fuera(c, m, 2 * m); else if (s === 7) fuera(c, m, 0); else queda(c, m);
    } else if (c === 'nopase' || c === 'noven') {
      const salida = c === 'noven' || !punto;
      if (salida) { if (s === 7 || s === 11) fuera(c, m, 0); else if (s === 2 || s === 3) fuera(c, m, 2 * m); else if (s === 12) fuera(c, m, m); else if (c === 'noven') queda('noven' + s, m); else queda(c, m); }
      else if (s === punto) fuera(c, m, 0); else if (s === 7) fuera(c, m, 2 * m); else queda(c, m);
    } else if (/^ven\d/.test(c)) { if (s === n) fuera(c, m, 2 * m); else if (s === 7) fuera(c, m, 0); else queda(c, m); }
    else if (/^noven\d/.test(c)) { if (s === 7) fuera(c, m, 2 * m); else if (s === n) fuera(c, m, 0); else queda(c, m); }
    else if (c === 'odds') { if (s === punto) fuera(c, m, m + paga(m, ODDS[punto])); else if (s === 7) fuera(c, m, 0); else queda(c, m); }
    else if (c === 'noodds') { if (s === 7) fuera(c, m, m + pagaNo(m, ODDS[punto])); else if (s === punto) fuera(c, m, 0); else queda(c, m); }
    else if (c === 'campo') fuera(c, m, s === 2 || s === 12 ? 3 * m : [3, 4, 9, 10, 11].includes(s) ? 2 * m : 0);
    else if (c.startsWith('num')) { if (!punto) queda(c, m); else if (s === n) { regresa += paga(m, LUGAR[n]); detalle[c] = paga(m, LUGAR[n]); queda(c, m); } else if (s === 7) fuera(c, m, 0); else queda(c, m); }   // descansan en la salida
    else if (c.startsWith('dura')) { if (s === n && dura) fuera(c, m, m * (n === 6 || n === 8 ? 10 : 8)); else if (s === n || s === 7) fuera(c, m, 0); else queda(c, m); }
    else if (c === 'siete') fuera(c, m, s === 7 ? 5 * m : 0);
    else if (c === 'craps') fuera(c, m, [2, 3, 12].includes(s) ? 8 * m : 0);
    else if (c === 'once') fuera(c, m, s === 11 ? 16 * m : 0);
    else if (c === 'dos') fuera(c, m, s === 2 ? 31 * m : 0);
    else if (c === 'doce') fuera(c, m, s === 12 ? 31 * m : 0);
  }
  return { quedan: q, puesto, regresa, detalle };
}
export function nuevoPunto(punto, s) { if (!punto) return NUMEROS.includes(s) ? s : 0; return s === punto || s === 7 ? 0 : punto; }

export class MesaCraps extends Mesa {
  constructor(ctx, id, nombre, { min = 5, max = 500 } = {}) { super(ctx, id, 'craps', nombre, 8); Object.assign(this, { min, max, fase: 'apuestas', punto: 0, dados: [3, 4], tirador: -1, historial: [], lanzamiento: null, texto: 'Tirada de salida' }); }
  nuevoAsiento(j) { return { j, apuestas: {}, gano: null, seVa: false }; }
  sentar(j, i) { const e = super.sentar(j, i); if (!e && this.tirador < 0) this.tirador = i; return e; }
  puesto(a) { return Object.values(a.apuestas).reduce((x, y) => x + y, 0); }
  fijas(c) { return (this.punto && c === 'pase') || /^ven\d/.test(c); }   // apuestas de contrato: no se pueden retirar
  levantar(j) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a) return;
    if (this.fase === 'rodando') { a.seVa = true; } else {
      let p = 0, r = 0; for (const [c, m] of Object.entries(a.apuestas)) { p += m; if (!this.fijas(c)) r += m; }
      if (p) this.ctx.resolver(j, p, r); this.asientos[i] = null; if (this.tirador === i) this.pasarDados();
    }
    this.sucia = true;
  }
  pasarDados() {
    const n = this.asientos.length, de = Math.max(0, this.tirador); this.tirador = -1;
    for (let k = 1; k <= n; k++) if (this.asientos[(de + k) % n]) { this.tirador = (de + k) % n; break; }
    if (this.tirador < 0) { this.punto = 0; this.limite = 0; this.texto = 'Tirada de salida'; }
  }
  accion(j, m) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a) return 'Primero acércate a la mesa';
    if (this.fase !== 'apuestas') return 'Los dados están rodando';
    if (m.a === 'apostar') {
      const c = m.clave, ya = a.apuestas[c] || 0; if (!SIMPLES.includes(c)) return 'Apuesta desconocida';
      if ((c === 'pase' || c === 'nopase') && this.punto) return 'La línea solo se apuesta en la tirada de salida';
      if ((c === 'ven' || c === 'noven') && !this.punto) return 'Ven y No ven se apuestan cuando ya hay punto';
      let tope = this.max;
      if (c === 'odds' || c === 'noodds') { const b = a.apuestas[c === 'odds' ? 'pase' : 'nopase']; if (!this.punto || !b) return 'El respaldo necesita una apuesta de línea y un punto'; tope = c === 'odds' ? b * 3 : b * 6; }
      if (!entero(m.monto, this.min, this.max)) return `Entre ${this.min} y ${this.max}`;
      if (ya + m.monto > tope) return `Aquí el máximo es ${tope}`;
      if (!this.ctx.cobrar(j, m.monto)) return 'No te alcanzan las fichas';
      a.apuestas[c] = ya + m.monto; a.gano = null; if (!this.limite) this.reloj(40000);
    } else if (m.a === 'quitar') {
      let r = 0; for (const [c, v] of Object.entries(a.apuestas)) if (!this.fijas(c)) { r += v; delete a.apuestas[c]; }
      if (r) this.ctx.resolver(j, r, r); if (!this.asientos.some(s => s && this.puesto(s))) this.limite = 0;
    } else if (m.a === 'lanzar') {
      if (i !== this.tirador) return 'Los dados los tiene otro jugador';
      if (!this.puesto(a)) return 'Pon una apuesta antes de lanzar';
      const v = Array.isArray(m.v) && m.v.length === 6 && m.v.every(x => Number.isFinite(x) && Math.abs(x) < 50) ? m.v : null; this.lanzar(v);
    } else return 'Jugada desconocida';
    this.sucia = true; return null;
  }
  lanzar(v) { this.ronda++; this.dados = [this.ctx.azar(6) + 1, this.ctx.azar(6) + 1]; this.lanzamiento = v; this.fase = 'rodando'; this.reloj(3200); }
  tic() {
    if (!this.vencio()) return;
    if (this.fase === 'apuestas') { if (this.asientos.some(a => a && this.puesto(a))) this.lanzar(null); else this.limite = 0; return; }
    const [d1, d2] = this.dados, s = d1 + d2, antes = this.punto;
    for (const a of this.asientos) if (a) { const r = resolverTirada(a.apuestas, antes, d1, d2); if (r.puesto || r.regresa) { this.ctx.resolver(a.j, r.puesto, r.regresa); a.gano = r.regresa - r.puesto; } else a.gano = null; a.apuestas = r.quedan; }
    this.punto = nuevoPunto(antes, s); this.historial = [s, ...this.historial].slice(0, 12);
    this.texto = antes ? (s === 7 ? '¡Siete fuera! Cambian los dados' : s === antes ? `¡Punto ${s}! Gana la línea` : `Salió ${s}. El punto es ${antes}`) : this.punto ? `El punto es ${s}` : s === 7 || s === 11 ? `¡${s}! Gana la línea` : `Craps, ${s}`;
    this.fase = 'apuestas'; this.limite = 0; if (antes && s === 7) this.pasarDados();
    for (const a of this.asientos) if (a?.seVa) this.levantar(a.j);
    if (this.asientos.some(a => a && this.puesto(a))) this.reloj(40000);
    this.sucia = true;
  }
  vista() { return { ...this.base(), min: this.min, max: this.max, punto: this.punto, dados: this.dados, tirador: this.tirador, lanzamiento: this.lanzamiento, historial: this.historial, texto: this.texto, asientos: this.asientos.map(a => a && { id: a.j.id, nombre: a.j.nombre, apuestas: a.apuestas, gano: a.gano }) }; }
}
