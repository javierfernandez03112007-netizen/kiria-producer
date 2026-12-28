"""Busca fotogramas «construidos» (engine/intermedios.py) con bordes dentados o restos: un trozo que de repente tiene mucho más detalle fino que ese mismo trozo en el fotograma de antes y en el de después.
    /opt/vis/bin/python engine/dientes.py out/video.mp4 [desde] | carpeta_de_partes    →  fotograma, segundo, nota y sitio (x, y en 1080×1920); y una hoja con los peores en /tmp o donde diga HOJA=…"""
import cv2, glob, numpy as np, os, sys


def lee(ruta):
    if os.path.isdir(ruta):
        for p in sorted(glob.glob(ruta + '/?????_?????.mp4')):
            a = int(os.path.basename(p)[:5]); c = cv2.VideoCapture(p)
            while True:
                ok, y = c.read()
                if not ok: break
                yield a, y; a += 1
    else:
        c = cv2.VideoCapture(ruta); a = 0
        while True:
            ok, y = c.read()
            if not ok: break
            yield a, y; a += 1


def fino(y, B=48):
    """Detalle fino por bloques (sin contar la franja de subtítulos)."""
    g = cv2.cvtColor(y, cv2.COLOR_BGR2GRAY).astype(np.float32); l = np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=1)); l[230:440] = 0; h, w = g.shape; l = np.minimum(l, 60)
    return cv2.resize(l, (w // B, h // B), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':
    B = 48; V = []; ant = []; hist = {}
    for f, y in lee(sys.argv[1]):
        ant.append((f, fino(y, B))); hist[f] = y; hist.pop(f - 3, None)
        if len(ant) > 3: ant.pop(0)
        if len(ant) == 3 and ant[2][0] - ant[0][0] == 2:
            m = np.maximum(ant[0][1], ant[2][1]); d = ant[1][1] - 1.35 * m - 1.2; d = np.maximum(d, 0); s = float(np.sort(d.ravel())[-6:].sum())          # los 6 peores bloques
            if s > 2.5: j, i = np.unravel_index(d.argmax(), d.shape); V.append((s, ant[1][0], i * B + B // 2, j * B + B // 2, hist[ant[1][0]].copy()))
    V.sort(key=lambda v: -v[0]); print(len(V), 'sospechosos'); [print(f'{f} ({f / 30:.2f} s) nota {s:.1f} en {x},{y}') for s, f, x, y, _ in V[:40]]
    if V:
        L = []
        for s, f, x, y, im in V[:24]: a, b = min(max(x - 200, 0), 680), min(max(y - 200, 0), 1520); q = im[b:b + 400, a:a + 400].copy(); cv2.putText(q, f'{f}  {s:.0f}', (6, 26), cv2.FONT_HERSHEY_SIMPLEX, .8, (0, 255, 255), 2); L.append(q)
        while len(L) % 6: L.append(np.zeros_like(L[0]))
        cv2.imwrite(os.environ.get('HOJA', '/tmp/dientes.jpg'), np.vstack([np.hstack(L[i:i + 6]) for i in range(0, len(L), 6)]), [cv2.IMWRITE_JPEG_QUALITY, 88])
