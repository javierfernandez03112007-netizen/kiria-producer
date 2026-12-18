"""Profundidad relativa (Depth Anything V2 Large, ONNX) de la foto del cliente.
uso: python3 -I profundidad.py modelo.onnx foto.jpg salida_prefijo alto [alto2 ...]
Guarda <prefijo>_<alto>.npy (disparidad relativa redimensionada al tamaño de la foto) y un PNG para mirar."""
import sys, time
import numpy as np
from PIL import Image
import onnxruntime as ort

mod, foto, pref = sys.argv[1:4]
altos = [int(a) for a in sys.argv[4:]]
img = Image.open(foto).convert('RGB')
W0, H0 = img.size
so = ort.SessionOptions(); so.intra_op_num_threads = 4
s = ort.InferenceSession(mod, so, providers=['CPUExecutionProvider'])
mean = np.array([0.485, 0.456, 0.406], np.float32); std = np.array([0.229, 0.224, 0.225], np.float32)
for h in altos:
    w = int(round(h * W0 / H0 / 14)) * 14
    x = np.asarray(img.resize((w, h), Image.BICUBIC), np.float32) / 255
    x = ((x - mean) / std).transpose(2, 0, 1)[None]
    t0 = time.time()
    d = s.run(None, {'pixel_values': x})[0][0]
    print(h, w, d.shape, round(time.time() - t0, 1), 's', float(d.min()), float(d.max()), flush=True)
    D = np.asarray(Image.fromarray(d.astype(np.float32)).resize((W0, H0), Image.BICUBIC))
    np.save(f'{pref}_{h}.npy', D)
    v = (D - np.percentile(D, 1)) / (np.percentile(D, 99.5) - np.percentile(D, 1))
    Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).save(f'{pref}_{h}.png')
