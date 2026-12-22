// Tragamonedas de tres rodillos y una línea. El retorno exacto se calcula en las pruebas (alrededor de 95 %).
import { Mesa } from './mesa.js';
import { entero } from './azar.js';

export const SIMBOLOS = ['cereza', 'limon', 'uva', 'campana', 'bar', 'siete', 'aurum'];
// Cuántas veces sale cada símbolo en cada rodillo (32 posiciones por rodillo)
export const PESOS = [7, 8, 6, 5, 3, 2, 1];
export const RODILLO = (() => {   // orden visible en la cinta, repartido para que no queden iguales juntos
  const r = [], q = PESOS.map((p, s) => ({ s, p, f: 0 })), n = PESOS.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n; i++) { for (const x of q) x.f += x.p; const m = q.reduce((a, b) => b.f > a.f ? b : a); m.f -= n; r.push(m.s); } return r;
})();
export const TRES = [5, 10, 15, 30, 100, 300, 1000];
export function premio(a, b, c) {   // cuántas veces la apuesta regresa
  if (a === b && b === c) return TRES[a];
  return (a === 0) + (b === 0) + (c === 0) === 2 ? 3 : 0;   // dos cerezas
}
export class Tragamonedas extends Mesa {
  constructor(ctx, id, nombre) { super(ctx, id, 'tragamonedas', nombre, 1); this.fase = 'libre'; this.paradas = [0, 0, 0]; this.gano = 0; this.apuesta = 0; }
  levantar(j) { const i = this.lugarDe(j); if (i < 0) return; if (this.fase === 'girando') this.cobrarPremio(); this.fase = 'libre'; this.limite = 0; this.asientos[i] = null; this.sucia = true; }
  accion(j, m) {
    if (this.lugarDe(j) < 0) return 'Primero siéntate'; if (m.a !== 'girar') return 'Jugada desconocida';
    if (this.fase === 'girando') return 'Espera a que pare';
    if (![5, 10, 25, 50, 100].includes(m.monto) || !entero(m.monto, 5, 100)) return 'Apuesta entre 5 y 100';
    if (!this.ctx.cobrar(j, m.monto)) return 'No te alcanzan las fichas';
    this.apuesta = m.monto; this.gano = 0; this.ronda++; this.paradas = [0, 1, 2].map(() => this.ctx.azar(RODILLO.length)); this.fase = 'girando'; this.reloj(2600); return null;
  }
  cobrarPremio() { const r = this.apuesta * premio(...this.paradas.map(p => RODILLO[p])); this.ctx.resolver(this.asientos[0].j, this.apuesta, r); this.gano = r; }
  tic() { if (this.fase === 'girando' && this.vencio()) { this.cobrarPremio(); this.fase = 'libre'; this.limite = 0; this.sucia = true; } }
  vista() { const a = this.asientos[0]; return { ...this.base(), paradas: this.paradas, gano: this.gano, apuesta: this.apuesta, asientos: [a && { id: a.j.id, nombre: a.j.nombre }] }; }
}
