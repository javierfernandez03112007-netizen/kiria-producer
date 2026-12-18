"""Superpone el render (silueta y costura blanco/gris + sombreado) sobre la foto del cliente."""
import sys, json
sys.path.insert(0, '/home/user/kiria-producer/projects/almohada/blender')
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import camara


def etiquetas(mod, p, esc=0.5):
    C, D = camara.rayos(p, esc)
    t = camara.trazar(mod.sdf, C, D, mod.CAJA)
    hit = np.isfinite(t)
    P = C + D[hit] * t[hit][:, None]
    lab = np.zeros(t.shape, np.uint8)
    blanco = mod.es_blanco(P[:, 0], P[:, 1], P[:, 2])
    lab[hit] = np.where(blanco, 1, 2)
    n = camara.normales(mod.sdf, P)
    luz = np.array([-0.45, 0.35, 0.82]); luz /= np.linalg.norm(luz)
    sh = np.zeros(t.shape); sh[hit] = 0.25 + 0.75 * np.clip(n @ luz, 0, 1)
    return lab, sh


def superponer(mod, p, salida, esc=0.5, recorte=(100, 230, 1120, 990)):
    lab, sh = etiquetas(mod, p, esc)
    foto = Image.open('/home/user/kiria-producer/projects/almohada/assets/ref/producto_cliente.jpg').convert('RGB')
    foto = np.asarray(foto.resize(lab.shape[::-1], Image.LANCZOS)).astype(float)
    seg = np.load('seg.npy')
    hs, ws = lab.shape
    yy = np.minimum(((np.arange(hs) + 0.5) / esc).astype(int), camara.H0 - 1)
    xx = np.minimum(((np.arange(ws) + 0.5) / esc).astype(int), camara.W0 - 1)
    ref = seg[yy][:, xx]
    # izquierda: foto con los bordes del modelo (rojo silueta, amarillo costura)
    o = foto.copy() * 0.85
    sil = lab > 0
    bs = sil ^ ndi.binary_erosion(sil)
    bw = (lab == 1) ^ ndi.binary_erosion(lab == 1)
    o[ndi.binary_dilation(bs)] = [255, 40, 40]
    o[bw & ~bs] = [255, 220, 0]
    # derecha: render sombreado con los bordes de la foto (cian silueta, verde costura)
    r = np.stack([sh * 235, sh * 235, sh * 240], -1)
    r[lab == 2] *= 0.45
    r[lab == 0] = [20, 30, 70]
    rs = (ref == 1) | (ref == 2)
    e1 = rs ^ ndi.binary_erosion(rs)
    e2 = (ref == 1) ^ ndi.binary_erosion(ref == 1)
    r[ndi.binary_dilation(e1) & (ref != 3)] = [0, 230, 255]
    r[e2 & ~e1 & (ref != 3)] = [60, 255, 60]
    x0, y0, x1, y1 = [int(round(c * esc)) for c in recorte]
    a = o[y0:y1, x0:x1]; b = r[y0:y1, x0:x1]
    out = np.concatenate([a, np.full((a.shape[0], 8, 3), 255.0), b], 1)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(salida)


if __name__ == '__main__':
    import importlib
    mod = importlib.import_module(sys.argv[1])
    p = json.load(open(sys.argv[2]))
    superponer(mod, p, sys.argv[3])
