"""Vista de un estado del ajuste v4: foto limpia con bordes del modelo | render sombreado con bordes de la foto | profundidad foto vs modelo."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import camara, ver, ajuste_m4 as A

e = json.load(open(sys.argv[1])); sal = sys.argv[2]; esc = 0.5
m = A.modelo_de(e, g=0.002)
p = e['cam']
lab, sh = ver.etiquetas(m, p, esc)
C, D = camara.rayos(p, esc)
t = camara.trazar(m.sdf, C, D, m.CAJA)
_, F, _, _ = camara.base_camara(p)
hit = np.isfinite(t)
z = np.where(hit, t * (D @ F), np.inf)
hs, ws = lab.shape
yy = np.minimum(((np.arange(hs) + 0.5) / esc).astype(int), camara.H0 - 1)
xx = np.minimum(((np.arange(ws) + 0.5) / esc).astype(int), camara.W0 - 1)
ref = np.load('seg4.npy')[yy][:, xx]
prof = ndi.gaussian_filter(np.load('profl_770.npy'), 2)[yy][:, xx]
foto = np.asarray(Image.open('foto_limpia.png').convert('RGB').resize((ws, hs), Image.LANCZOS)).astype(float)
o = foto * 0.85
sil = lab > 0
bs = sil ^ ndi.binary_erosion(sil); bw = (lab == 1) ^ ndi.binary_erosion(lab == 1)
o[ndi.binary_dilation(bs)] = [255, 40, 40]; o[bw & ~bs] = [255, 220, 0]
r = np.stack([sh * 235, sh * 235, sh * 240], -1); r[lab == 2] *= 0.45; r[lab == 0] = [20, 30, 70]
rs = ref > 0
e1 = rs ^ ndi.binary_erosion(rs); e2 = (ref == 1) ^ ndi.binary_erosion(ref == 1)
r[ndi.binary_dilation(e1)] = [0, 230, 255]; r[e2 & ~e1] = [60, 255, 60]
# profundidad: ajustar α, β y mostrar las dos con la misma escala
usa = hit & rs
w = np.zeros(t.shape); w[hit] = 1 / z[hit]
Am = np.stack([w[usa], np.ones(usa.sum())], 1)
(al, be), *_ = np.linalg.lstsq(Am, prof[usa], rcond=None)
pred = al * w + be
lo, hi = np.percentile(prof[rs], 1), np.percentile(prof[rs], 99.5)
def gris(a, m_):
    g = np.clip((a - lo) / (hi - lo), 0, 1) * 255
    g = np.where(m_, g, 30)
    return np.stack([g] * 3, -1)
dif = np.where(usa, prof - pred, 0) / (hi - lo)
dd = np.stack([np.clip(128 + dif * 600, 0, 255), np.full(dif.shape, 128.0), np.clip(128 - dif * 600, 0, 255)], -1)
dd[~usa] = 30
c = (int(60 * esc), int(200 * esc), int(1180 * esc), int(1000 * esc))
pan = [o, r, gris(prof, rs), gris(pred, hit), dd]
pan = [x[c[1]:c[3], c[0]:c[2]] for x in pan]
top = np.concatenate([pan[0], np.full((pan[0].shape[0], 6, 3), 255.0), pan[1]], 1)
bot = np.concatenate([pan[2], np.full((pan[0].shape[0], 6, 3), 255.0), pan[3]], 1)
out = np.concatenate([top, np.full((6, top.shape[1], 3), 255.0), bot], 0)
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(sal)
Image.fromarray(np.clip(pan[4], 0, 255).astype(np.uint8)).save(sal.replace('.png', '_dif.png'))
print(A.coste_estado(e, True))
print({k: round(v, 3) for k, v in p.items()})
