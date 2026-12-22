// Texas Hold'em sin límite: ciegas, subida mínima, all-in con botes secundarios y mesa con jugadores de la casa.
// Las cartas tapadas solo salen de aquí hacia su dueño: vista(j) manda -1 en las de los demás.
import { Mesa } from './mesa.js';
import { barajar, mazo, entero } from './azar.js';

const NOMBRES = ['Carta alta', 'Par', 'Doble par', 'Tercia', 'Escalera', 'Color', 'Full house', 'Póker', 'Escalera de color', 'Escalera real'];
const escalera = m => { for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h; return (m & 0b1000000001111) === 0b1000000001111 ? 3 : -1; };   // m: bits 0=dos … 12=as
// Valor de la mejor mano de 5 entre 5 a 7 cartas. Un número mayor gana; iguales empatan.
export function evaluar(cartas) {
  const n = new Array(13).fill(0), palos = [0, 0, 0, 0], np = [0, 0, 0, 0]; let todo = 0;
  for (const c of cartas) { const r = (c % 13 + 12) % 13, p = Math.floor(c / 13); n[r]++; palos[p] |= 1 << r; np[p]++; todo |= 1 << r; }
  const val = (cat, ks) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 13 + (ks[i] ?? 0); return v; };
  const altas = (k, menos = []) => { const a = []; for (let r = 12; r >= 0 && a.length < k; r--) if (n[r] && !menos.includes(r)) a.push(r); return a; };
  const pc = np.findIndex(x => x >= 5);
  if (pc >= 0) { const e = escalera(palos[pc]); if (e >= 0) return val(e === 12 ? 9 : 8, [e]); }
  const de = k => { const a = []; for (let r = 12; r >= 0; r--) if (n[r] === k) a.push(r); return a; };
  const c4 = de(4), c3 = de(3), c2 = de(2);
  if (c4.length) return val(7, [c4[0], ...altas(1, [c4[0]])]);
  if (c3.length && (c3.length > 1 || c2.length)) return val(6, [c3[0], Math.max(c3[1] ?? -1, c2[0] ?? -1)]);
  if (pc >= 0) { const a = []; for (let r = 12; r >= 0 && a.length < 5; r--) if (palos[pc] >> r & 1) a.push(r); return val(5, a); }
  const e = escalera(todo); if (e >= 0) return val(4, [e]);
  if (c3.length) return val(3, [c3[0], ...altas(2, [c3[0]])]);
  if (c2.length > 1) return val(2, [c2[0], c2[1], ...altas(1, [c2[0], c2[1]])]);
  if (c2.length) return val(1, [c2[0], ...altas(3, [c2[0]])]);
  return val(0, altas(5));
}
export const nombreMano = v => NOMBRES[Math.floor(v / 371293)];

// Reparte el bote en principal y secundarios. js: [{ i, total, retirado, valor }] -> { premios: {i: monto}, botes }
export function repartirBotes(js, orden = js.map(x => x.i)) {
  const niveles = [...new Set(js.filter(x => !x.retirado && x.total > 0).map(x => x.total))].sort((a, b) => a - b), premios = {}, botes = []; let antes = 0;
  const tope = niveles.at(-1) || 0;
  for (const nv of niveles) {
    let monto = 0; for (const x of js) monto += Math.max(0, Math.min(x.total, nv) - antes);
    if (nv === tope) for (const x of js) monto += Math.max(0, x.total - nv);   // lo que puso de más alguien que se retiró
    const vivos = js.filter(x => !x.retirado && x.total >= nv), mejor = Math.max(...vivos.map(x => x.valor)), ganan = orden.filter(i => vivos.some(x => x.i === i && x.valor === mejor));
    const parte = Math.floor(monto / ganan.length); let resto = monto - parte * ganan.length;
    for (const i of ganan) { premios[i] = (premios[i] || 0) + parte + (resto > 0 ? 1 : 0); if (resto > 0) resto--; }   // las fichas sueltas van desde la izquierda del botón
    botes.push({ monto, ganan }); antes = nv;
  }
  return { premios, botes };
}

const CASA = ['Rafa', 'Camila', 'Don Beto'];
export class MesaPoker extends Mesa {
  constructor(ctx, id, nombre, { ciega = 10, bots = 3 } = {}) {
    super(ctx, id, 'poker', nombre, 6); Object.assign(this, { ciega, bots, fase: 'espera', boton: -1, comunes: [], turno: -1, apuesta: 0, subida: ciega * 2, resultado: null, nBot: 0 });
    this.minCompra = ciega * 2 * 20; this.maxCompra = ciega * 2 * 100;
  }
  nuevoAsiento(j) { return { j, pila: 0, registrado: 0, cartas: [], ronda: 0, total: 0, retirado: true, allin: false, actuo: false, seVa: false, muestra: false, hizo: '' }; }
  sentar(j, i, compra) {
    if (this.asientos[i]?.j.bot) { if (this.enMano(this.asientos[i])) return 'Espera a que termine la mano para tomar ese lugar'; this.asientos[i] = null; }   // la gente va antes que la casa
    compra ??= this.minCompra * 2;
    if (!j.bot) { compra = Math.min(compra, this.maxCompra); if (!entero(compra, this.minCompra, this.maxCompra)) return `Entra con ${this.minCompra} a ${this.maxCompra} fichas`; }
    if (this.asientos[i] || !Number.isInteger(i) || i < 0 || i > 5) return 'Ese lugar está ocupado';
    if (!j.bot && !this.ctx.cobrar(j, compra)) return `Necesitas ${compra} fichas para sentarte`;
    const e = super.sentar(j, i); if (e) { if (!j.bot) this.ctx.resolver(j, compra, compra); return e; }
    Object.assign(this.asientos[i], { pila: compra, registrado: compra }); return null;
  }
  enMano(a) { return a && a.cartas.length > 0 && !['espera', 'fin'].includes(this.fase); }
  levantar(j) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a) return;
    if (this.enMano(a) && !a.retirado) { a.seVa = true; if (a.allin) { this.sucia = true; return; } a.retirado = true; a.hizo = 'Se retira'; if (this.turno === i) this.siguiente(); else this.revisarSolo(); }
    else if (this.enMano(a)) a.seVa = true;
    if (!this.enMano(a) || !['preflop', 'flop', 'turn', 'river', 'muestra'].includes(this.fase)) this.sacar(i); else a.seVa = true;
    this.sucia = true;
  }
  sacar(i) { const a = this.asientos[i]; if (!a) return; if (!a.j.bot) this.ctx.resolver(a.j, a.registrado, a.pila); this.asientos[i] = null; this.sucia = true; }
  poner(a, monto) { const m = Math.min(monto, a.pila); a.pila -= m; a.ronda += m; a.total += m; if (!a.pila) a.allin = true; return m; }
  sig(de, f) { for (let k = 1; k <= 6; k++) { const i = (de + k + 6) % 6; if (this.asientos[i] && f(this.asientos[i])) return i; } return -1; }
  get bote() { return this.asientos.reduce((s, a) => s + (a?.total || 0), 0) + (this.muertas || 0); }

  empezar() {
    const listos = this.asientos.filter(a => a && a.pila > 0); if (listos.length < 2) return;
    this.ronda++; this.maz = barajar(mazo(1), this.ctx.azar); this.comunes = []; this.resultado = null; this.apuesta = this.ciega * 2; this.subida = this.ciega * 2;
    for (const a of this.asientos) if (a) Object.assign(a, { cartas: [], ronda: 0, total: 0, retirado: a.pila <= 0, allin: false, actuo: false, muestra: false, hizo: '', gano: 0 });
    const vivo = a => !a.retirado; this.boton = this.sig(this.boton, vivo);
    const dos = listos.length === 2, sb = dos ? this.boton : this.sig(this.boton, vivo), bb = this.sig(sb, vivo);
    for (let v = 0; v < 2; v++) for (let k = 0, i = this.boton; k < listos.length; k++) { i = this.sig(i, vivo); this.asientos[i].cartas.push(this.maz.pop()); }
    this.poner(this.asientos[sb], this.ciega); this.asientos[sb].hizo = 'Ciega chica'; this.poner(this.asientos[bb], this.ciega * 2); this.asientos[bb].hizo = 'Ciega grande';
    this.fase = 'preflop'; this.turno = bb; this.siguiente();
  }
  activos() { return this.asientos.filter(a => a && a.cartas.length && !a.retirado); }
  revisarSolo() { if (this.activos().length === 1) { this.terminar(true); return true; } return false; }
  siguiente() {
    this.sucia = true; if (this.revisarSolo()) return;
    const debe = a => a.cartas.length && !a.retirado && !a.allin && (!a.actuo || a.ronda < this.apuesta), i = this.sig(this.turno, debe);
    const pueden = this.activos().filter(a => !a.allin);
    // Si solo queda uno con fichas y ya igualó, no hay contra quién apostar
    if (i < 0 || (pueden.length === 1 && pueden[0].ronda >= this.apuesta)) { this.turno = -1; this.reloj(900); this.cierra = true; return; }
    this.turno = i; this.piensa = this.asientos[i].j.bot ? this.ctx.ahora() + 1200 + this.ctx.azar(1600) : 0; this.reloj(30000);
  }
  calle() {
    this.cierra = false; for (const a of this.asientos) if (a) { a.ronda = 0; a.actuo = false; if (!a.retirado && !a.allin) a.hizo = ''; } this.apuesta = 0; this.subida = this.ciega * 2;
    const pasa = { preflop: ['flop', 3], flop: ['turn', 1], turn: ['river', 1] }[this.fase];
    if (!pasa) { this.terminar(false); return; }
    this.fase = pasa[0]; this.maz.pop(); for (let k = 0; k < pasa[1]; k++) this.comunes.push(this.maz.pop());
    if (this.activos().filter(a => !a.allin).length < 2) { for (const a of this.activos()) a.muestra = true; this.turno = -1; this.cierra = true; this.reloj(1800); return; }
    this.turno = this.boton; this.siguiente();
  }
  accion(j, m) {
    const i = this.lugarDe(j), a = this.asientos[i]; if (!a) return 'Primero siéntate';
    if (m.a === 'recomprar') {
      if (this.enMano(a) && !a.retirado) return 'Espera a que termine la mano'; const falta = this.minCompra * 2 - a.pila; if (falta <= 0) return 'Todavía tienes fichas';
      if (!this.ctx.cobrar(j, falta)) return 'No te alcanzan las fichas'; a.pila += falta; a.registrado += falta; this.sucia = true; return null;
    }
    if (this.turno !== i) return 'No es tu turno';
    if (!a.j.bot && this.ctx.ahora() < this.limite) a.fallas = 0;
    const debe = this.apuesta - a.ronda;
    if (m.a === 'retirarse') { a.retirado = true; a.hizo = 'Se retira'; }
    else if (m.a === 'pasar') { if (debe > 0) return 'Hay una apuesta: iguala o retírate'; a.hizo = 'Pasa'; }
    else if (m.a === 'igualar') { if (debe <= 0) a.hizo = 'Pasa'; else { const p = this.poner(a, debe); a.hizo = a.allin ? 'All-in' : `Iguala ${p}`; } }
    else if (m.a === 'subir' || m.a === 'allin') {
      const hasta = m.a === 'allin' ? a.ronda + a.pila : m.hasta, todo = a.ronda + a.pila;   // "hasta" = total de su apuesta en esta calle
      if (!entero(hasta, 1, todo)) return 'No tienes tantas fichas';
      if (hasta <= this.apuesta) { if (m.a !== 'allin') return `Sube al menos a ${this.apuesta + this.subida}`; const p = this.poner(a, debe); a.hizo = a.allin ? 'All-in' : `Iguala ${p}`; }
      else {
        if (a.actuo && a.ronda < this.apuesta && !this.reabre(a)) { if (m.a === 'subir') return 'Esa subida corta no reabre las apuestas: iguala o retírate'; this.poner(a, debe); a.hizo = 'Iguala'; }
        else {
          const sube = hasta - this.apuesta; if (sube < this.subida && hasta !== todo) return `Sube al menos a ${this.apuesta + this.subida}`;
          const abre = this.apuesta === 0; this.poner(a, hasta - a.ronda);
          if (sube >= this.subida) { this.subida = sube; for (const s of this.asientos) if (s && s !== a) s.actuo = false; }
          this.apuesta = hasta; a.hizo = a.allin ? 'All-in' : abre ? `Apuesta ${hasta}` : `Sube a ${hasta}`;
        }
      }
    } else return 'Jugada desconocida';
    a.actuo = true; this.siguiente(); return null;
  }
  reabre(a) { return this.apuesta - a.ronda >= this.subida; }   // varios all-in cortos que juntos suman una subida completa sí reabren
  terminar(solo) {
    const orden = []; for (let k = 1; k <= 6; k++) orden.push((this.boton + k) % 6);
    const mayor = this.asientos.filter(Boolean).sort((x, y) => y.total - x.total);   // lo que nadie igualó regresa sin contar como premio
    if (mayor[1] && mayor[0].total > mayor[1].total) { const d = mayor[0].total - mayor[1].total; mayor[0].total -= d; mayor[0].pila += d; }
    const js = this.asientos.map((a, i) => a && a.total ? { i, total: a.total, retirado: a.retirado, valor: solo || a.retirado ? 0 : evaluar([...a.cartas, ...this.comunes]) } : null).filter(Boolean);
    const { premios } = repartirBotes(js, orden);
    this.resultado = { bote: js.reduce((s, x) => s + x.total, 0), ganan: Object.entries(premios).filter(([, m]) => m > 0).map(([i, m]) => ({ i: +i, nombre: this.asientos[i].j.nombre, monto: m, mano: solo ? null : nombreMano(js.find(x => x.i === +i).valor) })) };
    for (const [i, m] of Object.entries(premios)) { this.asientos[i].pila += m; this.asientos[i].gano = m; }
    for (const a of this.asientos) if (a?.cartas.length) {
      if (!solo && !a.retirado) { a.muestra = true; a.mano = nombreMano(evaluar([...a.cartas, ...this.comunes])); } else a.mano = null;
      if (!a.j.bot) { this.ctx.resolver(a.j, a.registrado - a.pila, 0); a.registrado = a.pila; }   // lo que tiene en la mesa queda al día
      a.total = 0; a.ronda = 0;
    }
    this.turno = -1; this.cierra = false; this.apuesta = 0; this.fase = 'fin'; this.reloj(solo ? 4000 : 8000);
  }
  limpiar() {
    this.fase = 'espera'; this.comunes = []; this.resultado = null; this.limite = 0;
    this.asientos.forEach((a, i) => { if (!a) return; Object.assign(a, { cartas: [], retirado: true, muestra: false, hizo: '', gano: 0 }); if (a.seVa || (a.j.bot && a.pila < this.ciega * 4)) this.sacar(i); });
    this.sucia = true;
  }
  acomodarBots() {   // la casa completa la mesa para que siempre haya partida, y deja lugar a la gente
    const gente = this.asientos.filter(a => a && !a.j.bot).length, bots = this.asientos.map((a, i) => a?.j.bot ? i : -1).filter(i => i >= 0), quiero = gente ? Math.max(0, this.bots - (gente - 1)) : 0;
    while (bots.length > quiero) this.sacar(bots.pop());
    for (let n = bots.length; n < quiero; n++) { const libres = this.asientos.map((a, i) => a ? -1 : i).filter(i => i >= 0); if (libres.length < 2) break; const usados = this.asientos.map(a => a?.j.nombre); this.sentar({ id: `casa-${this.id}-${++this.nBot}`, bot: true, nombre: CASA.find(x => !usados.includes(x)) || 'Casa' }, libres[this.ctx.azar(libres.length)], this.minCompra * 2); }
  }
  tic() {
    const t = this.ctx.ahora();
    if (this.fase === 'espera') {
      if (!this.limite) { this.acomodarBots(); if (this.asientos.filter(a => a && a.pila > 0).length >= 2 && this.asientos.some(a => a && !a.j.bot && a.pila > 0)) this.reloj(3000); return; }
      if (this.vencio()) { this.limite = 0; this.empezar(); } return;
    }
    if (this.fase === 'fin') { if (this.vencio()) this.limpiar(); return; }
    if (this.cierra) { if (this.vencio()) this.calle(); return; }
    const a = this.asientos[this.turno]; if (!a) return;
    if (a.j.bot) { if (t >= this.piensa) { const m = this.pensar(a); if (this.accion(a.j, m)) this.accion(a.j, this.apuesta > a.ronda ? { a: 'retirarse' } : { a: 'pasar' }); } }
    else if (this.vencio()) { a.fallas = (a.fallas || 0) + 1; if (a.fallas > 2) a.seVa = true; this.accion(a.j, this.apuesta > a.ronda ? { a: 'retirarse' } : { a: 'pasar' }); }
  }
  pensar(a) {   // solo mira sus cartas y las de la mesa, como cualquier jugador
    const az = this.ctx.azar, debe = this.apuesta - a.ronda, rivales = this.activos().length - 1, fuera = new Set([...a.cartas, ...this.comunes]), resto = mazo(1).filter(c => !fuera.has(c)); let g = 0; const N = 120;
    for (let k = 0; k < N; k++) {
      const n = 5 - this.comunes.length + rivales * 2; for (let i = 0; i < n; i++) { const r = i + az(resto.length - i); [resto[i], resto[r]] = [resto[r], resto[i]]; }
      const com = [...this.comunes, ...resto.slice(0, 5 - this.comunes.length)], yo = evaluar([...a.cartas, ...com]); let p = 5 - this.comunes.length, mejor = 1;
      for (let r = 0; r < rivales; r++, p += 2) { const v = evaluar([resto[p], resto[p + 1], ...com]); if (v > yo) { mejor = 0; break; } if (v === yo) mejor = 0.5; } g += mejor;
    }
    const f = g / N, justo = debe / (this.bote + debe || 1), dado = az(100) / 100, bueno = f * (rivales + 1);
    if (bueno > 1.7 && dado < 0.65 || (dado < 0.06 && debe === 0)) { const hasta = this.apuesta + Math.max(this.subida, Math.floor(this.bote * (0.45 + dado * 0.4))); return hasta >= a.ronda + a.pila ? { a: bueno > 2 ? 'allin' : 'igualar' } : { a: 'subir', hasta }; }
    if (debe <= 0) return { a: 'pasar' };
    return f > justo * 1.05 + 0.03 || (debe <= this.ciega * 2 && dado < 0.6) ? { a: 'igualar' } : { a: 'retirarse' };
  }
  vista(j) {
    const yo = this.lugarDe(j), a = this.asientos[yo], miTurno = yo >= 0 && this.turno === yo;
    return {
      ...this.base(), ciega: this.ciega, minCompra: this.minCompra, maxCompra: this.maxCompra, boton: this.boton, turno: this.turno, comunes: this.comunes, bote: this.bote, apuesta: this.apuesta, resultado: this.resultado,
      opciones: miTurno ? { debe: Math.min(a.pila, Math.max(0, this.apuesta - a.ronda)), min: Math.min(this.apuesta + this.subida, a.ronda + a.pila), max: a.ronda + a.pila, subir: a.ronda + a.pila > this.apuesta && !(a.actuo && !this.reabre(a)) } : null,
      asientos: this.asientos.map((s, i) => s && { id: s.j.id, bot: !!s.j.bot, nombre: s.j.nombre, pila: s.pila, ronda: s.ronda, enMano: s.cartas.length > 0, retirado: s.retirado, allin: s.allin, hizo: s.hizo, gano: s.gano || 0, mano: s.muestra ? s.mano : null, cartas: s.cartas.map(c => i === yo || s.muestra ? c : -1) }),
      miMano: a?.cartas.length && this.comunes.length >= 3 ? nombreMano(evaluar([...a.cartas, ...this.comunes])) : null,
    };
  }
}
