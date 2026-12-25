"""Recorte fino (0–1) de la persona, el traje o el guante, para mover cada cosa en su capa. Modelo libre BiRefNet lite (licencia MIT) en /root/models/seg/birefnet_lite.onnx
(https://huggingface.co/onnx-community/BiRefNet_lite-ONNX).

    /opt/mus/bin/python mate.py n12_p:0:72 n2_p:96:120:2 v9_p:18 …      hace esos fotogramas del clip y los deja en out/ia/mate/<clip>_<n>.png (≈ 5–10 s cada uno)
Luego se leen con lee('n12_p', 4) desde cualquier Python.
"""
import os
import subprocess
import sys

import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, '..', 'out', 'ia')
DIR = os.path.join(OUT, 'mate')
LADO = int(os.environ.get('LADO', 1024))


def lee(clip, n):
    f = os.path.join(DIR, '%s_%03d.png' % (clip, n))
    m = cv2.imread(f, 0)
    if m is None:
        raise SystemExit('falta el recorte: /opt/mus/bin/python mate.py %s:%d' % (clip, n))
    return m.astype(np.float32) / 255


def red():
    import openvino as ov
    core = ov.Core()
    core.set_property({'CACHE_DIR': '/root/models/seg/cache'})
    mod = core.read_model('/root/models/seg/birefnet_lite.onnx')
    if LADO != 1024:
        mod.reshape([1, 3, LADO, LADO])
    return core.compile_model(mod, 'CPU', {'PERFORMANCE_HINT': 'LATENCY'})


def mate(m, im):
    h, w = im.shape[:2]
    e = cv2.resize(im, (LADO, LADO), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255
    e = ((e - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype(np.float32)
    d = m(e)[m.output(len(m.outputs) - 1)][0, 0]
    if d.min() < -.01 or d.max() > 1.01:
        d = 1 / (1 + np.exp(-d))
    return np.clip(cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC), 0, 1)


if __name__ == '__main__':
    os.makedirs(DIR, exist_ok=True)
    m = None
    for a in sys.argv[1:]:
        c, *q = a.split(':')
        q = [int(v) for v in q]
        ns = range(q[0], (q[1] if len(q) > 1 else q[0]) + 1, q[2] if len(q) > 2 else 1)
        ns = [n for n in ns if not os.path.exists(os.path.join(DIR, '%s_%03d.png' % (c, n)))]
        if not ns:
            continue
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, c + '.mp4'), '-vf', 'fps=24,scale=1080:1920:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
        v = np.frombuffer(r, np.uint8).reshape(-1, 1920, 1080, 3)
        m = m or red()
        for n in ns:
            cv2.imwrite(os.path.join(DIR, '%s_%03d.png' % (c, n)), (mate(m, v[min(n, len(v) - 1)]) * 255 + .5).astype(np.uint8))
            print(c, n, flush=True)
