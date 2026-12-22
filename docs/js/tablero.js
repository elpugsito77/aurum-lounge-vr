// Pantallas que se tocan apuntando: se dibujan en un lienzo y sirven igual en los lentes y en la compu.
import * as THREE from 'three';
import { redondo } from './obra.js';
export const ORO = '#e2b85c', CREMA = '#f6ecd6', VINO = '#5c0f20', FUENTE = '"Segoe UI", system-ui, sans-serif', TITULO = 'Georgia, "Times New Roman", serif';
export class Tablero {
  constructor(w, h, px, pintar) {
    this.c = document.createElement('canvas'); this.W = this.c.width = px; this.H = this.c.height = Math.round(px * h / w); this.g = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter;
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, toneMapped: false, fog: false })); this.malla.renderOrder = 20; this.malla.userData.tablero = this; this.zonas = []; this.pintar = pintar; this.sucio = true; this.sobre = -1;
  }
  tocar(uv) { const z = this.en(uv); if (z >= 0) { this.zonas[z].f(); this.sucio = true; return true; } return false; }
  en(uv) { const x = uv.x * this.W, y = (1 - uv.y) * this.H; for (let i = this.zonas.length - 1; i >= 0; i--) { const z = this.zonas[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return i; } return -1; }
  mirar(uv) { const z = uv ? this.en(uv) : -1; if (z !== this.sobre) { this.sobre = z; this.sucio = true; } return z >= 0; }
  update() { if (!this.sucio || !this.malla.visible) return; this.sucio = false; this.zonas = []; this.g.clearRect(0, 0, this.W, this.H); this.pintar(this); if (this.sobre >= this.zonas.length) this.sobre = -1; this.t.needsUpdate = true; }
  marco(titulo) { const g = this.g; g.fillStyle = 'rgba(16,11,14,0.95)'; redondo(g, 4, 4, this.W - 8, this.H - 8, 30); g.fill(); g.strokeStyle = ORO; g.lineWidth = 4; g.stroke(); if (titulo) this.texto(titulo, 40, 50, 38, { color: ORO, fuente: TITULO, peso: 700 }); }
  texto(t, x, y, tam, { color = CREMA, alinear = 'left', peso = 500, fuente = FUENTE, ancho = 0 } = {}) { const g = this.g; g.fillStyle = color; g.textAlign = alinear; g.textBaseline = 'middle'; g.font = `${peso} ${tam}px ${fuente}`; t = String(t); if (ancho) while (t.length > 3 && g.measureText(t).width > ancho) t = t.slice(0, -2).trimEnd() + '…'; g.fillText(t, x, y); }
  parrafo(t, x, y, tam, ancho, o = {}) { const g = this.g; g.font = `${o.peso || 500} ${tam}px ${FUENTE}`; let l = '', n = 0; for (const p of String(t).split(' ')) { if (l && g.measureText(l + ' ' + p).width > ancho) { this.texto(l, x, y + n++ * tam * 1.32, tam, o); g.font = `${o.peso || 500} ${tam}px ${FUENTE}`; l = p; } else l = l ? l + ' ' + p : p; } this.texto(l, x, y + n++ * tam * 1.32, tam, o); return y + n * tam * 1.32; }
  boton(t, x, y, w, h, f, { activo = false, tam = 0, color = null, apagado = false, sub = '', alinear = 'center' } = {}) {
    const g = this.g, i = this.zonas.length, s = this.sobre === i && !apagado; if (!apagado) this.zonas.push({ x, y, w, h, f }); g.globalAlpha = apagado ? 0.4 : 1; g.fillStyle = color || (activo ? ORO : s ? '#4a3228' : '#2a1d20'); redondo(g, x, y, w, h, Math.min(18, h / 3)); g.fill(); g.lineWidth = s ? 4 : 2; g.strokeStyle = s ? '#fff3cf' : activo ? '#fff3cf' : 'rgba(226,184,92,0.5)'; g.stroke();
    tam ||= Math.min(28, h * 0.42); const c = activo ? '#1a1014' : '#fff6e2', cx = alinear === 'left' ? x + 18 : x + w / 2; this.texto(t, cx, y + h / 2 - (sub ? tam * 0.5 : 0), tam, { color: c, alinear, peso: 650, ancho: w - 20 }); if (sub) this.texto(sub, cx, y + h / 2 + tam * 0.62, tam * 0.7, { color: activo ? '#1a1014' : ORO, alinear, ancho: w - 20 }); g.globalAlpha = 1;
  }
}
