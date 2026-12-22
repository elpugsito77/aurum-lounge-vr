// El lugar donde se dibuja cada apuesta de la ruleta y lo que se toca en el paño deben coincidir.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { APUESTAS } from '../docs/comun/ruleta.js';
test('ruleta: tocar el centro de cada apuesta da esa misma apuesta', async () => {
  const s = readFileSync(new URL('../docs/js/mesas.js', import.meta.url), 'utf8'), a = s.indexOf('export const RP'), b = s.indexOf('const NOMAP'); globalThis.__A = APUESTAS; const m = await import('data:text/javascript,' + encodeURIComponent(`const APUESTAS = globalThis.__A;\n` + s.slice(a, b)).replace(/'/g, '%27')).catch(e => { throw e; }); for (const c of APUESTAS.keys()) { const [x, z] = m.lugarApuesta(c); assert.equal(m.apuestaEn(x, z), c, c); }
});
