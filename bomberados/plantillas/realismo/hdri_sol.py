"""Mide el sol de un HDRI (dirección, elevación e irradiancia) para poner la DirectionalLight con la intensidad física
correcta (realismo.js recorta el sol del HDRI y lo sustituye por una luz con sombras).
    python3 bomberados/plantillas/realismo/hdri_sol.py wide_street_01 [recorte=24]
"""
import math, os, re, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))

def leer(path):
    f = open(path, 'rb').read(); i = f.index(b'\n\n'); rest = f[i + 2:]
    line, rest = rest.split(b'\n', 1); m = re.match(r'-Y (\d+) \+X (\d+)', line.decode()); H, W = int(m[1]), int(m[2])
    data = np.zeros((H, W, 4), np.uint8); p = 0
    for y in range(H):
        p += 4
        for c in range(4):
            x = 0
            while x < W:
                n = rest[p]; p += 1
                if n > 128:
                    n -= 128; data[y, x:x + n, c] = rest[p]; p += 1
                else:
                    data[y, x:x + n, c] = np.frombuffer(rest[p:p + n], np.uint8); p += n
                x += n
    e = data[..., 3].astype(np.int32)
    return data[..., :3] * np.ldexp(1.0, e - 136)[..., None]

def medir(nombre, recorte=24.0):
    rgb = leer(os.path.join(HERE, 'cache', 'ph', 'hdri', nombre + '_2k.hdr')); H, W, _ = rgb.shape
    th = (0.5 - (np.arange(H) + 0.5) / H) * math.pi                   # elevación de cada fila
    dOm = (2 * math.pi / W) * (math.pi / H) * np.cos(th)[:, None]      # ángulo sólido de cada píxel
    mx = rgb.max(2); sol = mx > recorte
    E = ((rgb - np.minimum(rgb, recorte * rgb / np.maximum(mx, 1e-9)[..., None])) * dOm[..., None])[sol].sum(0)  # energía recortada
    y, x = np.unravel_index(mx.argmax(), mx.shape)
    clip = np.minimum(rgb, recorte); up = th > 0
    Ecielo = (clip.mean(2)[up] * (dOm * np.sin(th)[:, None])[up]).sum()   # irradiancia del cielo sobre el suelo
    return {'elev': math.degrees(th[y]), 'E_sol': E.tolist(), 'E_sol_lum': float(E @ [0.2126, 0.7152, 0.0722]),
            'E_cielo_horiz': float(Ecielo), 'col': (E / E.max()).round(3).tolist()}

if __name__ == '__main__':
    print(medir(sys.argv[1] if len(sys.argv) > 1 else 'wide_street_01', float(sys.argv[2]) if len(sys.argv) > 2 else 24.0))
