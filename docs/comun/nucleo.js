// El corazón del casino: cuentas, salas, amigos, caja y mesas. Es el único que baraja, tira dados y mueve dinero.
// Corre igual en Cloudflare (en línea), en Node (pruebas en la compu) y dentro del navegador (jugar solo).
import { alAzarSeguro, entero } from './azar.js';
import { MesaBlackjack } from './blackjack.js';
import { MesaRuleta } from './ruleta.js';
import { MesaCraps } from './craps.js';
import { MesaPoker } from './poker.js';
import { Tragamonedas } from './tragamonedas.js';
import { articulo, limpiarAspecto, BEBIDAS } from './tienda.js';
import { OBJETOS, CARROS } from './ciudad.js';

export const MAX_SALA = 8, VERSION = 1;
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', COFRE = [500, 750, 1000, 1250, 1500, 2000, 3000];
const CODIGOS = { AURUM: 500, JAZZ: 250, BIENVENIDO: 300 };
const DIA = 86400000, ESPERA_CAIDA = 45000;
const texto = (s, n) => String(s ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
export async function huella(llave) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(llave)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const llaveNueva = () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');

class Sala {
  constructor(casino, codigo, publica) {
    this.casino = casino; this.codigo = codigo; this.publica = publica; this.jugadores = new Map(); this.vacia = 0; this.npcs = new Map(); this.carros = CARROS.map(() => ({ asientos: [null, null], p: null }));
    const ctx = casino.ctx, m = this.mesas = new Map(), p = x => m.set(x.id, x);
    p(new MesaBlackjack(ctx, 'bj1', 'Blackjack 1', { min: 10, max: 500 })); p(new MesaBlackjack(ctx, 'bj2', 'Blackjack 2', { min: 10, max: 500 })); p(new MesaBlackjack(ctx, 'bj3', 'Blackjack Oro', { min: 100, max: 5000 }));
    p(new MesaRuleta(ctx, 'ru1', 'Ruleta 1', { min: 5, max: 500 })); p(new MesaRuleta(ctx, 'ru2', 'Ruleta Oro', { min: 25, max: 2500 }));
    p(new MesaCraps(ctx, 'cr1', 'Craps', { min: 5, max: 500 }));
    p(new MesaPoker(ctx, 'po1', 'Texas 5/10', { ciega: 5 })); p(new MesaPoker(ctx, 'po2', 'Texas 50/100', { ciega: 50 }));
    for (let i = 1; i <= 10; i++) p(new Tragamonedas(ctx, 'tr' + i, 'Tragamonedas ' + i));
  }
  todos(o, menos) { const s = JSON.stringify(o); for (const j of this.jugadores.values()) if (j !== menos) j.con?.enviar(s); }
}

export class Casino {
  // almacen (sincrónico): porId, porHuella, porCodigo, guardar(p)
  constructor({ almacen, azar = alAzarSeguro, ahora = Date.now, solo = false }) {
    Object.assign(this, { almacen, azar, ahora, solo }); this.salas = new Map(); this.conectados = new Map(); this.jugadores = new Map(); this.sucios = new Set(); this.poses = 0; this.guardado = 0;
    this.ctx = {
      azar, ahora: () => this.ahora(),
      cobrar: (j, m) => { const p = j.perfil; if (!entero(m, 1, 1e9) || p.fichas < m) return false; p.fichas -= m; p.enJuego += m; this.cambio(j); return true; },
      resolver: (j, puesto, regresa) => { const p = j.perfil; p.enJuego = Math.max(0, p.enJuego - puesto); p.fichas += regresa; if (regresa > puesto) p.ganado = (p.ganado || 0) + regresa - puesto; this.cambio(j); },
    };
  }
  cambio(j) { j.avisarPerfil = true; this.sucios.add(j.perfil); }
  guardarYa() { for (const p of this.sucios) this.almacen.guardar(p); this.sucios.clear(); }

  // ---------- conexiones ----------
  conectar(con) { this.conectados.set(con, { j: null, fichas: 80, t: this.ahora(), entrando: false }); }   // con: { enviar(texto), cerrar() }
  async recibir(con, crudo) {
    const c = this.conectados.get(con); if (!c) return;
    const t = this.ahora(); c.fichas = Math.min(80, c.fichas + (t - c.t) * 0.04); c.t = t; if (--c.fichas < 0) return;   // freno: 40 mensajes por segundo
    if (typeof crudo !== 'string' || crudo.length > 16384) return;
    let m; try { m = JSON.parse(crudo); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!c.j) { if (m.t === 'hola' && !c.entrando) { c.entrando = true; try { await this.hola(con, c, m); } finally { c.entrando = false; } } return; }
    const f = this['m_' + m.t]; if (typeof m.t !== 'string' || !Object.hasOwn(Casino.prototype, 'm_' + m.t)) return;
    const e = f.call(this, c.j, m); if (typeof e === 'string') this.a(c.j, { t: 'aviso', x: e, malo: true });
  }
  a(j, o) { j.con?.enviar(JSON.stringify(o)); }
  async hola(con, c, m) {
    const nombre = texto(m.nombre, 18) || 'Invitado'; let llave = typeof m.llave === 'string' && /^[0-9a-f]{48}$/.test(m.llave) ? m.llave : null, h = llave && await huella(llave), p = h && this.almacen.porHuella(h), nuevo = false;
    if (!p) {
      nuevo = true; llave = llaveNueva(); h = await huella(llave); let codigo; do codigo = this.codigo(6); while (this.almacen.porCodigo(codigo));
      p = { id: this.codigo(12), huella: h, codigo, nombre, efectivo: 5000, fichas: 1000, enJuego: 0, compras: [], aspecto: limpiarAspecto(m.aspecto, []), amigos: [], solicitudes: [], racha: 0, cofre: 0, canjes: [], ayuda: 0, creado: this.ahora() };
    }
    if (!this.conectados.has(con)) return;   // se fue mientras tanto
    let j = this.jugadores.get(p.id);
    if (j) { if (j.con && j.con !== con) { const vieja = j.con; this.a(j, { t: 'fuera', x: 'Entraste desde otro lugar' }); this.conectados.delete(vieja); vieja.cerrar?.(); } p = j.perfil; }
    else { if (p.enJuego) { p.fichas += p.enJuego; p.enJuego = 0; } j = { id: p.id, perfil: p, sala: null, pose: null, voz: false, activo: this.ahora() }; this.jugadores.set(p.id, j); }   // si el servidor se reinició a media mano, la apuesta regresa
    j.con = con; j.cayo = 0; c.j = j; p.nombre = nombre; j.nombre = nombre; p.visto = this.ahora(); j.pago = this.ahora();
    this.sucios.add(p); this.guardarYa();
    this.a(j, { t: 'bienvenido', v: VERSION, id: p.id, llave: nuevo ? llave : undefined, nuevo, sala: j.sala?.codigo || null });
    this.perfil(j); this.m_amigos(j); this.m_salas(j); this.avisarAmigos(j);
    if (j.sala) this.entrarEn(j, j.sala);
  }
  codigo(n) { let s = ''; while (s.length < n) s += LETRAS[this.azar(LETRAS.length)]; return s; }
  desconectar(con) {
    const c = this.conectados.get(con); this.conectados.delete(con); const j = c?.j; if (!j || j.con !== con) return;
    j.con = null; j.cayo = this.ahora(); j.voz = false; this.sucios.add(j.perfil); this.guardarYa(); if (j.sala) this.gente(j.sala); else this.jugadores.delete(j.id); this.avisarAmigos(j);
  }
  perfil(j) {
    const p = j.perfil; j.avisarPerfil = false;
    this.a(j, { t: 'perfil', p: { id: p.id, codigo: p.codigo, nombre: p.nombre, efectivo: p.efectivo, fichas: p.fichas, enJuego: p.enJuego, compras: p.compras, aspecto: p.aspecto, cofre: Math.floor(this.ahora() / DIA) > Math.floor(p.cofre / DIA), racha: p.racha } });
  }

  // ---------- salas ----------
  m_salas(j) { const l = []; for (const s of this.salas.values()) if (s.publica && s.jugadores.size) l.push({ codigo: s.codigo, gente: s.jugadores.size, max: MAX_SALA }); this.a(j, { t: 'salas', l: l.slice(0, 30), solo: this.solo }); }
  m_entrar(j, m) {
    let s;
    if (m.codigo) {
      const c = texto(m.codigo, 8).toUpperCase(); s = this.salas.get(c);
      if (!s && m.volver && /^[A-Z2-9]{5}$/.test(c)) s = this.nuevaSala(false, c);   // el servidor se reinició: se rehace tu sala
      if (!s) return 'No encontré esa sala. Revisa el código';
    } else if (m.nueva) s = this.nuevaSala(!!m.publica);
    else s = [...this.salas.values()].filter(x => x.publica && x.jugadores.size < MAX_SALA).sort((a, b) => b.jugadores.size - a.jugadores.size)[0] || this.nuevaSala(true);
    if (s !== j.sala && s.jugadores.size >= MAX_SALA) return 'Esa sala está llena';
    if (j.sala && j.sala !== s) this.salir(j); this.entrarEn(j, s);
  }
  nuevaSala(publica, codigo) { if (this.salas.size >= 60) this.limpiarSalas(true); do codigo ??= this.codigo(5); while (this.salas.has(codigo) && (codigo = null, true)); const s = new Sala(this, codigo, publica); this.salas.set(codigo, s); return s; }
  entrarEn(j, s) {
    j.sala = s; s.vacia = 0; s.jugadores.set(j.id, j); j.pose = null;
    this.a(j, { t: 'sala', codigo: s.codigo, publica: s.publica, mesas: [...s.mesas.values()].map(m => m.vista(j)), sitio: this.sitio(j), hora: this.ahora(), carros: s.carros, npcs: [...s.npcs].filter(([, b]) => b.cae || b.sigue || b.mano).map(([n, b]) => ({ n, cae: !!b.cae, sigue: b.sigue, mano: b.mano })) }); this.gente(s); this.avisarAmigos(j);
  }
  sitio(j) { for (const m of j.sala?.mesas.values() || []) { const i = m.lugarDe(j); if (i >= 0 && !m.asientos[i].seVa) return { mesa: m.id, i }; } return null; }
  gente(s) { s.todos({ t: 'gente', l: [...s.jugadores.values()].map(j => ({ id: j.id, nombre: j.nombre, aspecto: j.perfil.aspecto, voz: j.voz, cayo: !!j.cayo, codigo: j.perfil.codigo, bebida: j.bebida ?? null, objeto: j.objeto || null })) }); }
  salir(j) {
    const s = j.sala; if (!s) return; for (const m of s.mesas.values()) if (m.lugarDe(j) >= 0) m.levantar(j);
    this.bajar(j); for (const [n, b] of s.npcs) if (b.sigue === j.id || b.mano === j.id) { b.sigue = b.mano = null; s.todos({ t: 'npc', n, sigue: null, mano: null }); }
    s.jugadores.delete(j.id); j.sala = null; j.objeto = null; j.muerto = 0; j.bebida = null; j.pedido = null; j.voz = false; if (!s.jugadores.size) s.vacia = this.ahora(); this.gente(s); this.avisarAmigos(j);
  }
  m_salir(j) { this.salir(j); this.a(j, { t: 'afuera' }); this.m_salas(j); }
  limpiarSalas(ya) { for (const [c, s] of this.salas) if (!s.jugadores.size && (ya || this.ahora() - s.vacia > 60000)) this.salas.delete(c); }

  // ---------- moverse y hablar ----------
  m_pose(j, m) { const p = m.p; if (!j.sala || !Array.isArray(p) || p.length > 48 || !p.every(x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 3000)) return; j.pose = p; j.movio = true; j.activo = this.ahora(); }
  m_voz(j, m) {
    if (!j.sala) return; if (typeof m.si === 'boolean') { j.voz = m.si; this.gente(j.sala); return; }
    const o = j.sala.jugadores.get(m.a); if (o && o !== j && m.d && typeof m.d === 'object') this.a(o, { t: 'voz', de: j.id, d: m.d });
  }
  m_gesto(j, m) { if (j.sala && ['brindis', 'aplauso'].includes(m.g)) j.sala.todos({ t: 'gesto', id: j.id, g: m.g }, j); }

  // ---------- mesas ----------
  m_sentar(j, m) {
    const mesa = j.sala?.mesas.get(m.mesa); if (!mesa) return 'No existe esa mesa'; if (mesa.lugarDe(j) >= 0) return this.sitio(j)?.mesa === mesa.id ? undefined : 'Espera a que termine tu ronda anterior';
    const s = this.sitio(j); if (s) j.sala.mesas.get(s.mesa).levantar(j);
    if (m.compra !== undefined && !Number.isSafeInteger(m.compra)) return 'Cantidad inválida';
    const e = mesa.sentar(j, m.i, m.compra); this.a(j, { t: 'sitio', s: this.sitio(j) }); return e || undefined;
  }
  m_levantar(j) { const s = this.sitio(j); if (s) j.sala.mesas.get(s.mesa).levantar(j); this.a(j, { t: 'sitio', s: null }); }
  m_mesa(j, m) { const s = this.sitio(j); if (!s) return 'Primero siéntate en una mesa'; return j.sala.mesas.get(s.mesa).accion(j, m) || undefined; }

  // ---------- ciudad: objetos, disparos, bots y carros ----------
  // Cada bot tiene vida, puede seguir a alguien o estar agarrado. Cómo cae y qué dice lo dibuja cada quien.
  npc(s, n) { if (typeof n !== 'string' || !/^[a-z]{2,10}[0-9]{0,3}$/.test(n)) return null; let b = s.npcs.get(n); if (!b) { if (s.npcs.size >= 400) return null; s.npcs.set(n, b = { vida: 100, cae: 0, sigue: null, mano: null }); } return b; }
  m_objeto(j, m) { if (!j.sala || !(m.o === null || Object.hasOwn(OBJETOS, m.o))) return; j.objeto = m.o; if (m.o && OBJETOS[m.o].dano) j.armado = this.ahora(); j.sala.todos({ t: 'objeto', id: j.id, o: m.o }, j); }
  m_disparo(j, m) {
    const s = j.sala, a = j.objeto && OBJETOS[j.objeto], t = this.ahora(), v3 = v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isFinite(x) && Math.abs(x) < 3000); if (!s || !a?.dano || j.muerto || !v3(m.o) || !v3(m.d) || !v3(m.p)) return;
    if (t < (j.sigTiro || 0)) return; j.sigTiro = t + a.cada * 0.7; j.armado = t; const o = { t: 'disparo', id: j.id, a: j.objeto, o: m.o, d: m.d, p: m.p }, pieza = Number.isInteger(m.k) && m.k >= 0 && m.k < 6 ? m.k : 1, dano = a.dano * (pieza === 0 ? 2.5 : 1);
    if (m.n) { const b = this.npc(s, m.n); if (b && !b.cae) { if (pieza === 0 || m.c === true) b.vida -= a.dano * 2.5; Object.assign(o, { n: m.n, k: pieza }); if (b.vida <= 0) { this.tumbar(s, m.n, b); o.cae = true; } } }
    else if (typeof m.j === 'string') { const q = s.jugadores.get(m.j); if (q && q !== j && !q.muerto && t - (q.armado || -1e9) < 60000) { q.vida = (q.vida ?? 100) - dano; q.golpe = t; Object.assign(o, { j: q.id, k: pieza }); this.a(q, { t: 'vida', v: Math.max(0, q.vida) }); if (q.vida <= 0) { this.muere(q, m.d.map(x => x * 4)); o.cae = true; } } }   // solo se le puede tirar a quien también anda armado
    s.todos(o, j);if (o.cae) this.a(j, { ...o, mio: true });
  }
  tumbar(s, n, b) { b.vida = 0; b.cae = 1e15; b.mano = null; b.sigue = null; }
  muere(j, v) { if (j.muerto) return; j.muerto = this.ahora() + 5000; if (j.sala) j.sala.todos({ t: 'muerte', id: j.id, v }); }
  m_golpe(j, m) {   // un carro, una caída o un aventón: { n: bot } o a ti mismo
    const s = j.sala; if (!s) return; const v = Array.isArray(m.v) && m.v.length === 3 && m.v.every(x => Number.isFinite(x)) ? m.v.map(x => Math.max(-25, Math.min(25, x))) : [0, 3, 0];
    if (!m.n) { if (!j.muerto) this.muere(j, v); return; } const b = this.npc(s, m.n); if (!b || b.cae) return; this.tumbar(s, m.n, b); s.todos({ t: 'npc', n: m.n, cae: true, v });
  }
  m_bot(j, m) {
    const s = j.sala, b = s && this.npc(s, m.n); if (!b || b.cae) return;
    if (m.op === 'agarrar') { if (b.mano && b.mano !== j.id) return 'Ya lo tiene otra persona'; b.mano = j.id; b.sigue = null; } else if (m.op === 'soltar') { if (b.mano !== j.id) return; b.mano = null; }
    else if (m.op === 'sigue') { if (b.sigue && b.sigue !== j.id && s.jugadores.has(b.sigue)) return 'Ya anda con otra persona'; b.sigue = j.id; } else if (m.op === 'deja') { if (b.sigue === j.id) b.sigue = null; } else return;
    s.todos({ t: 'npc', n: m.n, sigue: b.sigue, mano: b.mano, de: j.id });
  }
  m_npcs(j) { const s = j.sala; if (!s) return; s.npcs.clear(); s.todos({ t: 'npcs' }); }   // los caídos se quedan hasta que alguien los reinicia
  m_subir(j, m) {
    const c = j.sala?.carros[m.c]; if (!c || ![0, 1].includes(m.i)) return; if (c.asientos[m.i] && c.asientos[m.i] !== j.id) return 'Ese asiento está ocupado'; this.bajar(j, true); c.asientos[m.i] = j.id; this.carro(j.sala, m.c);
  }
  m_bajar(j) { this.bajar(j); }
  bajar(j, callado) { j.sala?.carros.forEach((c, k) => { const i = c.asientos.indexOf(j.id); if (i >= 0) { c.asientos[i] = null; if (i === 0 && c.p) c.p = [...c.p.slice(0, 3), 0]; if (!callado) this.carro(j.sala, k); } }); }
  carro(s, k) { s.todos({ t: 'carro', c: k, ...s.carros[k] }); }
  m_manejar(j, m) { const s = j.sala; if (!s) return; const k = s.carros.findIndex(c => c.asientos[0] === j.id); if (k < 0 || !Array.isArray(m.p) || m.p.length !== 4 || !m.p.every(x => Number.isFinite(x) && Math.abs(x) < 3000)) return; s.carros[k].p = m.p; s.todos({ t: 'carro', c: k, ...s.carros[k] }, j); }
  m_hora(j, m) { this.a(j, { t: 'hora', c: m.c, s: this.ahora() }); }

  // ---------- caja, cofre, tienda y barra ----------
  m_caja(j, m) {
    const p = j.perfil, n = m.monto; if (!entero(n, 1, 1e9)) return 'Cantidad inválida';
    if (m.op === 'fichas') { if (p.efectivo < n) return 'No tienes tanto efectivo'; p.efectivo -= n; p.fichas += n; }
    else if (m.op === 'efectivo') { if (p.fichas < n) return 'No tienes tantas fichas'; p.fichas -= n; p.efectivo += n; } else return;
    this.cambio(j); this.a(j, { t: 'aviso', x: m.op === 'fichas' ? `Cambiaste $${n} por fichas` : `Cobraste $${n} en efectivo`, s: 'caja' });
  }
  m_ayuda(j) {
    const p = j.perfil; if (p.efectivo + p.fichas + p.enJuego >= 200) return 'La casa invita cuando te quedan menos de 200'; const f = 60000 - (this.ahora() - p.ayuda); if (f > 0) return `Espera ${Math.ceil(f / 1000)} segundos`;
    p.ayuda = this.ahora(); p.efectivo += 1500; this.cambio(j); this.a(j, { t: 'aviso', x: 'La casa te invita $1500', s: 'caja' });
  }
  m_cofre(j) {
    const p = j.perfil, hoy = Math.floor(this.ahora() / DIA), u = Math.floor(p.cofre / DIA); if (hoy <= u) return 'Ya abriste el cofre de hoy. Vuelve mañana';
    p.racha = hoy === u + 1 ? p.racha % 7 + 1 : 1; p.cofre = this.ahora(); const n = COFRE[p.racha - 1]; p.efectivo += n; this.cambio(j); this.a(j, { t: 'aviso', x: `Cofre del día ${p.racha}: $${n}`, s: 'premio' });
  }
  m_canje(j, m) { const p = j.perfil, c = texto(m.codigo, 20).toUpperCase(); if (!Object.hasOwn(CODIGOS, c)) return 'Ese código no existe'; if (p.canjes.includes(c)) return 'Ya usaste ese código'; p.canjes.push(c); p.efectivo += CODIGOS[c]; this.cambio(j); this.a(j, { t: 'aviso', x: `Código canjeado: $${CODIGOS[c]}`, s: 'premio' }); }
  m_comprar(j, m) {
    const p = j.perfil, x = articulo(m.id); if (!x) return 'Eso no está en la tienda'; if (p.compras.includes(x.id)) return 'Ya lo tienes'; if (p.efectivo < x.precio) return `Te faltan $${x.precio - p.efectivo} en efectivo`;
    p.efectivo -= x.precio; p.compras.push(x.id); p.aspecto = limpiarAspecto({ ...p.aspecto, puesto: { ...p.aspecto.puesto, [x.lugar]: x.id } }, p.compras); this.cambio(j); this.a(j, { t: 'aviso', x: `Compraste: ${x.nombre}`, s: 'caja' }); if (j.sala) this.gente(j.sala);
  }
  m_aspecto(j, m) { j.perfil.aspecto = limpiarAspecto(m.a, j.perfil.compras); this.cambio(j); if (j.sala) this.gente(j.sala); }
  m_pedir(j, m) {
    if (!j.sala || !Number.isInteger(m.b) || !BEBIDAS[m.b]) return; if (j.pedido) return 'Tu bebida ya viene en camino';
    j.pedido = { b: m.b, listo: this.ahora() + (m.barra ? 3500 : 9000) }; j.sala.todos({ t: 'pedido', id: j.id, b: m.b, barra: !!m.barra, ms: m.barra ? 3500 : 9000 });
  }
  m_dejar(j) { j.bebida = null; if (j.sala) this.gente(j.sala); }

  // ---------- amigos ----------
  ver(id) { return this.jugadores.get(id)?.perfil || this.almacen.porId(id); }
  m_amigos(j) {
    const f = id => { const p = this.ver(id), v = this.jugadores.get(id); return p && { id, nombre: p.nombre, codigo: p.codigo, enLinea: !!v?.con, sala: v?.con && v.sala ? v.sala.codigo : null }; };
    this.a(j, { t: 'amigos', l: j.perfil.amigos.map(f).filter(Boolean), pide: j.perfil.solicitudes.map(f).filter(Boolean).map(({ id, nombre }) => ({ id, nombre })) });
  }
  avisarAmigos(j) { for (const id of j.perfil.amigos) { const o = this.jugadores.get(id); if (o?.con) this.m_amigos(o); } }
  m_amigo(j, m) {
    const p = j.perfil, o = m.codigo ? this.almacen.porCodigo(texto(m.codigo, 6).toUpperCase()) : typeof m.id === 'string' ? this.ver(m.id) : null; if (!o) return 'No encontré a esa persona'; if (o.id === p.id) return 'Ese eres tú';
    const q = this.ver(o.id), vivo = this.jugadores.get(o.id), sin = (l, id) => { const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); return i >= 0; };
    if (m.op === 'pedir' || m.op === 'aceptar') {
      if (p.amigos.includes(q.id)) return 'Ya son amigos'; if (p.amigos.length >= 100 || q.amigos.length >= 100) return 'La lista de amigos está llena';
      if (sin(p.solicitudes, q.id)) { p.amigos.push(q.id); q.amigos.push(p.id); sin(q.solicitudes, p.id); this.a(j, { t: 'aviso', x: `Ahora ${q.nombre} y tú son amigos` }); if (vivo) this.a(vivo, { t: 'aviso', x: `${p.nombre} aceptó tu solicitud` }); }
      else if (m.op === 'aceptar') return 'Esa solicitud ya no está'; else { if (q.solicitudes.includes(p.id)) return 'Ya le mandaste solicitud'; if (q.solicitudes.length >= 50) return 'Tiene demasiadas solicitudes'; q.solicitudes.push(p.id); this.a(j, { t: 'aviso', x: `Solicitud enviada a ${q.nombre}` }); if (vivo) this.a(vivo, { t: 'aviso', x: `${p.nombre} quiere ser tu amigo` }); }
    } else if (m.op === 'quitar') { sin(p.amigos, q.id); sin(q.amigos, p.id); } else if (m.op === 'rechazar') sin(p.solicitudes, q.id);
    else if (m.op === 'invitar') { if (!p.amigos.includes(q.id) || !vivo?.con || !j.sala) return 'No está en línea'; this.a(vivo, { t: 'invita', de: p.nombre, sala: j.sala.codigo }); return; } else return;
    this.sucios.add(p); this.sucios.add(q); this.guardarYa(); this.m_amigos(j); if (vivo) this.m_amigos(vivo);
  }

  // ---------- reloj (cada 100 ms) ----------
  tic() {
    const t = this.ahora();
    for (const j of [...this.jugadores.values()]) {
      if (j.cayo && t - j.cayo > ESPERA_CAIDA) { if (j.sala) this.salir(j); this.jugadores.delete(j.id); this.sucios.add(j.perfil); continue; }
      if (j.pedido && t >= j.pedido.listo) { j.bebida = j.pedido.b; j.pedido = null; if (j.sala) { j.sala.todos({ t: 'servido', id: j.id, b: j.bebida }); this.gente(j.sala); } }
      if (j.muerto && t >= j.muerto) { j.muerto = 0; j.vida = 100; j.sala?.todos({ t: 'revive', id: j.id }); this.a(j, { t: 'vida', v: 100 }); } else if (j.vida < 100 && t - j.golpe > 6000) { j.vida = 100; this.a(j, { t: 'vida', v: 100 }); }
      if (j.con && t - j.pago > 300000) { j.pago = t; if (t - j.activo < 300000) { j.perfil.efectivo += 250; this.cambio(j); this.a(j, { t: 'aviso', x: 'Por estar en Aurum: $250', s: 'caja' }); } }
    }
    for (const s of this.salas.values()) {
      if (!s.jugadores.size) { for (const m of s.mesas.values()) if (m.asientos.some(a => a && !a.j.bot)) m.tic(); continue; }
      for (const m of s.mesas.values()) { m.tic(); if (m.sucia) { m.sucia = false; if (m.tipo === 'poker') for (const j of s.jugadores.values()) this.a(j, { t: 'mesa', m: m.vista(j) }); else if (m.tipo === 'blackjack') { for (const j of s.jugadores.values()) this.a(j, { t: 'mesa', m: m.vista(j) }); } else s.todos({ t: 'mesa', m: m.vista() }); } }
      for (const [n, b] of s.npcs) if (b.cae && t >= b.cae) { b.cae = 0; b.vida = 100; s.todos({ t: 'npc', n, revive: true }); } else if (!b.cae && b.vida < 100 && !b.sigue && !b.mano && Math.random() < 0.002) b.vida = 100;
      const p = {}; let hay = false; for (const j of s.jugadores.values()) if (j.movio) { p[j.id] = j.pose; j.movio = false; hay = true; } if (hay && s.jugadores.size > 1) s.todos({ t: 'poses', p });
    }
    for (const j of this.jugadores.values()) if (j.avisarPerfil && j.con) this.perfil(j);
    if (t - this.guardado > 3000) { this.guardado = t; this.guardarYa(); this.limpiarSalas(); }
  }
}
