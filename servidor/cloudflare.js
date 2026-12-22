// Servidor en línea: un solo objeto guarda las cuentas (SQLite) y lleva todas las salas. Pensado para el plan gratuito.
import { DurableObject } from 'cloudflare:workers';
import { Casino } from '../docs/comun/nucleo.js';
import { almacenSQL } from './almacen.js';
import { canciones } from './canciones.js';

const ORIGENES = [/^https:\/\/elpugsito77\.github\.io$/, /^https?:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/], MAX_CONEXIONES = 200;

export class CasinoDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const sql = ctx.storage.sql;
    this.casino = new Casino({ almacen: almacenSQL((q, ...v) => sql.exec(q, ...v).toArray()) });
  }
  async fetch() {
    if (this.casino.conectados.size >= MAX_CONEXIONES) return new Response('Lleno', { status: 503 });
    const [cliente, ws] = Object.values(new WebSocketPair()); ws.accept();
    const con = { enviar: x => { try { ws.send(x); } catch { } }, cerrar: () => { try { ws.close(1000, 'otra sesión'); } catch { } } }; this.casino.conectar(con);
    const fin = () => { this.casino.desconectar(con); this.casino.guardarYa(); };
    ws.addEventListener('message', e => { this.casino.recibir(con, e.data).catch(err => console.error(err)); }); ws.addEventListener('close', fin); ws.addEventListener('error', fin);
    this.reloj ??= setInterval(() => {
      try { this.casino.tic(); } catch (e) { console.error(e); }
      if (!this.casino.conectados.size && !this.casino.jugadores.size) { this.casino.guardarYa(); clearInterval(this.reloj); this.reloj = null; }   // sin gente, se duerme y no gasta
    }, 100);
    return new Response(null, { status: 101, webSocket: cliente });
  }
}
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), o = req.headers.get('Origin') || '';
    if (req.method === 'GET' && u.pathname.startsWith('/canciones/')) {
      if (!ORIGENES.some(r => r.test(o))) return new Response('Origen no permitido', { status: 403 });
      const llave = new Request(u.origin + u.pathname), guardada = await caches.default.match(llave); let texto = guardada && await guardada.text();
      if (!texto) { const l = await canciones(u.pathname).catch(() => null); if (!l) return new Response('[]', { status: 404, headers: { 'Access-Control-Allow-Origin': o } }); texto = JSON.stringify(l); if (l.length) ctx.waitUntil(caches.default.put(llave, new Response(texto, { headers: { 'Cache-Control': 'max-age=3600' } }))); }
      return new Response(texto, { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': o, Vary: 'Origin' } });
    }
    if (u.pathname !== '/ws') return new Response('Aurum Lounge VR', { status: u.pathname === '/' ? 200 : 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Se esperaba WebSocket', { status: 426 });
    if (!ORIGENES.some(r => r.test(o))) return new Response('Origen no permitido', { status: 403 });
    return env.CASINO.get(env.CASINO.idFromName('aurum')).fetch(req);
  },
};
