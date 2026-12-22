import test from 'node:test'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite';
import { Casino } from '../docs/comun/nucleo.js'; import { almacenSQL } from '../servidor/almacen.js'; import { azarFijo } from '../docs/comun/azar.js';
const base = db => almacenSQL((q, ...v) => /^SELECT/.test(q) ? db.prepare(q).all(...v) : (db.prepare(q).run(...v), []));
function mundo(db = new DatabaseSync(':memory:')) { const m = { t: Date.UTC(2026, 11, 21, 12) }; m.db = db; m.c = new Casino({ almacen: base(db), ahora: () => m.t, azar: azarFijo(5) }); m.pasa = ms => { for (let i = 0; i < ms; i += 100) { m.t += 100; m.c.tic(); } }; return m; }
async function cliente(m, nombre, llave) { const x = { r: [], m }; x.con = { enviar: s => x.r.push(JSON.parse(s)), cerrar: () => { x.cerrado = true; } }; m.c.conectar(x.con); x.di = o => { m.t += 30; return m.c.recibir(x.con, JSON.stringify(o)); }; x.u = t => x.r.findLast(o => o.t === t); x.mesa = id => x.r.findLast(o => o.t === 'mesa' && o.m.id === id)?.m; await x.di({ t: 'hola', nombre, llave }); x.llave = x.u('bienvenido').llave || llave; x.id = x.u('bienvenido').id; return x; }

test('dos jugadores entran a la misma sala con código y se ven moverse', async () => {
  const m = mundo(), a = await cliente(m, 'Ana'), b = await cliente(m, 'Beto'); await a.di({ t: 'entrar', nueva: true, publica: false }); const codigo = a.u('sala').codigo; assert.match(codigo, /^[A-Z2-9]{5}$/);
  await b.di({ t: 'entrar', codigo: 'ZZZZZ' }); assert.ok(b.u('aviso').malo); await b.di({ t: 'entrar', codigo: codigo.toLowerCase() }); assert.equal(b.u('gente').l.length, 2); assert.equal(a.u('gente').l.length, 2);
  await a.di({ t: 'pose', p: [1, 1.6, 2] }); m.pasa(100); assert.deepEqual(b.u('poses').p[a.id], [1, 1.6, 2]); await a.di({ t: 'pose', p: [1, 'x'] }); m.pasa(100); assert.deepEqual(b.u('poses').p[a.id], [1, 1.6, 2]);
  assert.equal((await cliente(m, 'C')).u('salas').l.length, 0, 'la sala privada no sale en la lista'); assert.ok(!JSON.stringify(b.r).includes(a.llave), 'la llave de otro nunca se manda');
});
test('juegan en la misma mesa y las cartas tapadas de Texas no llegan a los demás', async () => {
  const m = mundo(), a = await cliente(m, 'Ana'), b = await cliente(m, 'Beto'), c = await cliente(m, 'Caro'); for (const x of [a, b, c]) { await x.di({ t: 'entrar' }); await x.di({ t: 'caja', op: 'fichas', monto: 4000 }); } assert.equal(a.u('sala').codigo, c.u('sala').codigo);
  await a.di({ t: 'sentar', mesa: 'po1', i: 0, compra: 400 }); await b.di({ t: 'sentar', mesa: 'po1', i: 1, compra: 400 }); await c.di({ t: 'sentar', mesa: 'bj1', i: 0 }); for (const x of [a, b, c]) x.r.length = 0; let manos = 0, ultima = 0;
  for (let k = 0; k < 4000 && manos < 12; k++) { m.pasa(300); const v = a.mesa('po1'); if (!v) continue; if (v.ronda !== ultima) { ultima = v.ronda; manos++; } const quien = v.asientos[v.turno]?.id; for (const x of [a, b]) if (quien === x.id) await x.di({ t: 'mesa', a: 'igualar' }); }
  assert.ok(manos >= 12); for (const [x, yo] of [[a, 0], [b, 1], [c, -1]]) for (const o of x.r) if (o.t === 'mesa' && o.m.tipo === 'poker') o.m.asientos.forEach((s, i) => { if (s && i !== yo && s.cartas.some(q => q >= 0)) assert.ok(o.m.fase === 'fin' || o.m.asientos.filter(z => z?.enMano && !z.retirado && !z.allin).length < 2, 'carta tapada filtrada en ' + o.m.fase); });
  assert.ok(!JSON.stringify(a.r).includes('"maz"'));
});
test('si alguien se cae conserva su lugar 45 segundos; luego se retira y recupera lo suyo', async () => {
  const m = mundo(), a = await cliente(m, 'Ana'), b = await cliente(m, 'Beto'); await a.di({ t: 'entrar' }); await b.di({ t: 'entrar' }); await a.di({ t: 'sentar', mesa: 'ru1', i: 0 }); await a.di({ t: 'mesa', a: 'apostar', clave: 'rojo', monto: 100 }); m.pasa(200); assert.equal(a.u('perfil').p.fichas, 900);
  m.c.desconectar(a.con); m.pasa(1000); assert.ok(b.u('gente').l.find(x => x.id === a.id).cayo); const a2 = await cliente(m, 'Ana', a.llave); assert.equal(a2.id, a.id); assert.deepEqual(a2.u('sala').sitio, { mesa: 'ru1', i: 0 });
  m.c.desconectar(a2.con); m.pasa(60000); assert.equal(b.u('gente').l.length, 1); const a3 = await cliente(m, 'Ana', a.llave), p = a3.u('perfil').p; assert.equal(p.enJuego, 0); assert.ok([900, 1100].includes(p.fichas)); assert.equal(a3.u('bienvenido').sala, null);
});
test('si el servidor se reinicia a media ronda, la apuesta regresa y la sala se rehace', async () => {
  const m = mundo(), a = await cliente(m, 'Ana'); await a.di({ t: 'entrar', nueva: true }); const cod = a.u('sala').codigo; await a.di({ t: 'sentar', mesa: 'bj1', i: 2 }); await a.di({ t: 'mesa', a: 'apostar', monto: 300 }); m.pasa(4000);
  const n = mundo(m.db), b = await cliente(n, 'Ana', a.llave); assert.equal(b.id, a.id); assert.equal(b.u('perfil').p.fichas, 1000); assert.equal(b.u('perfil').p.enJuego, 0); await b.di({ t: 'entrar', codigo: cod, volver: true }); assert.equal(b.u('sala').codigo, cod);
});
test('caja, tienda, cofre y códigos solo mueven lo que existe', async () => {
  const m = mundo(), a = await cliente(m, 'Ana'), p = () => { m.pasa(100); return a.u('perfil').p; };
  for (const monto of [-5, 0, 1.5, 1e12, '100', null]) await a.di({ t: 'caja', op: 'fichas', monto }); assert.deepEqual([p().efectivo, p().fichas], [5000, 1000]); await a.di({ t: 'caja', op: 'fichas', monto: 2000 }); await a.di({ t: 'caja', op: 'efectivo', monto: 500 }); assert.deepEqual([p().efectivo, p().fichas], [3500, 2500]);
  await a.di({ t: 'comprar', id: 'corona' }); assert.equal(p().compras.length, 0); await a.di({ t: 'aspecto', a: { puesto: { gorro: 'corona' }, piel: 99 } }); assert.deepEqual(p().aspecto.puesto, {}); await a.di({ t: 'comprar', id: 'fedora' }); assert.equal(p().efectivo, 2600); assert.equal(p().aspecto.puesto.gorro, 'fedora');
  await a.di({ t: 'cofre' }); await a.di({ t: 'cofre' }); assert.equal(p().efectivo, 3100); await a.di({ t: 'canje', codigo: 'aurum' }); await a.di({ t: 'canje', codigo: 'AURUM' }); await a.di({ t: 'canje', codigo: '__proto__' }); assert.equal(p().efectivo, 3600);
  for (const t of ['constructor', '__proto__', 'tic', 'hola', 'toString']) await a.di({ t }); await m.c.recibir(a.con, '{{{'); await m.c.recibir(a.con, 'null'); m.pasa(100);
});
test('amigos: solicitud, aceptar, ver en línea, invitar y unirse', async () => {
  const m = mundo(), a = await cliente(m, 'Ana'), b = await cliente(m, 'Beto'); await a.di({ t: 'amigo', op: 'pedir', codigo: b.u('perfil').p.codigo }); assert.equal(b.u('amigos').pide[0].nombre, 'Ana'); await b.di({ t: 'amigo', op: 'aceptar', id: a.id }); assert.ok(a.u('amigos').l[0].enLinea);
  await b.di({ t: 'entrar', nueva: true }); assert.equal(a.u('amigos').l[0].sala, b.u('sala').codigo); await b.di({ t: 'amigo', op: 'invitar', id: a.id }); assert.equal(a.u('invita').sala, b.u('sala').codigo); m.c.desconectar(b.con); m.pasa(46000); assert.equal(a.u('amigos').l[0].enLinea, false); assert.ok(!('huella' in a.u('amigos').l[0]));
});
test('voz: las señales solo pasan dentro de la sala', async () => {
  const m = mundo(), a = await cliente(m, 'A'), b = await cliente(m, 'B'), c = await cliente(m, 'C'); await a.di({ t: 'entrar' }); await b.di({ t: 'entrar' }); await a.di({ t: 'voz', si: true }); assert.ok(b.u('gente').l.find(x => x.id === a.id).voz); await a.di({ t: 'voz', a: b.id, d: { sdp: 1 } }); assert.deepEqual(b.u('voz'), { t: 'voz', de: a.id, d: { sdp: 1 } }); await c.di({ t: 'voz', a: b.id, d: { x: 1 } }); assert.deepEqual(b.u('voz').d, { sdp: 1 });
});
test('bebidas y ciudad: pedir, tumbar un bot, revive, sigue y carro', async () => {
  const m = mundo(), a = await cliente(m, 'A'), b = await cliente(m, 'B'); await a.di({ t: 'entrar' }); await b.di({ t: 'entrar' }); await a.di({ t: 'pedir', b: 2, barra: true }); m.pasa(4000); assert.equal(b.u('servido').b, 2); assert.equal(b.u('gente').l.find(x => x.id === a.id).bebida, 2);
  const tiro = o => a.di({ t: 'disparo', o: [0, 1, 0], d: [0, 0, -1], p: [0, 1, -5], ...o }); await tiro({ n: 'peaton1' }); assert.ok(!b.u('disparo'), 'sin arma no hay disparo'); await a.di({ t: 'objeto', o: 'pistola' }); for (let i = 0; i < 4; i++) { await tiro({ n: 'peaton1', k: i % 2 ? 1 : 3 }); m.pasa(300); } assert.ok(!b.u('disparo').cae, 'solo la cabeza o el corazón'); for (let i = 0; i < 2; i++) { await tiro({ n: 'peaton1', k: 1, c: true }); m.pasa(300); } assert.ok(b.u('disparo').cae); m.pasa(600000); assert.ok(!b.r.some(o => o.t === 'npc' && o.revive), 'los caídos se quedan'); await a.di({ t: 'npcs' }); assert.ok(b.u('npcs'), 'hasta que alguien los reinicia');
  await tiro({ j: b.id, k: 0 }); assert.ok(!b.u('vida'), 'a quien no anda armado no se le puede hacer daño'); await b.di({ t: 'objeto', o: 'ak' }); for (let i = 0; i < 2; i++) { m.pasa(300); await tiro({ j: b.id, k: 0 }); } assert.ok(a.u('muerte')); m.pasa(5200); assert.ok(a.u('revive')); assert.equal(b.u('vida').v, 100);
  await a.di({ t: 'bot', n: 'amiga1', op: 'sigue' }); assert.equal(b.u('npc').sigue, a.id); await b.di({ t: 'bot', n: 'amiga1', op: 'sigue' }); assert.ok(b.u('aviso').malo); await a.di({ t: 'subir', c: 0, i: 0 }); await b.di({ t: 'subir', c: 0, i: 0 }); await b.di({ t: 'subir', c: 0, i: 1 }); assert.deepEqual(a.u('carro').asientos, [a.id, b.id]); await a.di({ t: 'manejar', p: [12, 1, 0, 5] }); assert.equal(b.u('carro').p[0], 12); m.c.desconectar(a.con); m.pasa(46000); assert.deepEqual(b.u('carro').asientos, [null, b.id]); assert.equal(b.u('npc').sigue, null);
});
test('sala llena, freno de mensajes y sesión abierta en otro lado', async () => {
  const m = mundo(), a = await cliente(m, 'A'); await a.di({ t: 'entrar', nueva: true, publica: true }); const cod = a.u('sala').codigo; for (let i = 0; i < 7; i++) { const x = await cliente(m, 'x' + i); await x.di({ t: 'entrar' }); assert.equal(x.u('sala').codigo, cod); } const z = await cliente(m, 'z'); await z.di({ t: 'entrar', codigo: cod }); assert.ok(z.u('aviso').malo);
  const n = z.r.length; for (let i = 0; i < 500; i++) await m.c.recibir(z.con, '{"t":"salas"}'); assert.ok(z.r.length - n < 100); const a2 = await cliente(m, 'A', a.llave); assert.ok(a.cerrado); assert.equal(a2.u('sala').codigo, cod);
});
