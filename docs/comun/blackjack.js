// Blackjack: 6 barajas, el crupier se planta en todos los 17, blackjack paga 3 a 2.
// Se puede doblar con dos cartas, dividir hasta 4 manos (los ases reciben una sola carta) y tomar seguro.
import { Mesa } from './mesa.js';
import { barajar, mazo, entero } from './azar.js';

export function total(cartas) {
  let t = 0, ases = 0;
  for (const c of cartas) { const v = c % 13; if (v === 0) { ases++; t += 11; } else t += Math.min(10, v + 1); }
  while (t > 21 && ases) { t -= 10; ases--; }
  return { t, suave: ases > 0 };
}
export const esBlackjack = cartas => cartas.length === 2 && total(cartas).t === 21;
const valor10 = c => Math.min(10, (c % 13) + 1);

// Cuánto regresa una mano (incluye lo apostado). natural = blackjack de dos cartas sin haber dividido.
export function pagoMano(cartas, apuesta, casa, natural) {
  const m = total(cartas).t, c = total(casa).t, bjCasa = esBlackjack(casa);
  if (m > 21) return { regresa: 0, res: 'pasado' };
  if (natural) return bjCasa ? { regresa: apuesta, res: 'empate' } : { regresa: apuesta + Math.floor(apuesta * 3 / 2), res: 'blackjack' };
  if (bjCasa) return { regresa: 0, res: 'pierde' };
  if (c > 21 || m > c) return { regresa: apuesta * 2, res: 'gana' };
  return m === c ? { regresa: apuesta, res: 'empate' } : { regresa: 0, res: 'pierde' };
}

export class MesaBlackjack extends Mesa {
  constructor(ctx, id, nombre, { min = 10, max = 1000 } = {}) {
    super(ctx, id, 'blackjack', nombre, 5); this.min = min; this.max = max; this.zapato = []; this.limpiar();
  }
  limpiar() { this.fase = 'apuestas'; this.casa = []; this.oculta = false; this.turno = -1; this.limite = 0; this.asientos.forEach(a => a && Object.assign(a, this.vacio())); this.asientos.forEach((a, i) => { if (a?.seVa) this.asientos[i] = null; }); this.sucia = true; }
  vacio() { return { apuesta: 0, manos: [], activa: 0, seguro: 0, decidio: false, listo: false, gano: null }; }
  nuevoAsiento(j) { return { j, seVa: false, ...this.vacio() }; }
  carta() { if (this.zapato.length < 1) this.zapato = barajar(mazo(6), this.ctx.azar); return this.zapato.pop(); }

  levantar(j) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a) return;
    if (this.fase === 'apuestas') { if (a.apuesta) this.ctx.resolver(j, a.apuesta, a.apuesta); this.asientos[i] = null; if (!this.hayApuestas()) this.limite = 0; }
    else if (!a.manos.length) this.asientos[i] = null;
    else { a.seVa = true; a.decidio = true; if (this.turno === i) this.siguienteAsiento(); }   // su mano se planta y se paga al final
    this.sucia = true;
  }
  hayApuestas() { return this.asientos.some(a => a?.apuesta); }

  accion(j, m) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a || a.seVa) return 'Primero siéntate';
    if (this.fase === 'apuestas') {
      if (m.a === 'apostar') {
        if (!entero(m.monto, 1, this.max) || a.apuesta + m.monto > this.max) return `El máximo es ${this.max}`;
        if (a.apuesta + m.monto < this.min) return `El mínimo es ${this.min}`;
        if (!this.ctx.cobrar(j, m.monto)) return 'No te alcanzan las fichas';
        a.apuesta += m.monto; a.listo = false; if (!this.limite) this.reloj(15000);
      } else if (m.a === 'quitar') { if (a.apuesta) this.ctx.resolver(j, a.apuesta, a.apuesta); a.apuesta = 0; a.listo = false; if (!this.hayApuestas()) this.limite = 0; }
      else if (m.a === 'listo') { if (!a.apuesta) return 'Pon una apuesta'; a.listo = true; if (this.asientos.every(s => !s || s.listo)) this.limite = this.ctx.ahora(); }
      else return 'Todavía no';
      this.sucia = true; return null;
    }
    if (this.fase === 'seguro') {
      if (a.decidio || !a.manos.length) return 'Ya decidiste';
      if (m.a === 'seguro') { const s = Math.floor(a.apuesta / 2); if (s < 1 || !this.ctx.cobrar(j, s)) return 'No te alcanzan las fichas'; a.seguro = s; a.decidio = true; }
      else if (m.a === 'no') a.decidio = true; else return 'Decide el seguro';
      if (this.asientos.every(s => !s || !s.manos.length || s.decidio)) this.limite = this.ctx.ahora();
      this.sucia = true; return null;
    }
    if (this.fase !== 'turnos' || this.turno !== i) return 'No es tu turno';
    const h = a.manos[a.activa], op = this.opciones(a);
    if (m.a === 'pedir') { h.cartas.push(this.carta()); if (total(h.cartas).t >= 21) h.fin = true; }
    else if (m.a === 'plantarse') h.fin = true;
    else if (m.a === 'doblar') {
      if (!op.doblar) return 'Solo puedes doblar con dos cartas';
      if (!this.ctx.cobrar(j, h.apuesta)) return 'No te alcanzan las fichas';
      h.apuesta *= 2; h.cartas.push(this.carta()); h.doblada = h.fin = true;
    } else if (m.a === 'dividir') {
      if (!op.dividir) return 'No puedes dividir esa mano';
      if (!this.ctx.cobrar(j, h.apuesta)) return 'No te alcanzan las fichas';
      const ases = h.cartas[0] % 13 === 0, n = { cartas: [h.cartas.pop()], apuesta: h.apuesta, dividida: true };
      h.dividida = true; h.cartas.push(this.carta()); n.cartas.push(this.carta());
      if (ases) h.fin = n.fin = true;
      for (const x of [h, n]) if (total(x.cartas).t === 21) x.fin = true;
      a.manos.splice(a.activa + 1, 0, n);
    } else return 'Jugada desconocida';
    this.avanzar(); this.sucia = true; return null;
  }
  opciones(a) {
    const h = a.manos[a.activa]; if (!h || h.fin) return {};
    return { doblar: h.cartas.length === 2, dividir: h.cartas.length === 2 && a.manos.length < 4 && valor10(h.cartas[0]) === valor10(h.cartas[1]) };
  }
  avanzar() {
    const a = this.asientos[this.turno];
    while (a && a.activa < a.manos.length && a.manos[a.activa].fin) a.activa++;
    if (!a || a.activa >= a.manos.length) this.siguienteAsiento(); else this.reloj(25000);
  }
  siguienteAsiento() {
    for (let i = this.turno + 1; i < this.asientos.length; i++) {
      const a = this.asientos[i]; if (!a?.manos.length || a.seVa) continue;
      const k = a.manos.findIndex(h => !h.fin); if (k < 0) continue;
      this.turno = i; a.activa = k; this.reloj(25000); return;
    }
    this.turno = -1; this.fase = 'casa'; this.reloj(700);
  }
  repartir() {
    this.ronda++; if (this.zapato.length < 78) this.zapato = barajar(mazo(6), this.ctx.azar);
    const js = this.asientos.filter(a => a?.apuesta);
    for (const a of js) a.manos = [{ cartas: [], apuesta: a.apuesta }];
    for (let k = 0; k < 2; k++) { for (const a of js) a.manos[0].cartas.push(this.carta()); this.casa.push(this.carta()); }
    this.oculta = true;
    for (const a of js) if (esBlackjack(a.manos[0].cartas)) a.manos[0].fin = a.manos[0].natural = true;
    if (this.casa[0] % 13 === 0) { this.fase = 'seguro'; this.reloj(10000); } else this.tiempoReparto = js.length, this.mirar();
  }
  mirar() {   // el crupier revisa si tiene blackjack antes de que jueguen
    for (const a of this.asientos) if (a) a.decidio = true;
    if (esBlackjack(this.casa)) { this.fase = 'casa'; this.reloj(1800); return; }
    for (const a of this.asientos) if (a?.seguro) { this.ctx.resolver(a.j, a.seguro, 0); a.seguroPerdido = a.seguro; a.seguro = 0; }
    this.fase = 'turnos'; this.turno = -1; this.siguienteAsiento();
  }
  tic() {
    if (!this.vencio()) return;
    if (this.fase === 'apuestas') { if (this.hayApuestas()) this.repartir(); else this.limite = 0; }
    else if (this.fase === 'seguro') this.mirar();
    else if (this.fase === 'turnos') { const a = this.asientos[this.turno]; if (a) for (const h of a.manos) h.fin = true; this.siguienteAsiento(); }
    else if (this.fase === 'casa') {
      if (this.oculta) { this.oculta = false; this.reloj(900); return; }
      const viva = this.asientos.some(a => a?.manos.some(h => total(h.cartas).t <= 21 && !h.natural));
      if (viva && total(this.casa).t < 17) { this.casa.push(this.carta()); this.reloj(900); } else this.pagar();
    } else if (this.fase === 'fin') this.limpiar();
    this.sucia = true;
  }
  pagar() {
    for (const a of this.asientos) {
      if (!a?.manos.length) continue; let puesto = 0, regresa = 0;
      if (a.seguro) { puesto += a.seguro; if (esBlackjack(this.casa)) regresa += a.seguro * 3; }
      for (const h of a.manos) { const p = pagoMano(h.cartas, h.apuesta, this.casa, h.natural); h.res = p.res; h.regresa = p.regresa; puesto += h.apuesta; regresa += p.regresa; }
      this.ctx.resolver(a.j, puesto, regresa); a.gano = regresa - puesto;
    }
    this.fase = 'fin'; this.reloj(6000);
  }
  vista(j) {
    const yo = this.lugarDe(j);
    return {
      ...this.base(), min: this.min, max: this.max, turno: this.turno,
      casa: this.casa.map((c, i) => i === 1 && this.oculta ? -1 : c), totalCasa: this.casa.length ? total(this.oculta ? this.casa.slice(0, 1) : this.casa).t : 0,
      asientos: this.asientos.map(a => a && { id: a.j.id, nombre: a.j.nombre, apuesta: a.apuesta, activa: a.activa, seguro: a.seguro, listo: a.listo, decidio: a.decidio, gano: a.gano, manos: a.manos.map(h => ({ cartas: h.cartas, apuesta: h.apuesta, total: total(h.cartas).t, fin: !!h.fin, res: h.res })) }),
      opciones: yo >= 0 && this.turno === yo && this.fase === 'turnos' ? this.opciones(this.asientos[yo]) : null,
    };
  }
}
