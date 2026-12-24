"""Comprobaciones antes de entregar: revisa.py VIDEO  → fotogramas negros, repetidos, parones (≥ 0,5 s casi sin movimiento), cortes y bordes vacíos."""
import subprocess
import sys

import numpy as np

w, h, fps = 180, 320, 24
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-vf', 'scale=%d:%d' % (w, h), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
x = np.frombuffer(r, np.uint8).reshape(-1, h, w).astype(np.float32)
m, d = x.mean((1, 2)), np.abs(np.diff(x, axis=0)).mean((1, 2))
print('%d fotogramas · %.2f s' % (len(x), len(x) / fps))
print('negros:', [round(i / fps, 2) for i in np.where(m < 5)[0]] or 'ninguno')
print('repetidos:', [round(float(i + 1) / fps, 2) for i in np.where(d < 0.02)[0]] or 'ninguno')
c = np.where(d > 20)[0]
print('cortes:', [round(float(i + 1) / fps, 2) for i in c if d[max(0, i - 2):i].max(initial=0) < 12 and d[i + 1:i + 3].max(initial=0) < 12])
q, ini, par = d < 0.45, None, []
for i, v in enumerate(list(q) + [False]):
    if v and ini is None:
        ini = i
    if not v and ini is not None:
        if i - ini >= fps * 0.5:
            par.append('%.2f–%.2f' % (ini / fps, i / fps))
        ini = None
print('parones:', par or 'ninguno')
b = np.stack([x[:, :, 0].mean(1), x[:, :, -1].mean(1), x[:, 0].mean(1)], 1)
print('borde izquierdo/derecho/arriba (mín):', b.min(0).round(1))
