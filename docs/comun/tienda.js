// Aspecto del personaje, tienda y bebidas. Lo básico es gratis; lo demás se compra con el dinero de juego.
export const PIELES = [['Clara', 0xf6d3b8], ['Durazno', 0xeab68f], ['Apiñonada', 0xd59b6c], ['Morena', 0xb0764a], ['Oscura', 0x7d4d2f], ['Muy oscura', 0x523220]];
export const PELOS = ['Corto', 'Largo', 'Rizado', 'Chongo', 'Coleta', 'Copete', 'Sin pelo'];
export const COLORES_PELO = [['Negro', 0x17130f], ['Castaño', 0x4a2c18], ['Miel', 0x9a6230], ['Rubio', 0xd9b463], ['Rojizo', 0xa33f1b], ['Canas', 0xb9b9bd], ['Rosa', 0xe77fae], ['Azul', 0x3f6fd1]];
export const ROPAS = ['Playera', 'Sudadera', 'Saco', 'Vestido'];
export const COLORES_ROPA = [['Blanco', 0xe9e6df], ['Negro', 0x202226], ['Rojo', 0xb3322f], ['Azul', 0x2f5a9e], ['Verde', 0x3e7a53], ['Mostaza', 0xd09a2f], ['Lila', 0x9a7cc4], ['Rosa', 0xe08aa0]];

export const TIENDA = [
  { id: 'gorra', lugar: 'gorro', nombre: 'Gorra', precio: 300 },
  { id: 'boina', lugar: 'gorro', nombre: 'Boina de vino', precio: 450 },
  { id: 'fedora', lugar: 'gorro', nombre: 'Fedora del jazz', precio: 900 },
  { id: 'copa', lugar: 'gorro', nombre: 'Sombrero de copa', precio: 1800 },
  { id: 'corona', lugar: 'gorro', nombre: 'Corona de oro', precio: 15000 },
  { id: 'lentes', lugar: 'cara', nombre: 'Lentes de lectura', precio: 200 },
  { id: 'oscuros', lugar: 'cara', nombre: 'Lentes oscuros', precio: 600 },
  { id: 'corazon', lugar: 'cara', nombre: 'Lentes dorados', precio: 2200 },
  { id: 'antifaz', lugar: 'cara', nombre: 'Antifaz de gala', precio: 1500 },
  { id: 'esmoquin', lugar: 'traje', nombre: 'Esmoquin negro', precio: 1200 },
  { id: 'vino', lugar: 'traje', nombre: 'Saco de terciopelo', precio: 2500 },
  { id: 'gala', lugar: 'traje', nombre: 'Vestido de gala', precio: 2500 },
  { id: 'dorado', lugar: 'traje', nombre: 'Traje dorado', precio: 9000 },
  { id: 'collar', lugar: 'cuello', nombre: 'Cadena de oro', precio: 1600 },
  { id: 'perlas', lugar: 'cuello', nombre: 'Collar de perlas', precio: 1600 },
  { id: 'reloj', lugar: 'muneca', nombre: 'Reloj de oro', precio: 3000 },
  { id: 'relojp', lugar: 'muneca', nombre: 'Reloj de plata', precio: 1200 },
  { id: 'g-negro', lugar: 'guantes', nombre: 'Guantes negros', precio: 500 },
  { id: 'g-blanco', lugar: 'guantes', nombre: 'Guantes de crupier', precio: 500 },
  { id: 'g-dorado', lugar: 'guantes', nombre: 'Guantes dorados', precio: 6000 },
  { id: 'a-oro', lugar: 'aura', nombre: 'Aura dorada', precio: 5000 },
  { id: 'a-cartas', lugar: 'aura', nombre: 'Rastro de cartas', precio: 7000 },
  { id: 't-jazz', lugar: 'titulo', nombre: 'Leyenda del Jazz', precio: 2000 },
  { id: 't-fiesta', lugar: 'titulo', nombre: 'Alma de la Fiesta', precio: 2000 },
  { id: 't-magnate', lugar: 'titulo', nombre: 'Magnate', precio: 25000 },
];
export const LUGARES = [['gorro', 'Sombreros'], ['cara', 'Lentes'], ['traje', 'Trajes'], ['cuello', 'Collares'], ['muneca', 'Relojes'], ['guantes', 'Guantes'], ['aura', 'Auras'], ['titulo', 'Títulos']];
export const articulo = id => TIENDA.find(x => x.id === id);

// Todas sin alcohol, como en Aurum Lounge. vaso: copa | alto | bajo | taza
export const BEBIDAS = [
  { nombre: 'Mojito sin alcohol', color: 0xb9d98a, vaso: 'alto', hielo: 1, hoja: 1, popote: 0x3f8f5a },
  { nombre: 'Piña colada virgen', color: 0xf7ecc0, vaso: 'copa', cereza: 1, popote: 0xd23c4a },
  { nombre: 'Atardecer Aurum', color: 0xf08a2c, vaso: 'alto', hielo: 1, rodaja: 0xf29a2e, popote: 0x222222 },
  { nombre: 'Granada real', color: 0xa3122a, vaso: 'copa', cereza: 1 },
  { nombre: 'Laguna azul', color: 0x2f9fd8, vaso: 'copa', rodaja: 0xf3d83c },
  { nombre: 'Limonada', color: 0xe9e08a, vaso: 'alto', hielo: 1, rodaja: 0xf3d83c, popote: 0x3f8f5a },
  { nombre: 'Refresco de cola', color: 0x32150c, vaso: 'bajo', hielo: 1 },
  { nombre: 'Agua mineral', color: 0xcfe9f2, vaso: 'bajo', hielo: 1 },
  { nombre: 'Malteada Aurum', color: 0xf0a3b5, vaso: 'alto', crema: 1, cereza: 1, popote: 0xd23c4a },
  { nombre: 'Espresso', color: 0x2c1509, vaso: 'taza', caliente: 1 },
  { nombre: 'Capuchino', color: 0xd2a679, vaso: 'taza', caliente: 1, crema: 1 },
  { nombre: 'Té verde', color: 0x9aa544, vaso: 'taza', caliente: 1 },
];

export const ASPECTO_BASE = { mujer: false, piel: 1, pelo: 0, colorPelo: 1, estilo: 2, ropa: 1, barba: false, puesto: {} };
export function limpiarAspecto(a, compras) {   // el servidor solo acepta lo que existe y lo que ya compraste
  const n = (v, lista, d) => Number.isInteger(v) && v >= 0 && v < lista.length ? v : d, b = ASPECTO_BASE; a = a && typeof a === 'object' ? a : {};
  const puesto = {}; for (const [l] of LUGARES) { const x = a.puesto?.[l], it = typeof x === 'string' && articulo(x); if (it && it.lugar === l && compras.includes(x)) puesto[l] = x; }
  return { mujer: !!a.mujer, piel: n(a.piel, PIELES, b.piel), pelo: n(a.pelo, PELOS, b.pelo), colorPelo: n(a.colorPelo, COLORES_PELO, b.colorPelo), estilo: n(a.estilo, ROPAS, b.estilo), ropa: n(a.ropa, COLORES_ROPA, b.ropa), barba: !!a.barba, puesto };
}
