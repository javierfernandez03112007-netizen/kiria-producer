"""Revela y junta pruebas.  /opt/vis/bin/python ve.py salida.jpg columnas a.png b.png …"""
import os, sys; import cv2, numpy as np; R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../..')]
from engine.revelado import abre, resplandor, destello, agx, amplia, vineta
def revela(x, expo=.55): e = x.shape[1] / 1080; return amplia(agx(vineta(destello(resplandor(x, .09, escala=e), .05, escala=e), .28), expo, 1.18, 1.16), x.shape[1], x.shape[0])
if __name__ == '__main__':
    L = [(revela(abre(p)[0], float(os.environ.get('EXPO', .55))) * 255).clip(0, 255).astype(np.uint8)[..., ::-1] for p in sys.argv[3:] if not p.endswith('_n.png')]; n = int(sys.argv[2])
    while len(L) % n: L.append(np.zeros_like(L[0]))
    cv2.imwrite(sys.argv[1], np.vstack([np.hstack(L[i:i + n]) for i in range(0, len(L), n)]), [cv2.IMWRITE_JPEG_QUALITY, 92])
