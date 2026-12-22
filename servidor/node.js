// Servidor para probar en la compu: sirve la página y las salas en http://localhost:8787  (node servidor/node.js [puerto])
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { mkdirSync } from 'node:fs'; import { extname, join, normalize, sep } from 'node:path'; import { fileURLToPath } from 'node:url'; import { DatabaseSync } from 'node:sqlite';
import { WebSocketServer } from 'ws';
import { Casino } from '../docs/comun/nucleo.js'; import { almacenSQL } from './almacen.js';
const raiz = fileURLToPath(new URL('../docs', import.meta.url)), puerto = +process.argv[2] || +process.env.PORT || 8787, datos = process.env.DATOS || fileURLToPath(new URL('../datos', import.meta.url));
let ruta = ':memory:'; if (datos !== 'memoria') { mkdirSync(datos, { recursive: true }); ruta = join(datos, 'casino.db'); }
const db = new DatabaseSync(ruta), casino = new Casino({ almacen: almacenSQL((q, ...v) => /^SELECT/.test(q) ? db.prepare(q).all(...v) : (db.prepare(q).run(...v), [])) });
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const http = createServer(async (q, r) => {
  try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = normalize(join(raiz, p.endsWith('/') ? p + 'index.html' : p)); if (!f.startsWith(raiz + sep)) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end('No encontrado'); }
});
new WebSocketServer({ server: http, path: '/ws', maxPayload: 32768 }).on('connection', ws => { const con = { enviar: x => ws.readyState === 1 && ws.send(x), cerrar: () => ws.close() }; casino.conectar(con); ws.on('message', d => casino.recibir(con, d.toString()).catch(console.error)); ws.on('close', () => casino.desconectar(con)); ws.on('error', () => { }); });
setInterval(() => casino.tic(), 100); http.listen(puerto, '127.0.0.1', () => console.log(`Aurum Lounge en http://localhost:${puerto}`));
