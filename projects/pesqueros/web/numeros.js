// Textura con las cifras de los costados («PP-0001»): 12 casillas (0–9, P y guion).
import { THREE, U } from './motor.js';
export async function numeros() {
  await document.fonts.load('100px Rotulo'); const c = document.createElement('canvas'), n = 12, w = 128, h = 192; c.width = n * w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '176px Rotulo';
  [...'0123456789P-'].forEach((q, i) => { x.save(); x.translate((i + .5) * w, h * .53); const m = x.measureText(q).width; if (m > w * .9) x.scale(w * .9 / m, 1); x.fillText(q, 0, 0); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; U.tNum.value = t; return t;
}
