// La conexión con el casino. Jugando solo, el mismo casino corre aquí en tu navegador y guarda en este aparato.
import { Casino } from '../comun/nucleo.js';
import { J } from './j.js';
const PUBLICO = '';   // dirección del servidor en línea; vacía = la página solo ofrece jugar sin conexión
export const SERVIDOR = ['localhost', '127.0.0.1'].includes(location.hostname) ? localStorage.aurum_servidor || `ws://${location.host}/ws` : PUBLICO;
class Almacen { constructor() { try { this.p = JSON.parse(localStorage.aurum_solo || '{}'); } catch { this.p = {}; } } porId(i) { return this.p[i]; } porHuella(h) { return Object.values(this.p).find(x => x.huella === h); } porCodigo(c) { return Object.values(this.p).find(x => x.codigo === c); } guardar(p) { this.p[p.id] = p; localStorage.aurum_solo = JSON.stringify(this.p); } }
export class Red {
  constructor() { this.f = {}; this.dif = 0; this.listo = false; }
  al(t, f) { (this.f[t] ??= []).push(f); return this; }
  _llega(x) { let m; try { m = JSON.parse(x); } catch { return; } if (m.t === 'hora') { const v = performance.now() - m.c; if (v < (this.mejor ?? 1e9) + 40) { this.mejor = Math.min(v, this.mejor ?? 1e9); this.dif = m.s + v / 2 - Date.now(); } return; } if (m.t === 'bienvenido') { this.listo = true; J.id = m.id; if (m.llave) localStorage[this.clave] = m.llave; } if (m.t === 'sala') { this.dif = m.hora - Date.now(); this.sala = m.codigo; } for (const f of this.f[m.t] || []) f(m); }
  enviar(o) { if (o.t === 'golpe' && !o.n && !o.propio && J.poder?.traje) return J.poder.aguanta(); const s = JSON.stringify(o); if (this.solo) this.casino.recibir(this.con, s); else if (this.ws?.readyState === 1) this.ws.send(s); }
  hora() { return Date.now() + this.dif; }
  hola() { this.enviar({ t: 'hola', nombre: this.nombre, llave: localStorage[this.clave], aspecto: J.aspecto0 }); }
  jugarSolo(nombre) { this.cerrar(); this.solo = J.solo = true; this.nombre = nombre; this.clave = 'aurum_llave_solo'; this.casino = new Casino({ almacen: new Almacen(), solo: true }); this.con = { enviar: s => queueMicrotask(() => this._llega(s)), cerrar() { } }; this.casino.conectar(this.con); this.reloj = setInterval(() => this.casino.tic(), 100); this.hola(); addEventListener('pagehide', this._g = () => this.casino.guardarYa()); }
  conectar(nombre) {
    this.cerrar(); this.solo = J.solo = false; this.nombre = nombre; this.clave = 'aurum_llave'; this.quiero = true; this.intento = 0;
    return new Promise((ok, mal) => { this._abrir(ok, mal); });
  }
  _abrir(ok, mal) {
    const w = this.ws = new WebSocket(SERVIDOR), t = setTimeout(() => w.close(), 9000); w.onopen = () => { clearTimeout(t); this.intento = 0; this.hola(); ok?.(); ok = mal = null; this.f.estado?.forEach(f => f(true)); this.reloj2 = setInterval(() => this.enviar({ t: 'hora', c: performance.now() }), 15000); this.enviar({ t: 'hora', c: performance.now() }); };
    w.onmessage = e => { if (this.ws === w) this._llega(e.data); }; w.onclose = () => { clearTimeout(t); clearInterval(this.reloj2); if (this.ws !== w) return; this.listo = false; if (mal) { this.quiero = false; mal(new Error('No se pudo conectar')); return; } this.f.estado?.forEach(f => f(false)); if (this.quiero) this.rein = setTimeout(() => this._abrir(), Math.min(15000, 700 * 1.8 ** this.intento++)); };
  }
  cerrar() { this.quiero = false; clearInterval(this.reloj); clearInterval(this.reloj2); clearTimeout(this.rein); const w = this.ws; this.ws = null; w?.close(); if (this.casino) { this.casino.desconectar(this.con); this.casino.guardarYa(); this.casino = null; } if (this._g) removeEventListener('pagehide', this._g); this.solo = false; this.listo = false; this.sala = null; }
}
