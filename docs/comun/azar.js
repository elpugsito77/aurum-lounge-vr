// Azar de verdad (criptográfico) y sin sesgo. En las pruebas se cambia por uno fijo.
const _b = new Uint32Array(1);
export function alAzarSeguro(n) {   // entero en [0, n)
  const tope = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(_b); while (_b[0] >= tope);
  return _b[0] % n;
}
export function azarFijo(seed) {   // para pruebas: siempre da la misma serie
  return n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n); };
}
export function barajar(a, azar) { for (let i = a.length - 1; i > 0; i--) { const j = azar(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Una carta es un número 0-51: valor = c % 13 (0 = as … 12 = rey), palo = c / 13 (♠ ♥ ♦ ♣)
export const mazo = (barajas = 1) => Array.from({ length: 52 * barajas }, (_, i) => i % 52);
export const entero = (x, min, max) => Number.isSafeInteger(x) && x >= min && x <= max;
