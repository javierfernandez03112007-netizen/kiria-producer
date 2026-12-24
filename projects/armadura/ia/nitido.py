"""Rehace al doble de tamaño los recortes que seguido.py --exporta deja en out/ia/sr/base (lo que la cámara mira muy de cerca): sin cuadritos de compresión y con los bordes limpios.

    /opt/mus/bin/python nitido.py        (≈ 7 s por fotograma con 4 núcleos; si se corta, sigue donde iba)

Red: Real-ESRGAN «general x4v3» (BSD), mezclada con su versión que respeta la textura. Pesos: github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general{,-wdn}-x4v3.pth en /root/models/sr."""
import os
import time
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import openvino as ov
import torch
import torch.nn as nn
from openvino import opset13 as op

AQUI = os.path.dirname(os.path.abspath(__file__))
SR = os.path.join(AQUI, '..', 'out', 'ia', 'sr')
M = '/root/models/sr/realesr-general%s-x4v3.pth'


class Red(nn.Module):
    def __init__(self, n=64, c=32, u=4):
        super().__init__()
        b = [nn.Conv2d(3, n, 3, 1, 1), nn.PReLU(n)]
        for _ in range(c):
            b += [nn.Conv2d(n, n, 3, 1, 1), nn.PReLU(n)]
        self.body = nn.ModuleList(b + [nn.Conv2d(n, 3 * u * u, 3, 1, 1)])


def red(limpia=.3):
    a, w = (torch.load(M % v, map_location='cpu', weights_only=True)['params'] for v in ('', '-wdn'))
    r = Red()
    r.load_state_dict({k: limpia * a[k] + (1 - limpia) * w[k] for k in a})
    p = op.parameter([1, 3, -1, -1], np.float32)            # la misma red en OpenVINO: un 15 % más rápida aquí
    o = p
    for m in r.body:
        if isinstance(m, nn.Conv2d):
            o = op.add(op.convolution(o, op.constant(m.weight.detach().numpy()), [1, 1], [1, 1], [1, 1], [1, 1]), op.constant(m.bias.detach().numpy().reshape(1, -1, 1, 1)))
        else:
            o = op.prelu(o, op.constant(m.weight.detach().numpy()))
    return ov.Core().compile_model(ov.Model([op.avg_pool(op.depth_to_space(o, 'depth_first', 4), [2, 2], [0, 0], [0, 0], [2, 2], True)], [p]), 'CPU', {'INFERENCE_PRECISION_HINT': 'f32', 'PERFORMANCE_HINT': 'LATENCY', 'INFERENCE_NUM_THREADS': 4})


def acaba(im, x, o, d):
    o = (o + x.repeat(2, 2).repeat(2, 3))[0]
    o = (np.clip(o, 0, 1).transpose(1, 2, 0)[..., ::-1] * 255 + .5).astype(np.uint8)
    o = cv2.addWeighted(o, .75, cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), .25, 0)
    cv2.imwrite(d + '.tmp.png', o, [cv2.IMWRITE_PNG_COMPRESSION, 1])
    os.rename(d + '.tmp.png', d)


if __name__ == '__main__':
    r, t0, guarda = red(), time.time(), ThreadPoolExecutor(1)
    ORDEN = ('d6', 'd8', '@n9', 'd4a', 'd4b')                      # lo más ampliado, primero
    base = sorted(os.listdir(os.path.join(SR, 'base')), key=lambda v: (ORDEN.index(v.split('_')[0]) if v.split('_')[0] in ORDEN else 9, int(v.split('_')[1])))
    falta = [v for v in base if not os.path.exists(os.path.join(SR, v[:-4] + 'x2.png'))]
    for i, v in enumerate(falta):
        im = cv2.imread(os.path.join(SR, 'base', v))
        x = im[..., ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
        guarda.submit(acaba, im, x, r(x)[0].copy(), os.path.join(SR, v[:-4] + 'x2.png'))
        if i % 10 == 9 or i + 1 == len(falta):
            print('%d/%d · %.0f s' % (i + 1, len(falta), time.time() - t0), flush=True)
    guarda.shutdown()
