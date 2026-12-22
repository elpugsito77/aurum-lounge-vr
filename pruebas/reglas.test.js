import test from 'node:test'; import assert from 'node:assert/strict';
import { azarFijo, alAzarSeguro, barajar, mazo } from '../docs/comun/azar.js';
import { total, esBlackjack, pagoMano, MesaBlackjack } from '../docs/comun/blackjack.js';
import { APUESTAS, RUEDA, pagoRuleta, MesaRuleta } from '../docs/comun/ruleta.js';
import { resolverTirada, nuevoPunto, MesaCraps } from '../docs/comun/craps.js';
import { evaluar, nombreMano, repartirBotes, MesaPoker } from '../docs/comun/poker.js';
import { RODILLO, PESOS, premio, Tragamonedas } from '../docs/comun/tragamonedas.js';

// Carta por texto: "As" = as de espadas, "Td" = diez de diamantes
const C = s => s.split(' ').map(x => 'A23456789TJQK'.indexOf(x[0]) + 13 * 'shdc'.indexOf(x[1]));
export function banco(seed = 1) {
  const r = { t: 1, casa: 0 }; r.ctx = { azar: azarFijo(seed), ahora: () => r.t, cobrar: (j, m) => { if (!Number.isInteger(m) || m <= 0 || j.fichas < m) return false; j.fichas -= m; j.enJuego += m; return true; }, resolver: (j, p, g) => { assert.ok(Number.isInteger(p) && Number.isInteger(g) && g >= 0); j.enJuego -= p; j.fichas += g; assert.ok(j.enJuego >= 0, 'enJuego negativo'); r.casa += p - g; } };
  r.j = (id, fichas = 10000) => ({ id, nombre: id, fichas, enJuego: 0 }); return r;
}

test('barajar conserva las 52 cartas y el azar cubre todo el rango', () => {
  assert.deepEqual(barajar(mazo(), alAzarSeguro).sort((a, b) => a - b), mazo());
  const v = new Array(6).fill(0); for (let i = 0; i < 60000; i++) v[alAzarSeguro(6)]++; for (const x of v) assert.ok(Math.abs(x - 10000) < 500);
});

// ---------- blackjack ----------
test('blackjack: totales con ases', () => {
  assert.deepEqual(total(C('As Kd')), { t: 21, suave: true }); assert.equal(total(C('As Ad 9h')).t, 21); assert.equal(total(C('As Ad 9h 5c')).t, 16); assert.equal(total(C('Ts 6d 9h')).t, 25);
  assert.ok(esBlackjack(C('Ah Tc'))); assert.ok(!esBlackjack(C('7h 7c 7d')));
});
test('blackjack: pagos', () => {
  const p = (m, c, nat) => pagoMano(C(m), 100, C(c), nat).regresa;
  assert.equal(p('As Kd', 'Ts 9d', true), 250); assert.equal(p('As Kd', 'Ah Kc', true), 100); assert.equal(p('As Kd', 'Ts Td'), 200, '21 tras dividir paga 1 a 1');
  assert.equal(p('Ts 9d', 'Th 8d'), 200); assert.equal(p('Ts 9d', 'Th 9h'), 100); assert.equal(p('Ts 8d', 'Th 9h'), 0); assert.equal(p('Ts 8d 5c', 'Th 6h Tc'), 0, 'si te pasas pierdes aunque la casa se pase'); assert.equal(p('7h 7c 7d', 'As Kd'), 0);
});
function bjCon(cartas, fichas) { const b = banco(), m = new MesaBlackjack(b.ctx, 'x', 'x', { max: 1000 }), j = b.j('a', fichas); m.sentar(j, 0); assert.equal(m.accion(j, { a: 'apostar', monto: 100 }), null); m.zapato = [...new Array(100).fill(5), ...C(cartas).reverse()]; m.accion(j, { a: 'listo' }); m.tic(); return { b, m, j, correr() { for (let i = 0; i < 40 && m.fase !== 'fin'; i++) { b.t += 30000; m.tic(); } } }; }
test('blackjack: dividir, doblar y seguro mueven bien las fichas', () => {
  let x = bjCon('8s Th 8d 7c 3s Ts Tc 5d'); assert.equal(x.m.fase, 'turnos');   // 8-8 contra 10-7
  assert.equal(x.m.accion(x.j, { a: 'dividir' }), null); assert.equal(x.j.fichas, 9800);
  assert.equal(x.m.accion(x.j, { a: 'doblar' }), null); assert.equal(x.j.fichas, 9700);   // 8+3+10 = 21 doblada
  assert.equal(x.m.accion(x.j, { a: 'plantarse' }), null); x.correr();   // 8+10 = 18 contra 17
  assert.equal(x.j.fichas, 10300); assert.equal(x.j.enJuego, 0);
  x = bjCon('9s Ah 9d Kc'); assert.equal(x.m.fase, 'seguro'); assert.equal(x.m.vista(x.j).casa[1], -1, 'la carta tapada no sale del servidor');
  x.m.accion(x.j, { a: 'seguro' }); x.correr(); assert.equal(x.j.fichas, 10000, 'el seguro paga 2 a 1');
  x = bjCon('9s Ah 9d 8c'); x.m.accion(x.j, { a: 'seguro' }); x.b.t += 100; x.m.tic(); x.m.accion(x.j, { a: 'plantarse' }); x.correr(); assert.equal(x.j.fichas, 9850); assert.equal(x.j.enJuego, 0);
  x = bjCon('As 9h Ad 8c 5s Ks'); x.m.accion(x.j, { a: 'dividir' }); assert.ok(x.m.asientos[0].manos.every(h => h.fin), 'ases divididos: una carta'); x.correr(); assert.equal(x.j.fichas, 10000);
});
test('blackjack: 3000 rondas al azar cuadran las fichas y la casa se planta en 17', () => {
  const b = banco(7), m = new MesaBlackjack(b.ctx, 'x', 'x'), js = ['a', 'b', 'c'].map(n => b.j(n, 1e7)); js.forEach((j, i) => m.sentar(j, i)); const az = azarFijo(3); let fines = 0, vista = -1;
  while (fines < 3000) {
    b.t += 1000; for (const j of js) { if (m.fase === 'apuestas') { if (az(2)) m.accion(j, { a: 'apostar', monto: 10 + az(90) }); m.accion(j, { a: 'listo' }); } else m.accion(j, { a: ['pedir', 'plantarse', 'doblar', 'dividir', 'seguro', 'no'][az(6)] }); }
    if (az(300) === 0) { const j = js[az(3)]; m.levantar(j); } for (const j of js) if (m.lugarDe(j) < 0) m.sentar(j, m.asientos.findIndex(a => !a)); m.tic();
    if (m.fase === 'fin' && m.ronda !== vista) { vista = m.ronda; fines++; const t = total(m.casa).t; if (m.asientos.some(a => a?.manos.some(h => total(h.cartas).t <= 21 && !h.natural))) assert.ok(t >= 17); assert.equal(js.reduce((s, j) => s + j.enJuego, 0), 0); }
    assert.equal(js.reduce((s, j) => s + j.fichas + j.enJuego, 0) + b.casa, 3e7);
  }
});

// ---------- ruleta ----------
test('ruleta: rueda completa y ventaja exacta de 1/37 en cada apuesta', () => {
  assert.deepEqual([...RUEDA].sort((a, b) => a - b), Array.from({ length: 37 }, (_, i) => i));
  for (const [c, a] of APUESTAS) { let s = 0; for (let n = 0; n < 37; n++) s += pagoRuleta({ [c]: 1 }, n); assert.equal(s, 36, c); assert.equal(new Set(a.nums).size, a.nums.length); }
  const n = k => [...APUESTAS.values()].filter(a => a.paga === k).length; assert.deepEqual([n(35), n(17), n(11), n(8), n(5)], [37, 60, 14, 23, 11]);
});
test('ruleta: la mesa cobra, paga y devuelve', () => {
  const b = banco(), m = new MesaRuleta(b.ctx, 'x', 'x'), j = b.j('a'), k = b.j('b'); m.sentar(j, 0); m.sentar(k, 1);
  assert.equal(m.accion(j, { a: 'apostar', clave: 'rojo', monto: 100 }), null); m.accion(j, { a: 'apostar', clave: 'n-17', monto: 10 }); assert.ok(m.accion(j, { a: 'apostar', clave: 'n-99', monto: 10 })); assert.ok(m.accion(j, { a: 'apostar', clave: 'rojo', monto: -5 })); assert.ok(m.accion(j, { a: 'apostar', clave: 'rojo', monto: 1.5 }));
  m.accion(k, { a: 'apostar', clave: 'par', monto: 50 }); m.accion(k, { a: 'quitar' }); assert.equal(k.fichas, 10000);
  b.t += 31000; m.tic(); assert.equal(m.fase, 'girando'); assert.ok(m.accion(j, { a: 'apostar', clave: 'rojo', monto: 10 })); m.levantar(j); b.t += 9001; m.tic(); assert.equal(j.enJuego, 0); assert.equal(j.fichas, 9890 + pagoRuleta({ rojo: 100, 'n-17': 10 }, m.numero)); b.t += 6000; m.tic(); assert.equal(m.asientos[0], null);
});

// ---------- craps ----------
test('craps: ventaja exacta de cada apuesta contra los valores conocidos', () => {
  const una = c => { let g = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) g += resolverTirada({ [c]: 1000 }, 0, a, b).regresa; return 1 - g / 36000; };   // apuestas de una tirada
  const cerca = (x, y) => assert.ok(Math.abs(x - y) < 1e-4, `${x} ≠ ${y}`);
  cerca(una('campo'), 1 / 18); cerca(una('siete'), 1 / 6); cerca(una('craps'), 1 / 9); cerca(una('once'), 1 / 9); cerca(una('dos'), 5 / 36); cerca(una('doce'), 5 / 36);
  // valor esperado exacto siguiendo todos los caminos hasta que la apuesta se resuelve
  const valor = (b, punto) => { let fin = 0, sigue = 0; const m = 27720 * 100; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) { const r = resolverTirada(b, punto, x, y), q = Object.keys(r.quedan); fin += r.regresa; if (q.length) { if (punto && JSON.stringify(r.quedan) === JSON.stringify(b)) sigue++; else fin += valor(r.quedan, nuevoPunto(punto, x + y) || punto); } } return fin / (36 - sigue); };
  const M = 27720; cerca(1 - valor({ pase: M }, 0) / M, 7 / 495); cerca(1 - valor({ nopase: M }, 0) / M, 3 / 220); cerca(1 - valor({ ven: M }, 6) / M, 7 / 495); cerca(1 - valor({ noven: M }, 6) / M, 3 / 220);
  for (const [n, p] of [[4, 1 / 11], [6, 1 / 11], [8, 1 / 11], [10, 1 / 9]]) cerca(1 - valor({ ['dura' + n]: M }, 5) / M, n === 4 || n === 10 ? 1 / 9 : p);
  for (const p of [4, 5, 6, 8, 9, 10]) { cerca(valor({ odds: M }, p) / M, 1); cerca(valor({ noodds: M }, p) / M, 1); }   // el respaldo no tiene ventaja
  for (const [n, e] of [[6, 1 / 66], [8, 1 / 66], [5, 0.04], [9, 0.04], [4, 1 / 15], [10, 1 / 15]]) { const k = [4, 10].includes(n) ? 3 : [5, 9].includes(n) ? 4 : 5, pg = M * ({ 6: 7 / 6, 5: 7 / 5, 4: 9 / 5 }[n > 7 ? 14 - n : n]); assert.equal(resolverTirada({ ['num' + n]: M }, n, n - Math.min(6, n - 1), Math.min(6, n - 1)).regresa, Math.round(pg)); cerca((6 - k * pg / M) / (k + 6), e); }
});
test('craps: 30000 tiradas cuadran y los contratos no se retiran', () => {
  const b = banco(5), m = new MesaCraps(b.ctx, 'x', 'x'), js = ['a', 'b', 'c'].map(n => b.j(n, 1e7)), az = azarFijo(9), claves = ['pase', 'nopase', 'ven', 'noven', 'odds', 'noodds', 'campo', 'num6', 'num9', 'dura8', 'siete', 'craps', 'once', 'dos', 'doce']; js.forEach((j, i) => m.sentar(j, i));
  while (m.ronda < 30000) { b.t += 1000; const j = js[az(3)]; for (let i = 0; i < 3; i++) m.accion(js[az(3)], { a: 'apostar', clave: claves[az(claves.length)], monto: 5 + az(50) }); m.accion(js[m.tirador] || j, { a: 'lanzar' }); if (!az(50)) m.accion(j, { a: 'quitar' }); if (!az(200)) m.levantar(j); for (const x of js) if (m.lugarDe(x) < 0) m.sentar(x, m.asientos.findIndex(a => !a)); m.tic(); assert.equal(js.reduce((s, x) => s + x.fichas + x.enJuego, 0) + b.casa, 3e7); for (const x of js) { const a = m.asientos[m.lugarDe(x)]; if (a && !a.seVa) assert.equal(x.enJuego, m.puesto(a)); } }
  const n = banco(), t = new MesaCraps(n.ctx, 'x', 'x'), j = n.j('z'); t.sentar(j, 0); t.accion(j, { a: 'apostar', clave: 'pase', monto: 50 }); t.punto = 6; t.accion(j, { a: 'quitar' }); assert.equal(j.enJuego, 50); t.levantar(j); assert.equal(j.fichas, 9950);
});

// ---------- tragamonedas ----------
test('tragamonedas: retorno exacto entre 93 y 97 %', () => {
  assert.equal(RODILLO.length, PESOS.reduce((a, b) => a + b)); PESOS.forEach((p, s) => assert.equal(RODILLO.filter(x => x === s).length, p));
  let g = 0; for (const a of RODILLO) for (const b of RODILLO) for (const c of RODILLO) g += premio(a, b, c); const r = g / RODILLO.length ** 3; console.log('   retorno', (r * 100).toFixed(2) + ' %'); assert.ok(r > 0.93 && r < 0.97);
  const b = banco(), m = new Tragamonedas(b.ctx, 'x', 'x'), j = b.j('a', 1e6); m.sentar(j, 0); for (let i = 0; i < 2000; i++) { assert.equal(m.accion(j, { a: 'girar', monto: 10 }), null); assert.ok(m.accion(j, { a: 'girar', monto: 10 })); b.t += 3000; m.tic(); assert.equal(j.enJuego, 0); } assert.equal(j.fichas + b.casa, 1e6); assert.ok(m.accion(j, { a: 'girar', monto: 7 }));
});

// ---------- texas ----------
test('texas: las 2 598 960 manos de cinco cartas caen en las categorías correctas', () => {
  const n = new Array(10).fill(0), h = [0, 0, 0, 0, 0]; for (h[0] = 0; h[0] < 48; h[0]++) for (h[1] = h[0] + 1; h[1] < 49; h[1]++) for (h[2] = h[1] + 1; h[2] < 50; h[2]++) for (h[3] = h[2] + 1; h[3] < 51; h[3]++) for (h[4] = h[3] + 1; h[4] < 52; h[4]++) n[Math.floor(evaluar(h) / 371293)]++;
  assert.deepEqual(n, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 36, 4]);
});
test('texas: desempates y mejor mano de siete', () => {
  const g = (a, b) => Math.sign(evaluar(C(a)) - evaluar(C(b)));
  assert.equal(g('As Ad Kh 5c 2d', 'Ah Ac Qh Jc Td'), 1); assert.equal(g('As 2d 3h 4c 5d', '2s 3d 4h 5c 6d'), -1); assert.equal(g('Ks Kd 2h 2c Ad', 'Kh Kc 2d 2s Qd'), 1); assert.equal(g('As Kd Qh Jc 9d', 'Ah Kc Qd Js 9h'), 0);
  assert.equal(nombreMano(evaluar(C('7s 7d 7h 2c 2d 2h Ks'))), 'Full house'); assert.equal(g('7s 7d 7h 2c 2d 2h Ks', '7s 7d 7h 2c 2d'), 0); assert.equal(nombreMano(evaluar(C('Ts Js Qs Ks As 2d 3h'))), 'Escalera real'); assert.equal(nombreMano(evaluar(C('2s 5s 9s Js Ks As 3h'))), 'Color');
  assert.equal(g('As Ks 2d 2h 3c 3d Kd', 'Ac Ks Kd 3c 3d 2h 7s'), 0, 'solo cuentan los dos pares mayores');
});
test('texas: botes secundarios', () => {
  const r = repartirBotes([{ i: 0, total: 50, valor: 9 }, { i: 1, total: 100, valor: 5 }, { i: 2, total: 200, valor: 3 }, { i: 3, total: 200, valor: 2 }, { i: 4, total: 80, retirado: true, valor: 0 }]);
  assert.deepEqual(r.premios, { 0: 250, 1: 180, 2: 200 });
  assert.deepEqual(repartirBotes([{ i: 0, total: 5, valor: 1 }, { i: 1, total: 5, valor: 1 }, { i: 2, total: 5, retirado: true, valor: 0 }], [1, 2, 0]).premios, { 0: 7, 1: 8 }, 'la ficha suelta va al primero después del botón');
});
test('texas: subida mínima, all-in corto y cartas tapadas', () => {
  const b = banco(2), m = new MesaPoker(b.ctx, 'x', 'x', { ciega: 5, bots: 0 }), js = ['a', 'b', 'c'].map(n => b.j(n)); js.forEach((j, i) => m.sentar(j, i, 400)); m.asientos[2].pila = 25; m.asientos[2].registrado = 25; js[2].enJuego = 25; b.casa += 375;
  m.tic(); b.t += 3001; m.tic(); assert.equal(m.fase, 'preflop'); assert.equal(m.turno, 0); assert.ok(m.vista(js[0]).asientos[0].cartas.every(c => c >= 0)); assert.ok(m.vista(js[0]).asientos[1].cartas.every(c => c === -1)); assert.ok(m.vista({ id: 'z' }).asientos.every(s => !s || s.cartas.every(c => c === -1)));
  assert.ok(m.accion(js[1], { a: 'igualar' })); assert.ok(m.accion(js[0], { a: 'subir', hasta: 15 })); assert.equal(m.accion(js[0], { a: 'subir', hasta: 20 }), null); assert.equal(m.accion(js[1], { a: 'igualar' }), null); assert.equal(m.accion(js[2], { a: 'allin' }), null); assert.equal(m.apuesta, 25);
  assert.equal(m.turno, 0); assert.ok(m.accion(js[0], { a: 'subir', hasta: 100 }), 'un all-in corto no reabre'); m.accion(js[0], { a: 'igualar' }); m.accion(js[1], { a: 'igualar' }); b.t += 1000; m.tic(); assert.equal(m.fase, 'flop'); assert.equal(m.turno, 1); assert.equal(m.bote, 75);
});
test('texas: 4000 manos al azar conservan todas las fichas', () => {
  const b = banco(11), m = new MesaPoker(b.ctx, 'x', 'x', { ciega: 5, bots: 0 }), js = 'abcdef'.split('').map(n => b.j(n, 1e6)), az = azarFijo(4), azul = () => js.reduce((s, j) => s + j.fichas + m.asientos.filter(a => a?.j === j).reduce((x, a) => x + a.pila + a.total, 0), 0); let g = 0;
  while (m.ronda < 4000 && g++ < 2e6) {
    b.t += 1000; for (const j of js) if (m.lugarDe(j) < 0 && !az(3)) m.sentar(j, m.asientos.findIndex(a => !a), 200 + az(600)); else if (!az(400)) m.levantar(j); else m.accion(j, { a: 'recomprar' });
    const a = m.asientos[m.turno]; if (a) { const e = m.accion(a.j, [{ a: 'igualar' }, { a: 'igualar' }, { a: 'pasar' }, { a: 'retirarse' }, { a: 'allin' }, { a: 'subir', hasta: m.apuesta + m.subida + az(80) }][az(6)]); if (e && az(2)) m.accion(a.j, { a: 'igualar' }); } m.tic(); assert.equal(azul(), 6e6, `mano ${m.ronda} ${m.fase}`);
  }
  assert.ok(m.ronda >= 4000);
});
test('texas: contra la casa se juega solo y se deja lugar a la gente', () => {
  const b = banco(3), m = new MesaPoker(b.ctx, 'x', 'x', { ciega: 5 }), j = b.j('a', 1e6), k = b.j('b'); m.sentar(j, 0, 400); for (let i = 0; i < 6000; i++) { b.t += 500; m.tic(); if (m.turno === 0) m.accion(j, { a: 'igualar' }); m.accion(j, { a: 'recomprar' }); }
  assert.ok(m.ronda > 40, 'manos ' + m.ronda); assert.equal(m.asientos.filter(a => a?.j.bot).length, 3); while (m.fase !== 'espera') { b.t += 500; m.tic(); } const i = m.asientos.findIndex(a => a?.j.bot); assert.equal(m.sentar(k, i, 400), null); m.tic(); assert.equal(m.asientos.filter(a => a?.j.bot).length, 2); m.levantar(j); m.levantar(k); assert.equal(j.enJuego, 0); assert.equal(k.fichas, 10000);
});
