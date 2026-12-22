// Lo que comparten todas las mesas: asientos, relojes y avisos de cambio.
// ctx: { azar(n), ahora(), cobrar(j, monto) -> bool, resolver(j, apostado, regresa), avisar(j, texto) }
export class Mesa {
  constructor(ctx, id, tipo, nombre, nAsientos) {
    Object.assign(this, { ctx, id, tipo, nombre }); this.asientos = Array(nAsientos).fill(null);
    this.limite = 0; this.sucia = true; this.ronda = 0;
  }
  lugarDe(j) { return this.asientos.findIndex(a => a && a.j === j); }
  nuevoAsiento(j) { return { j }; }
  sentar(j, i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.asientos.length) return 'Ese lugar no existe';
    if (this.asientos[i]) return 'Ese lugar está ocupado';
    this.asientos[i] = this.nuevoAsiento(j); this.sucia = true; return null;
  }
  reloj(ms) { this.limite = ms ? this.ctx.ahora() + ms : 0; this.sucia = true; }
  vencio() { return this.limite && this.ctx.ahora() >= this.limite; }
  base() { return { id: this.id, tipo: this.tipo, nombre: this.nombre, fase: this.fase, ronda: this.ronda, resta: this.limite ? Math.max(0, this.limite - this.ctx.ahora()) : 0 }; }
}
