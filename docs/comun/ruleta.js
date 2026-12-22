// Ruleta europea (un solo cero). La ventaja de la casa es 1/37 en todas las apuestas.
import { Mesa } from './mesa.js';
import { entero } from './azar.js';

export const RUEDA = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorDe = n => n === 0 ? 'verde' : ROJOS.has(n) ? 'rojo' : 'negro';

// Todas las apuestas posibles: clave -> { nums, paga }. La clave de números es "n-" y los números de menor a mayor.
export const APUESTAS = (() => {
  const m = new Map(), n = (nums, paga) => { nums.sort((a, b) => a - b); m.set('n-' + nums.join('-'), { nums, paga }); };
  for (let i = 0; i <= 36; i++) n([i], 35);
  for (let i = 1; i <= 36; i++) { if (i % 3) n([i, i + 1], 17); if (i <= 33) n([i, i + 3], 17); }
  for (const i of [1, 2, 3]) n([0, i], 17);
  for (let i = 1; i <= 34; i += 3) n([i, i + 1, i + 2], 11);
  n([0, 1, 2], 11); n([0, 2, 3], 11); n([0, 1, 2, 3], 8);
  for (let i = 1; i <= 32; i++) if (i % 3) n([i, i + 1, i + 3, i + 4], 8);
  for (let i = 1; i <= 31; i += 3) n([i, i + 1, i + 2, i + 3, i + 4, i + 5], 5);
  const f = (c, t, paga) => m.set(c, { nums: Array.from({ length: 36 }, (_, i) => i + 1).filter(t), paga });
  for (const d of [1, 2, 3]) { f('docena' + d, x => Math.ceil(x / 12) === d, 2); f('columna' + d, x => (x - 1) % 3 === d - 1, 2); }
  f('rojo', x => ROJOS.has(x), 1); f('negro', x => !ROJOS.has(x), 1); f('par', x => x % 2 === 0, 1); f('non', x => x % 2 === 1, 1); f('falta', x => x <= 18, 1); f('pasa', x => x > 18, 1);
  return m;
})();
export function pagoRuleta(apuestas, numero) {   // { clave: monto } -> lo que regresa
  let r = 0; for (const [c, monto] of Object.entries(apuestas)) { const a = APUESTAS.get(c); if (a.nums.includes(numero)) r += monto * (a.paga + 1); } return r;
}

export class MesaRuleta extends Mesa {
  constructor(ctx, id, nombre, { min = 5, max = 500 } = {}) { super(ctx, id, 'ruleta', nombre, 6); this.min = min; this.max = max; this.historial = []; this.numero = -1; this.fase = 'apuestas'; }
  nuevoAsiento(j) { return { j, apuestas: {}, puesto: 0, listo: false, gano: null, seVa: false }; }
  levantar(j) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a) return;
    if (this.fase === 'apuestas') { this.devolver(a); this.asientos[i] = null; if (!this.asientos.some(s => s?.puesto)) this.limite = 0; } else if (this.fase === 'girando' && a.puesto) a.seVa = true; else this.asientos[i] = null;
    this.sucia = true;
  }
  devolver(a) { if (a.puesto) this.ctx.resolver(a.j, a.puesto, a.puesto); a.apuestas = {}; a.puesto = 0; a.listo = false; }
  accion(j, m) {
    const a = this.asientos[this.lugarDe(j)]; if (!a) return 'Primero siéntate';
    if (this.fase !== 'apuestas') return 'No va más';
    if (m.a === 'apostar') {
      if (typeof m.clave !== 'string' || !APUESTAS.has(m.clave)) return 'Apuesta desconocida';
      if (!entero(m.monto, this.min, this.max) || (a.apuestas[m.clave] || 0) + m.monto > this.max) return `Entre ${this.min} y ${this.max} por casilla`;
      if (!this.ctx.cobrar(j, m.monto)) return 'No te alcanzan las fichas';
      a.apuestas[m.clave] = (a.apuestas[m.clave] || 0) + m.monto; a.puesto += m.monto; a.listo = false; if (!this.limite) this.reloj(30000);
    } else if (m.a === 'quitar') { this.devolver(a); if (!this.asientos.some(s => s?.puesto)) this.limite = 0; }
    else if (m.a === 'listo') { if (!a.puesto) return 'Pon una apuesta'; a.listo = true; if (this.asientos.every(s => !s || s.listo)) this.limite = this.ctx.ahora(); }
    else return 'Jugada desconocida';
    this.sucia = true; return null;
  }
  tic() {
    if (!this.vencio()) return;
    if (this.fase === 'apuestas') {
      if (!this.asientos.some(a => a?.puesto)) { this.limite = 0; return; }
      this.ronda++; this.numero = this.ctx.azar(37); this.fase = 'girando'; this.reloj(9000);
    } else if (this.fase === 'girando') {
      for (const a of this.asientos) if (a?.puesto) { const r = pagoRuleta(a.apuestas, this.numero); this.ctx.resolver(a.j, a.puesto, r); a.gano = r - a.puesto; }
      this.historial = [this.numero, ...this.historial].slice(0, 12); this.fase = 'fin'; this.reloj(5500);
    } else {
      this.asientos = this.asientos.map(a => a && !a.seVa ? this.nuevoAsiento(a.j) : null); this.fase = 'apuestas'; this.limite = 0; this.sucia = true;
    }
  }
  vista() { return { ...this.base(), min: this.min, max: this.max, numero: this.fase === 'apuestas' ? -1 : this.numero, historial: this.historial, asientos: this.asientos.map(a => a && { id: a.j.id, nombre: a.j.nombre, apuestas: a.apuestas, puesto: a.puesto, listo: a.listo, gano: a.gano }) }; }
}
