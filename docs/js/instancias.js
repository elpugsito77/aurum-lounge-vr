// Todas las cartas del casino en un solo dibujo, y todas las fichas en otro.
import * as THREE from 'three';
import { lienzo } from './obra.js';

export const CARTA = { w: 0.075, h: 0.105 };
const atlas = () => lienzo(13 * 126, 5 * 176, g => {
  const w = 126, h = 176, P = ['♠', '♥', '♦', '♣']; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let p = 0; p < 4; p++) for (let n = 0; n < 13; n++) {
    const x = n * w, y = p * h, t = 'A,2,3,4,5,6,7,8,9,10,J,Q,K'.split(',')[n], rojo = p === 1 || p === 2; g.fillStyle = '#fbfaf5'; g.fillRect(x, y, w, h); g.strokeStyle = '#c9c4b5'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); g.fillStyle = rojo ? '#c4161f' : '#16181d';
    for (const v of [0, 1]) { g.save(); g.translate(x + w / 2, y + h / 2); if (v) g.rotate(Math.PI); g.font = '800 44px Georgia, serif'; g.fillText(t, -w / 2 + 27, -h / 2 + 29); g.font = '32px serif'; g.fillText(P[p] + '\uFE0E', -w / 2 + 27, -h / 2 + 64); g.restore(); }
    if (n > 9) { g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(x + 46, y + 32, w - 78, h - 64); } g.font = n > 9 ? '800 70px Georgia, serif' : n === 0 ? '100px serif' : '76px serif'; g.fillText(n > 9 ? t : P[p] + '\uFE0E', x + w / 2 + 7, y + h / 2 + 4);
  }
  g.fillStyle = '#4e0d1c'; g.fillRect(0, 4 * h, w, h); g.strokeStyle = '#e2b85c'; g.lineWidth = 4; g.strokeRect(9, 4 * h + 9, w - 18, h - 18); g.save(); g.beginPath(); g.rect(13, 4 * h + 13, w - 26, h - 26); g.clip(); g.lineWidth = 1.5; for (let i = -h; i < w + h; i += 14) { g.beginPath(); g.moveTo(i, 4 * h); g.lineTo(i + h, 5 * h); g.moveTo(i + h, 4 * h); g.lineTo(i, 5 * h); g.stroke(); } g.restore(); g.fillStyle = '#4e0d1c'; g.beginPath(); g.arc(w / 2, 4.5 * h, 26, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e2b85c'; g.font = '800 34px Georgia'; g.fillText('A', w / 2, 4.5 * h + 2);
});
const _m = new THREE.Matrix4(), _u = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
export const ACOSTADA = (giro = 0, arriba = true) => new THREE.Quaternion().setFromEuler(new THREE.Euler(arriba ? -Math.PI / 2 : Math.PI / 2, 0, arriba ? giro : -giro, 'XYZ'));

export class Cartas {
  constructor(max = 320) {
    const a = new THREE.PlaneGeometry(CARTA.w, CARTA.h), b = new THREE.PlaneGeometry(CARTA.w, CARTA.h).rotateY(Math.PI).translate(0, 0, -0.0009), n = a.attributes.position.count, g = new THREE.BufferGeometry(), junta = k => { const x = new Float32Array([...a.attributes[k].array, ...b.attributes[k].array]); g.setAttribute(k, new THREE.BufferAttribute(x, a.attributes[k].itemSize)); }; ['position', 'normal', 'uv'].forEach(junta); g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + n)]); g.setAttribute('lado', new THREE.BufferAttribute(new Float32Array(n * 2).fill(1, n), 1));
    this.cual = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('cual', this.cual);
    const mat = new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.45 }); mat.onBeforeCompile = s => { s.vertexShader = 'attribute float cual, lado;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n float c_ = lado > 0.5 || cual < 0.0 ? 52.0 : cual; vMapUv = vec2((mod(c_, 13.0) + uv.x) / 13.0, 1.0 - (floor(c_ / 13.0) + 1.0 - uv.y) / 5.0);'); };
    this.malla = new THREE.InstancedMesh(g, mat, max); this.malla.count = 0; this.malla.frustumCulled = false; this.items = new Map(); this.max = max;
  }
  // La carta "clave" va a ese lugar (en el mundo). Si es nueva, sale volando del zapato.
  poner(clave, carta, pos, quat, { desde, espera = 0 } = {}) {
    let c = this.items.get(clave); if (!c) { if (this.items.size >= this.max) return; c = { p: (desde || pos).clone(), q: ACOSTADA(0, false), espera }; this.items.set(clave, c); c.nueva = true; }
    if (c.valor !== undefined && c.valor < 0 && carta >= 0) { c.salta = 1; c.espera = Math.max(c.espera, espera); } c.valor = carta; c.mp = pos.clone(); c.mq = quat.clone(); c.activa = true; return c;
  }
  quitar(prefijo) { for (const k of this.items.keys()) if (k.startsWith(prefijo)) this.items.delete(k); }
  limpiar(prefijo, vivas) { for (const k of this.items.keys()) if (k.startsWith(prefijo) && !vivas.has(k)) this.items.delete(k); }
  update(dt, alLlegar) {
    let i = 0; const k = 1 - Math.exp(-dt * 9); for (const c of this.items.values()) {
      if (c.espera > 0) { c.espera -= dt; if (c.nueva) { continue; } } else { if (c.nueva) { c.nueva = false; alLlegar?.(c.p); } c.p.lerp(c.mp, k); c.q.slerp(c.mq, k); if (c.salta > 0) c.salta = Math.max(0, c.salta - dt * 2.5); }
      _v.copy(c.p); if (c.salta) _v.y += Math.sin(c.salta * Math.PI) * 0.06; this.malla.setMatrixAt(i, _m.compose(_v, c.q, _u)); this.cual.setX(i, c.valor); i++;
    }
    this.malla.count = i; this.malla.instanceMatrix.needsUpdate = true; this.cual.needsUpdate = true;
  }
}

export const DENOM = [[5000, 0x1f9fb8], [1000, 0xd9a92e], [500, 0x7a3fb5], [100, 0x1c1d22], [50, 0xd9702a], [25, 0x2f8a4a], [10, 0x2f62b8], [5, 0xc02a34], [1, 0xe9e6dc]];
export const RF = 0.0195, HF = 0.0066, colorFicha = d => DENOM.find(x => x[0] === d)[1];
export function geoFicha() {
  const cuerpo = new THREE.CylinderGeometry(RF, RF, HF * 0.94, 24), n = cuerpo.attributes.position, raya = new Float32Array(n.count); return Object.assign(cuerpo, { raya, n });
}
let matF = null; export function materialFicha() {
  if (matF) return matF; const tapa = lienzo(256, 128, g => { // izquierda: tapa, derecha: canto
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.fillRect(-7, -64, 14, 20); g.restore(); } g.beginPath(); g.arc(64, 64, 34, 0, 7); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.font = '800 40px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 64, 67); for (let i = 0; i < 8; i++) g.fillRect(128 + i * 16 + 5, 0, 6, 128);
  });
  matF = new THREE.MeshStandardMaterial({ roughness: 0.42, alphaMap: tapa }); matF.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.93, 0.86), texture2D(alphaMap, vAlphaMapUv).g);'); }; return matF;
}
export function mallaFicha() {
  const g = new THREE.CylinderGeometry(RF, RF, HF * 0.95, 26), u = g.attributes.uv, nn = g.attributes.normal; for (let i = 0; i < u.count; i++) u.setX(i, Math.abs(nn.getY(i)) > 0.5 ? u.getX(i) * 0.5 : 0.5 + u.getX(i) * 0.5); return g;
}
export function desglosar(monto) { const r = []; for (const [d] of DENOM) while (monto >= d && r.length < 24) { r.push(d); monto -= d; } return r; }
const _c = new THREE.Color();
export class Fichas {
  constructor(max = 1600) { this.malla = new THREE.InstancedMesh(mallaFicha(), materialFicha(), max); this.malla.setColorAt(0, _c.set(0xffffff)); this.malla.count = 0; this.malla.frustumCulled = false; this.max = max; this.grupos = new Map(); }
  // Montones de una mesa: [{ x, y, z, monto }] en el mundo
  poner(clave, montones) { const f = JSON.stringify(montones); const v = this.grupos.get(clave); if (v?.f === f) return false; this.grupos.set(clave, { f, m: montones }); this.sucio = true; return true; }
  update() {
    if (!this.sucio) return; this.sucio = false; let i = 0; for (const { m } of this.grupos.values()) for (const s of m) { const ds = desglosar(s.monto); for (let k = 0; k < ds.length && i < this.max; k++, i++) { const j = Math.sin(k * 12.9 + s.x * 78) * 0.0012; this.malla.setMatrixAt(i, _m.makeRotationY(k * 2.1 + s.x * 9).setPosition(s.x + j, s.y + HF * (k + 0.5), s.z - j)); this.malla.setColorAt(i, _c.set(colorFicha(ds[k]))); } }
    this.malla.count = i; this.malla.instanceMatrix.needsUpdate = true; this.malla.instanceColor.needsUpdate = true;
  }
}
