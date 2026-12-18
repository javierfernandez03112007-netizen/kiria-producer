"""Nube 3D de la almohada con la profundidad métrica de Depth Pro y su focal; plano del suelo y medidas."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
z = np.load('dpro_raw.npz')
D = z['arr_0'][0]; fpx = float(z['arr_1'].ravel()[0])
H0, W0 = 1191, 1246
D = np.asarray(Image.fromarray(D.astype(np.float32)).resize((W0, H0), Image.BILINEAR))
f = fpx * W0 / 1536.0
print('focal (px de la foto)', round(f, 1), 'fov', round(np.degrees(2 * np.arctan(W0 / 2 / f)), 1))
np.save('dpro_prof.npy', D)
seg = np.load('seg4.npy'); obj = seg > 0
inner = ndi.binary_erosion(obj, iterations=4)
cx, cy = W0 / 2, H0 / 2
vv, uu = np.where(inner)
Z = D[vv, uu]
P = np.c_[(uu - cx) * Z / f, -(vv - cy) * Z / f, Z]          # x derecha, y arriba, z hacia delante (cámara)
print('profundidad almohada', np.percentile(Z, [1, 50, 99]).round(3))
# suelo: fondo cerca de la almohada (anillo) -> plano
ring = ndi.binary_dilation(obj, iterations=60) & ~ndi.binary_dilation(obj, iterations=15)
ring[:250] = False; ring[1000:] = False
vb, ub = np.where(ring)
Zb = D[vb, ub]
Q = np.c_[(ub - cx) * Zb / f, -(vb - cy) * Zb / f, Zb]
c0 = Q.mean(0); _, sv, vt = np.linalg.svd(Q - c0, full_matrices=False); n = vt[2]
if n[1] < 0: n = -n
print('plano del fondo: normal', n.round(3), 'residuo rms', round(float(np.sqrt(np.mean(((Q - c0) @ n) ** 2))), 4))
h = (P - c0) @ n
print('altura sobre ese plano: p1/p50/p99', np.percentile(h, [1, 50, 99]).round(3))
np.savez('dpro_nube.npz', P=P, h=h, n=n, c0=c0, f=f, uu=uu, vv=vv)
