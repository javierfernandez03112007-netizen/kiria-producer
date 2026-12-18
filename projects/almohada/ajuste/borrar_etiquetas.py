"""Borra las etiquetas, líneas y puntos de la foto del cliente con LaMa (ONNX, 512×512) por ventanas a resolución completa.
uso: python3 -I borrar_etiquetas.py lama_fp32.onnx foto.jpg salida.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
import onnxruntime as ort

mod, foto, sal = sys.argv[1:4]
img = Image.open(foto).convert('RGB')
W, H = img.size
m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
cajas = [(425, 228, 730, 303), (790, 444, 1117, 520), (62, 542, 444, 615), (835, 854, 1158, 928), (478, 1036, 869, 1111)]
for c in cajas:
    d.rounded_rectangle((c[0] - 6, c[1] - 6, c[2] + 6, c[3] + 8), radius=42, fill=255)
lineas = [((590, 300), (672, 393)), ((800, 510), (646, 543)), ((250, 612), (250, 677)), ((1034, 515), (1000, 857)), ((475, 678), (655, 1040))]
for a, b in lineas:
    a, b = np.array(a, float), np.array(b, float)
    u = (b - a) / np.linalg.norm(b - a)
    a2, b2 = a - 18 * u, b + 18 * u
    d.line([tuple(a2), tuple(b2)], fill=255, width=21)
for p in [(672, 393), (646, 543), (250, 677), (1034, 515), (475, 678)]:
    d.ellipse((p[0] - 24, p[1] - 24, p[0] + 24, p[1] + 24), fill=255)
mask = np.asarray(m) > 0
# además: todo lo amarillo y su borde blanco
a = np.asarray(img).astype(float)
amar = (a[..., 0] > 150) & (a[..., 1] > 110) & (a[..., 2] < 90) & (a[..., 0] - a[..., 2] > 90)
mask |= ndi.binary_dilation(amar, iterations=9)
Image.fromarray((mask * 255).astype(np.uint8)).save(sal.replace('.png', '_mascara.png'))

so = ort.SessionOptions(); so.intra_op_num_threads = 4
s = ort.InferenceSession(mod, so, providers=['CPUExecutionProvider'])
arr = np.asarray(img).astype(np.float32) / 255
falta = mask.copy()                      # píxeles aún por rellenar
T = 512
# ventanas centradas en cada trozo; en cada una se tapa TODO lo que falta dentro de ella (sin dejar texto a la vista)
lab, n = ndi.label(ndi.binary_dilation(mask, iterations=4))
centros = []
for sl in ndi.find_objects(lab):
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    ny = max(1, int(np.ceil((y1 - y0) / (T * 0.7)))); nx = max(1, int(np.ceil((x1 - x0) / (T * 0.7))))
    for jy in range(ny):
        for jx in range(nx):
            centros.append(((y0 * (2 * ny - 2 * jy - 1) + y1 * (2 * jy + 1)) // (2 * ny), (x0 * (2 * nx - 2 * jx - 1) + x1 * (2 * jx + 1)) // (2 * nx)))
for k, (cy, cx) in enumerate(centros):
    wy0 = int(np.clip(cy - T // 2, 0, H - T)); wx0 = int(np.clip(cx - T // 2, 0, W - T))
    mk = falta[wy0:wy0 + T, wx0:wx0 + T].astype(np.float32)
    if mk.sum() == 0:
        continue
    sub = arr[wy0:wy0 + T, wx0:wx0 + T]
    x = sub.transpose(2, 0, 1)[None].copy()
    x[0][:, mk > 0] = 0
    out = s.run(None, {'image': x, 'mask': mk[None, None]})[0][0].transpose(1, 2, 0)
    if out.max() > 2:
        out = out / 255.0
    out = np.clip(out, 0, 1)
    # sólo se pega lo que está lejos del borde de la ventana (o pegado al borde de la foto)
    yy, xx = np.mgrid[wy0:wy0 + T, wx0:wx0 + T]
    m_in = ((yy - wy0 >= 40) | (wy0 == 0)) & ((wy0 + T - yy > 40) | (wy0 + T == H)) & ((xx - wx0 >= 40) | (wx0 == 0)) & ((wx0 + T - xx > 40) | (wx0 + T == W))
    pega = (mk > 0) & m_in
    w = ndi.gaussian_filter(pega.astype(np.float32), 1.2)[..., None]
    w = np.where(pega[..., None], 1.0, np.clip(w * 1.5, 0, 1) * ndi.binary_dilation(pega, iterations=2)[..., None])
    arr[wy0:wy0 + T, wx0:wx0 + T] = sub * (1 - w) + out * w
    falta[wy0:wy0 + T, wx0:wx0 + T] &= ~pega
    print('ventana', k, (wx0, wy0), int(pega.sum()), 'falta', int(falta.sum()), flush=True)
Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)).save(sal)
print('ok', sal)
