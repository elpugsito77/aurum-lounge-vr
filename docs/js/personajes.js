// Los personajes de Refugio, rehechos en una sola malla con huesos: un dibujo por persona, caras con emociones,
// manos con dedos y un cuerpo que puede caer como muñeco de trapo.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
import { Obra, pintar, mate, azar } from './obra.js';
import { Mano } from './manos.js';
import { PIELES, COLORES_PELO, COLORES_ROPA } from '../comun/tienda.js';

export const HOMBRO = 0.455, ANCHO = 0.2, BRAZO = 0.27, ANTE = 0.235, MUSLO = 0.44, ESPINILLA = 0.44, CABEZA = 0.72, OJOS = 0.74;   // desde la cadera
const ABAJO = new THREE.Vector3(0, -1, 0), V = (...a) => new THREE.Vector3(...a);
export const HUESOS = ['torso', 'cabeza', 'supI', 'anteI', 'supD', 'anteD', 'musI', 'espI', 'musD', 'espD', 'manoI', 'manoD', 'punoI', 'punoD', 'parpados', 'cejaI', 'cejaD', 'bocaFeliz', 'bocaTriste', 'bocaO', 'bocaSeria'];

const bola = (b, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => b.pon(new THREE.SphereGeometry(r, r < 0.03 ? 7 : 11, r < 0.03 ? 5 : 7), c, x, y, z, 0, 0, 0, sx, sy, sz);
function cabeza(o) {
  const b = new Obra(), pelo = o.colorPelo;
  b.pon(new THREE.SphereGeometry(0.128, 20, 14), o.piel, 0, 0, 0, 0, 0, 0, 0.92, 1.1, 0.98);
  for (const s of [-1, 1]) {
    bola(b, 0.03, o.piel, s * 0.118, -0.005, 0, 0.5, 1, 0.8); bola(b, 0.026, 0xffffff, s * 0.045, 0.018, 0.105, 0.95, 1.2, 0.6); bola(b, 0.0155, o.ojos || 0x3b2415, s * 0.044, 0.017, 0.1155, 1, 1.15, 0.5); bola(b, 0.0045, 0xffffff, s * 0.044 + 0.005, 0.025, 0.1235, 1, 1, 0.5);
    if (o.mujer) b.caja(0.05, 0.007, 0.012, 0x1a1210, s * 0.047, 0.046, 0.113, 0, s * 0.3, -s * 0.1);
    bola(b, 0.02, 0xe58a78, s * 0.072, -0.032, 0.09, 1, 0.6, 0.3);
  }
  bola(b, 0.02, o.piel, 0, -0.018, 0.128, 0.85, 0.95, 1);
  if (o.heroe) b.pon(new THREE.SphereGeometry(0.1285, 24, 12), o.heroe === 'titan' ? 0x17181f : 0x35e0ff, 0, 0.02, 0.0005, 0, 0, 0, 0.945, 0.3, 0.965);   // antifaz
  if (o.heroe === 'centella') { b.pon(new THREE.SphereGeometry(0.134, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), o.ropa, 0, 0.018, -0.012, -0.42, 0, 0, 0.98, 1.1, 1.02); for (const s of [-1, 1]) { b.caja(0.012, 0.07, 0.03, o.brillo, s * 0.134, 0.035, -0.02, -0.5); b.caja(0.012, 0.055, 0.02, o.brillo, s * 0.137, 0.085, -0.055, -0.9); } }
  if (o.barba) b.pon(new THREE.SphereGeometry(0.1, 16, 12), pelo, 0, -0.082, 0.02, 0, 0, 0, 0.95, 0.6, 0.88);
  const casco = (r, y = 0.022, z = -0.018, corte = 0.52) => b.pon(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * corte), pelo, 0, y, z, -0.32, 0, 0, 0.98, 1.1, 1.02);
  if (o.pelo === 0) casco(0.138);
  if (o.pelo === 1) { casco(0.141); b.suave(0.25, 0.32, 0.09, 0.044, pelo, 0, -0.1, -0.085); for (const s of [-1, 1]) b.suave(0.045, 0.27, 0.09, 0.02, pelo, s * 0.122, -0.085, -0.02); }
  if (o.pelo === 2) { casco(0.138); const r = azar(7); for (let i = 0; i < 34; i++) { const a = r() * 6.28, e = 0.15 + r() * 1.25, x = Math.cos(a) * Math.cos(e), z = Math.sin(a) * Math.cos(e); if (z > 0.62) continue; b.pon(new THREE.IcosahedronGeometry(0.046, 1), pelo, x * 0.14, Math.sin(e) * 0.145 + 0.025, z * 0.14 - 0.01); } }
  if (o.pelo === 3) { casco(0.139); bola(b, 0.06, pelo, 0, 0.165, -0.055); }
  if (o.pelo === 4) { casco(0.139); bola(b, 0.035, pelo, 0, 0.07, -0.15); b.suave(0.06, 0.27, 0.055, 0.026, pelo, 0, -0.07, -0.175, 0.15); }
  if (o.pelo === 5) { casco(0.137); b.suave(0.17, 0.065, 0.1, 0.03, pelo, 0.01, 0.135, 0.055, -0.35, 0, 0.08); }
  const p = o.puesto || {}, oro = 0xe2b33c;
  if (p.cara === 'lentes' || p.cara === 'corazon') { const c = p.cara === 'lentes' ? 0x15161a : oro; for (const s of [-1, 1]) { b.pon(new THREE.TorusGeometry(0.032, 0.0044, 6, 22), c, s * 0.045, 0.016, 0.131); b.caja(0.004, 0.005, 0.12, c, s * 0.114, 0.022, 0.07, 0, -s * 0.12); } b.caja(0.024, 0.005, 0.005, c, 0, 0.02, 0.135); }
  if (p.cara === 'oscuros') { for (const s of [-1, 1]) { b.suave(0.07, 0.046, 0.014, 0.012, 0x0b0c10, s * 0.043, 0.016, 0.13, 0, s * 0.22, -s * 0.06); b.caja(0.004, 0.006, 0.12, 0x0b0c10, s * 0.114, 0.026, 0.07, 0, -s * 0.12); } b.caja(0.024, 0.007, 0.007, 0x0b0c10, 0, 0.026, 0.137); }
  if (p.cara === 'antifaz') { for (const s of [-1, 1]) { b.pon(new THREE.TorusGeometry(0.036, 0.013, 8, 22), 0x7a1426, s * 0.045, 0.018, 0.118, 0, s * 0.3, 0, 1.1, 0.95, 0.6); b.pon(new THREE.ConeGeometry(0.02, 0.07, 6), oro, s * 0.098, 0.062, 0.098, 0, 0, -s * 0.7, 1, 1, 0.4); } }
  if (p.gorro === 'gorra') { b.pon(new THREE.SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xb3322f, 0, 0.045, -0.008, -0.12, 0, 0, 0.98, 0.95, 1.04); b.cil(0.09, 0.09, 0.012, 0xb3322f, 0, 0.055, 0.14, 0.1); }
  if (p.gorro === 'boina') { b.pon(new THREE.SphereGeometry(0.16, 18, 12), 0x7a2430, 0.02, 0.115, -0.02, 0, 0, 0, 1.05, 0.42, 1.05); b.cil(0.008, 0.008, 0.04, 0x7a2430, 0.02, 0.19, -0.02); }
  if (p.gorro === 'fedora') { b.cil(0.215, 0.215, 0.012, 0x26221f, 0, 0.078, -0.01, -0.1, 0, 0, 28); b.cil(0.105, 0.143, 0.12, 0x26221f, 0, 0.14, -0.015, -0.1, 0, 0, 24); b.cil(0.142, 0.146, 0.03, 0x8d1f26, 0, 0.096, -0.012, -0.1, 0, 0, 24); }
  if (p.gorro === 'copa') { b.cil(0.2, 0.2, 0.012, 0x121317, 0, 0.085, -0.01, -0.08, 0, 0, 28); b.cil(0.145, 0.135, 0.24, 0x121317, 0, 0.205, -0.02, -0.08, 0, 0, 28); b.cil(0.1385, 0.1385, 0.035, 0xc9a24a, 0, 0.108, -0.012, -0.08, 0, 0, 28); }
  if (p.gorro === 'corona') { b.pon(new THREE.CylinderGeometry(0.138, 0.13, 0.06, 28, 1, true), oro, 0, 0.13, -0.01); b.pon(new THREE.TorusGeometry(0.133, 0.008, 8, 28), oro, 0, 0.102, -0.01, Math.PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.pon(new THREE.ConeGeometry(0.03, 0.07, 4), oro, Math.sin(a) * 0.136, 0.185, Math.cos(a) * 0.136 - 0.01); bola(b, 0.011, i % 2 ? 0xc2183a : 0x2f7fd8, Math.sin(a) * 0.14, 0.13, Math.cos(a) * 0.14 - 0.01); } }
  if (o.auricular) { b.pon(new THREE.TorusGeometry(0.142, 0.008, 6, 20, Math.PI), 0x111111, 0, 0.02, 0, 0, 0, 0); }
  return b.geo();
}
function torso(o) {
  const b = new Obra(), k = o.mujer ? 0.92 : 1, R = o.ropa, t = o.puesto?.traje;
  const perfil = (o.mujer ? [[0.001, -0.06], [0.15, -0.05], [0.165, 0.02], [0.128, 0.18], [0.152, 0.32], [0.166, 0.425], [0.13, 0.49], [0.05, 0.53]] : [[0.001, -0.06], [0.145, -0.05], [0.155, 0.02], [0.152, 0.18], [0.178, 0.34], [0.186, 0.43], [0.15, 0.49], [0.055, 0.54]]).map(p => new THREE.Vector2(...p));
  b.pon(new THREE.LatheGeometry(perfil, 24), R, 0, 0, 0, 0, 0, 0, 1, 1, 0.68); b.cil(0.045, 0.052, 0.12, o.piel, 0, 0.575, 0);
  for (const s of [-1, 1]) bola(b, 0.057, o.manga ?? R, s * (ANCHO * k - 0.004), HOMBRO - 0.004, 0, 1, 1.02, 1);
  if (o.estilo === 3) b.pon(new THREE.CylinderGeometry(0.14, 0.25, t === 'gala' ? 0.52 : 0.34, 24, 1, true), R, 0, t === 'gala' ? -0.2 : -0.13, 0.03, 0, 0, 0, 1, 1, 0.85); else b.cil(0.153, 0.15, 0.09, o.pantalon, 0, -0.03, 0, 0, 0, 0, 20);
  if (o.estilo === 1) { b.pon(new THREE.TorusGeometry(0.085, 0.034, 8, 18), R, 0, 0.525, -0.035, 1.25); b.suave(0.17, 0.09, 0.03, 0.012, R, 0, 0.1, 0.1); }
  if (o.estilo === 2 || o.chaleco) {
    b.pon(new THREE.ConeGeometry(0.06, 0.24, 3), 0xf2f0ea, 0, 0.37, 0.092, Math.PI - 0.1, 0, 0, 1, 1, 0.32);
    if (o.chaleco || t) { const c = o.mono ?? (t === 'dorado' ? 0x1a1a1a : 0x8d1f26); for (const s of [-1, 1]) b.pon(new THREE.ConeGeometry(0.024, 0.05, 8), c, s * 0.024, 0.487, 0.105, 0, 0, s * Math.PI / 2); bola(b, 0.012, c, 0, 0.487, 0.112); } else b.caja(0.026, 0.19, 0.008, 0x7a2430, 0, 0.38, 0.13, -0.12);
    if (!o.chaleco) for (const s of [-1, 1]) b.caja(0.03, 0.2, 0.012, t === 'esmoquin' ? 0x0c0c0f : new THREE.Color(R).multiplyScalar(0.72).getHex(), s * 0.052, 0.375, 0.118, -0.12, 0, -s * 0.27);
    for (let i = 0; i < 2; i++) bola(b, 0.009, 0xd9b463, 0, 0.12 + i * 0.075, 0.108);
  }
  if (o.heroe) {   // cinturón, emblema y hombreras
    const g = o.brillo; b.cil(0.158, 0.156, 0.035, g, 0, 0.03, 0, 0, 0, 0, 24); b.cil(0.026, 0.026, 0.02, 0xf4fbff, 0, 0.03, 0.155, Math.PI / 2, 0, 0, 6);
    if (o.heroe === 'centella') { b.cil(0.06, 0.06, 0.012, 0xf4fbff, 0, 0.36, 0.128, Math.PI / 2 - 0.1, 0, 0, 24); b.caja(0.022, 0.062, 0.016, g, 0.008, 0.385, 0.131, -0.1, 0, -0.5); b.caja(0.022, 0.062, 0.016, g, -0.008, 0.336, 0.136, -0.1, 0, -0.5); for (const s of [-1, 1]) b.caja(0.014, 0.17, 0.01, g, s * 0.1, 0.24, 0.098, 0, 0, s * 0.35); }
    else { b.caja(0.075, 0.075, 0.014, g, 0, 0.36, 0.128, -0.1, 0, Math.PI / 4); b.caja(0.044, 0.044, 0.02, 0x8f1230, 0, 0.36, 0.13, -0.1, 0, Math.PI / 4); for (const s of [-1, 1]) { b.caja(0.1, 0.012, 0.01, g, s * 0.085, 0.385, 0.112, -0.1, s * 0.35, s * 0.35); bola(b, 0.066, g, s * (ANCHO * k - 0.002), HOMBRO + 0.012, 0, 1, 0.75, 1.05); } }
  }
  if (o.delantal) { b.suave(0.24, 0.42, 0.02, 0.01, o.delantal, 0, 0.12, 0.112, -0.04); b.suave(0.25, 0.2, 0.02, 0.01, o.delantal, 0, -0.13, 0.13, 0.05); }
  const c = o.puesto?.cuello; if (c) for (let i = 0; i <= 14; i++) { const a = (i / 14 - 0.5) * 2.9; bola(b, c === 'perlas' ? 0.0105 : 0.0085, c === 'perlas' ? 0xf6efe4 : 0xe2b33c, Math.sin(a) * 0.078, 0.5 - Math.cos(a) * 0.055, 0.045 + Math.cos(a) * 0.085); } if (c === 'collar') b.cil(0.024, 0.024, 0.006, 0xe2b33c, 0, 0.415, 0.136, Math.PI / 2 - 0.1);
  return b.geo();
}
const tubo = (r1, r2, largo, s = 10) => new THREE.CylinderGeometry(r1, r2, largo, s).translate(0, -largo / 2, 0);
function brazo(o) { const b = new Obra(), m = o.manga ?? o.ropa; b.pon(tubo(0.052, 0.043, BRAZO), m); bola(b, 0.05, m, 0, 0, 0); bola(b, 0.044, o.mangaCorta ? o.piel : m, 0, -BRAZO, 0); return b.geo(); }
function antebrazo(o, izq) { const b = new Obra(), m = o.mangaCorta ? o.piel : (o.manga ?? o.ropa); bola(b, 0.042, m, 0, 0, 0); b.pon(tubo(0.041, 0.031, ANTE + 0.004), m); if (!o.mangaCorta) b.pon(new THREE.TorusGeometry(0.03, 0.005, 6, 16), 0xf2f0ea, 0, -ANTE - 0.004, 0, Math.PI / 2); const r = o.puesto?.muneca; if (r && izq) { const c = r === 'reloj' ? 0xe2b33c : 0xc9ced6; b.pon(new THREE.TorusGeometry(0.035, 0.007, 8, 20), c, 0, -ANTE + 0.012, 0, Math.PI / 2); b.cil(0.018, 0.018, 0.012, c, 0.036, -ANTE + 0.012, 0, 0, 0, Math.PI / 2); } return b.geo(); }
function pierna(o, baja) {
  const b = new Obra(), c = o.estilo === 3 ? o.piel : o.pantalon;
  if (!baja) { b.pon(tubo(0.078, 0.056, MUSLO), c); bola(b, 0.076, c, 0, 0, 0); bola(b, 0.057, c, 0, -MUSLO, 0); } else { bola(b, 0.055, c, 0, 0, 0); b.pon(tubo(0.054, 0.04, ESPINILLA - 0.04), c); b.suave(0.085, 0.07, 0.22, 0.03, o.zapato || 0x2a2320, 0, -ESPINILLA + 0.015, 0.045); }
  return b.geo();
}
const boca = (tipo, o) => { const b = new Obra(), c = o.mujer ? 0xb8434a : 0x7d3a30; if (tipo === 'feliz') { b.pon(new THREE.TorusGeometry(0.033, 0.006, 6, 14, Math.PI * 0.8), c, 0, 0.012, 0, 0.15, 0, Math.PI * 1.1); } else if (tipo === 'triste') b.pon(new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI * 0.8), c, 0, -0.03, 0, 0.1, 0, Math.PI * 0.1); else if (tipo === 'o') { bola(b, 0.024, c, 0, -0.012, 0, 0.95, 1.25, 0.45); bola(b, 0.018, 0x2a0d0d, 0, -0.012, 0.006, 0.95, 1.25, 0.45); } else b.caja(0.05, 0.007, 0.008, c, 0, -0.008, 0.002); return b.geo(); };

let manosHorneadas = null;
export function prepararPersonajes(plantillas) { manosHorneadas = {}; for (const [k, l] of [['I', 'left'], ['D', 'right']]) for (const [n, p] of [['mano', 'relajada'], ['puno', 'arma']]) { let g = Mano.hornear(plantillas[l], l, p); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); g = new SimplifyModifier().modify(g, Math.floor(g.attributes.position.count * 0.8)); g.computeVertexNormals(); manosHorneadas[n + k] = g; } }

const HEROES = { centella: { estilo: 4, ropa: 0x2a1c5e, manga: 0x2a1c5e, pantalon: 0x231750, zapato: 0x35e0ff, colorMano: 0x35e0ff, pelo: 6, brillo: 0x35e0ff, mangaCorta: false, barba: false }, titan: { estilo: 4, ropa: 0x17181f, manga: 0x17181f, pantalon: 0x17181f, zapato: 0xd9a93a, colorMano: 0xd9a93a, brillo: 0xe2b33c, mangaCorta: false } };
const TRAJES = { esmoquin: { estilo: 2, ropa: 0x17181c, pantalon: 0x17181c }, vino: { estilo: 2, ropa: 0x6d1226, pantalon: 0x1a1a1e }, gala: { estilo: 3, ropa: 0x7a1030 }, dorado: { estilo: 2, ropa: 0xd8a93a, pantalon: 0xb88a28 } };
const GUANTES = { 'g-negro': 0x1b1c20, 'g-blanco': 0xf4f2ec, 'g-dorado': 0xdcae3e };
export function vestir(o) {   // de lo que guarda el servidor a colores y formas
  const r = { mujer: false, piel: PIELES[1][1], pelo: 0, colorPelo: COLORES_PELO[1][1], estilo: 0, ropa: 0x2f5a9e, pantalon: 0x2b3140, puesto: {}, ...o }; Object.assign(r, TRAJES[r.puesto?.traje]); if (HEROES[r.heroe]) { Object.assign(r, HEROES[r.heroe]); r.puesto = {}; }
  r.mangaCorta = r.mangaCorta ?? (r.estilo === 0 || r.estilo === 3); r.colorMano = GUANTES[r.puesto?.guantes] ?? r.colorMano ?? r.piel; return r;
}
export const deAspecto = a => vestir({ ...a, piel: PIELES[a.piel][1], colorPelo: COLORES_PELO[a.colorPelo][1], ropa: COLORES_ROPA[a.ropa][1] });

function geometria(o) {
  const partes = { torso: torso(o), cabeza: cabeza(o), supI: brazo(o), anteI: antebrazo(o, true), supD: brazo(o), anteD: antebrazo(o, false), musI: pierna(o), espI: pierna(o, true), musD: pierna(o), espD: pierna(o, true) };
  for (const k of ['manoI', 'manoD', 'punoI', 'punoD']) partes[k] = manosHorneadas ? pintar(manosHorneadas[k].clone(), o.colorMano) : pintar(new THREE.SphereGeometry(0.05, 8, 6), o.colorMano);
  const p = new Obra(); for (const s of [-1, 1]) bola(p, 0.0285, o.piel, s * 0.045, 0.018, 0.105, 0.97, 1.18, 0.74); partes.parpados = p.geo();
  const ce = o.pelo === 6 ? 0x4a2c18 : o.colorPelo; for (const k of ['cejaI', 'cejaD']) { const c = new Obra(); c.suave(0.046, 0.011, 0.014, 0.004, ce, 0, 0, 0); partes[k] = c.geo(); }
  partes.bocaFeliz = boca('feliz', o); partes.bocaTriste = boca('triste', o); partes.bocaO = boca('o', o); partes.bocaSeria = boca('seria', o);
  const gs = HUESOS.map((n, h) => {
    const g = partes[n]; for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
    const c = g.attributes.position.count, si = new Uint8Array(c * 4), sw = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { si[i * 4] = h; sw[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); return g;
  });
  return mergeVertices(mergeGeometries(gs), 1e-4);
}
export const matPersona = mate({ roughness: 0.62 });
const cache = new Map();   // los bots iguales comparten forma

const _a = V(), _d = V(), _codo = V(), _h = V(), _polo = V(), _q = new THREE.Quaternion(), _o = V(), _pb = V(), _m = new THREE.Matrix4(), GIRO = new THREE.Quaternion(0, 1, 0, 0);
function doblar(sup, inf, origen, destino, l1, l2, polo) {
  _d.subVectors(destino, origen); const L = Math.max(0.05, Math.min(_d.length(), (l1 + l2) * 0.998)); _d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); _polo.copy(polo).addScaledVector(_d, -polo.dot(_d)).normalize();
  _codo.copy(origen).addScaledVector(_d, a).addScaledVector(_polo, h); sup.position.copy(origen); sup.quaternion.setFromUnitVectors(ABAJO, _a.subVectors(_codo, origen).normalize());
  _h.copy(origen).addScaledVector(_d, L); inf.position.copy(_codo); inf.quaternion.setFromUnitVectors(ABAJO, _a.subVectors(_h, _codo).normalize()); return _h;
}
const CARAS = { feliz: [0.066, 0, 'bocaFeliz'], seria: [0.062, 0.05, 'bocaSeria'], enojada: [0.052, 0.42, 'bocaTriste'], triste: [0.064, -0.4, 'bocaTriste'], susto: [0.082, -0.22, 'bocaO'], ko: [0.06, -0.1, 'bocaO'] };

export const HUESOS_DE = [['cabeza'], ['torso'], ['supI', 'anteI', 'manoI', 'punoI'], ['supD', 'anteD', 'manoD', 'punoD'], ['musI', 'espI'], ['musD', 'espD']];
export class Persona {
  // El origen está en la cadera. Mira hacia +Z. i = su mano izquierda (+X).
  constructor(o, { clave, geo } = {}) {
    o = this.o = vestir(o); this.grupo = new THREE.Group(); let g = geo || (clave && cache.get(clave)); this.faltan = new Set(); if (!g) { g = geometria(o); if (clave) cache.set(clave, g); } this.propia = !clave && !geo;
    this.h = {}; const hs = HUESOS.map(n => { const b = new THREE.Bone(); b.name = n; this.h[n] = b; if (['parpados', 'cejaI', 'cejaD', 'bocaFeliz', 'bocaTriste', 'bocaO', 'bocaSeria'].includes(n)) this.h.cabeza.add(b); else this.grupo.add(b); return b; });
    this.esq = new THREE.Skeleton(hs, hs.map(() => new THREE.Matrix4())); this.malla = new THREE.SkinnedMesh(g, matPersona); this.malla.bind(this.esq, new THREE.Matrix4()); this.malla.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1.35); this.grupo.add(this.malla); this.malla.userData.persona = this;
    this.k = o.mujer ? 0.92 : 1; this.h.cabeza.position.y = CABEZA; for (const n of ['bocaFeliz', 'bocaTriste', 'bocaO', 'bocaSeria']) this.h[n].position.set(0, -0.05, 0.1175);
    this.mano = { i: V(0.25, -0.03, 0.04), d: V(-0.25, -0.03, 0.04) }; this.manoMeta = { i: this.mano.i.clone(), d: this.mano.d.clone() }; this.giroMano = { i: null, d: null }; this.puno = { i: false, d: false };
    this.pie = { i: V(0.09, -0.86, 0), d: V(-0.09, -0.86, 0) }; this.fase = Math.random() * 10; this.sigParpadeo = 1 + Math.random() * 3; this.mirada = new THREE.Vector2(); this.paso = 0; this.h.parpados.scale.setScalar(0.0001); this.cara('feliz'); this.acomodar();
  }
  cara(c) { if (this._cara === c) return; this._cara = c; const [y, r, b] = CARAS[c] || CARAS.feliz; for (const [n, s] of [['cejaI', 1], ['cejaD', -1]]) { this.h[n].position.set(s * 0.045, y, 0.112); this.h[n].rotation.set(0, s * 0.3, s * r); } for (const n of ['bocaFeliz', 'bocaTriste', 'bocaO', 'bocaSeria']) this.h[n].scale.setScalar(n === b ? 1 : 0.0001); }
  sentar(manos) { for (const [k, s] of [['i', 1], ['d', -1]]) this.pie[k].set(s * 0.1, -0.42, 0.4); if (manos) this.manos(manos[0], manos[1], true); this.sentado = true; this.acomodar(); return this; }
  parar() { this.sentado = false; for (const [k, s] of [['i', 1], ['d', -1]]) this.pie[k].set(s * 0.09, -0.86, 0); return this; }
  manos(i, d, ya) { if (i) this.manoMeta.i.set(...i); if (d) this.manoMeta.d.set(...d); if (ya) { this.mano.i.copy(this.manoMeta.i); this.mano.d.copy(this.manoMeta.d); } }
  colgar() { this.manos([0.25, -0.03, 0.04], [-0.25, -0.03, 0.04]); }
  acomodar() {
    for (const [k, K, s] of [['i', 'I', 1], ['d', 'D', -1]]) {
      const f = doblar(this.h['sup' + K], this.h['ante' + K], _o.set(s * ANCHO * this.k, HOMBRO, 0), this.mano[k], BRAZO, ANTE, _pb.set(s * 0.6, -0.7, -0.5)), mano = this.h['mano' + K], puno = this.h['puno' + K];
      mano.position.copy(f); if (this.giroMano[k]) mano.quaternion.copy(this.giroMano[k]); else mano.quaternion.copy(this.h['ante' + K].quaternion).multiply(GIRO);
      puno.position.copy(mano.position); puno.quaternion.copy(mano.quaternion); mano.scale.setScalar(this.puno[k] ? 0.0001 : 1); puno.scale.setScalar(this.puno[k] ? 1 : 0.0001);
      doblar(this.h['mus' + K], this.h['esp' + K], _o.set(s * 0.085, -0.04, 0), this.pie[k], MUSLO, ESPINILLA, _pb.set(s * 0.1, 0.3, 1));
    } if (this.faltan.size) this.ocultar();
  }
  ocultar() { for (const k of this.faltan) for (const n of HUESOS_DE[k]) this.h[n].scale.setScalar(0.0001); }   // lo que ya no tiene
  completo() { this.faltan.clear(); for (const l of HUESOS_DE) for (const n of l) if (!n.startsWith('puno')) this.h[n].scale.setScalar(1); this.acomodar(); }
  caminar(dist, vel) {   // mueve los pies según lo avanzado
    if (this.sentado) return; const k = Math.min(1, vel / 1.1); this.paso += dist * (vel > 2 ? 3.2 : 4.2); if (this.lejos) return; for (const [n, s, f] of [['i', 1, 0], ['d', -1, Math.PI]]) { const a = Math.sin(this.paso + f); this.pie[n].set(s * 0.09, -0.86 + Math.max(0, Math.cos(this.paso + f)) * 0.1 * k, a * 0.27 * k); if (!this.ocupada) this.manoMeta[n].set(s * 0.25, -0.02 + Math.abs(a) * 0.02 * k, 0.04 - a * 0.2 * k); }
  }
  vivir(t, dt, objetivo) {   // respira, parpadea y voltea a verte
    const f = t + this.fase, r = Math.sin(f * 1.6), k = 1 - Math.exp(-dt * 4), kb = 1 - Math.exp(-dt * 9); this.h.torso.scale.set(1 + r * 0.006, 1, 1 + r * 0.014); let ry = Math.sin(f * 0.37) * 0.22, rx = Math.sin(f * 0.51) * 0.05;
    if (objetivo) { _a.copy(objetivo); this.grupo.worldToLocal(_a); _a.y -= CABEZA; const y = Math.atan2(_a.x, _a.z); if (Math.abs(y) < 1.9) { ry = THREE.MathUtils.clamp(y, -1.15, 1.15); rx = THREE.MathUtils.clamp(-Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), -0.5, 0.5); } }
    this.mirada.x += (rx - this.mirada.x) * k; this.mirada.y += (ry - this.mirada.y) * k; this.h.cabeza.position.set(0, CABEZA + r * 0.003, 0); this.h.cabeza.rotation.set(this.mirada.x + r * 0.01 + (this._cara === 'triste' ? 0.25 : 0), this.mirada.y, Math.sin(f * 0.6) * 0.03);
    this.parpadear(dt); if (this._cara === 'susto') { this.mano.i.x += (Math.random() - 0.5) * 0.008; this.mano.d.x += (Math.random() - 0.5) * 0.008; } this.mano.i.lerp(this.manoMeta.i, kb); this.mano.d.lerp(this.manoMeta.d, kb); this.acomodar();
  }
  parpadear(dt) { this.sigParpadeo -= dt; this.h.parpados.scale.setScalar(this.sigParpadeo < 0.12 || this._cara === 'ko' ? 1 : 0.0001); if (this.sigParpadeo < 0) this.sigParpadeo = 2 + Math.random() * 4; }
  liberar() { this.esq.dispose(); if (this.propia) this.malla.geometry.dispose(); this.grupo.removeFromParent(); }
  // Copia que se ve en el espejo: usa los mismos huesos y refleja el resultado
  reflejo() { const m = new THREE.SkinnedMesh(this.malla.geometry, matPersona); m.bindMode = 'detached'; m.bind(this.esq, new THREE.Matrix4()); m.frustumCulled = false; return m; }
}
export function alAzar(r) {
  const p = a => a[Math.floor(r() * a.length)], mujer = r() < 0.5;
  return { mujer, piel: p(PIELES)[1], pelo: mujer ? p([1, 2, 3, 4]) : p([0, 0, 2, 5, 6]), colorPelo: p(COLORES_PELO.slice(0, 6))[1], estilo: mujer ? p([0, 1, 3]) : p([0, 1, 2]), ropa: p(COLORES_ROPA)[1], pantalon: p([0x2b3140, 0x3a3530, 0x1d1f25, 0x55606e]), barba: !mujer && r() < 0.3, puesto: r() < 0.22 ? { cara: 'lentes' } : {} };
}
