"""Separa en capas el final del plano del dron (n2_p, fotogramas 100–120): el guante (con su recorte), sus chorros y él sin el guante delante. Lo usa el enlace «toque» de enlaces.py.

    /opt/mus/bin/python mate.py n2_p:100:120      (antes: el recorte de las dos figuras juntas)
    /opt/vis/bin/python separa.py                 deja out/ia/toque/{guante,el,chorro}_NNN.png
"""
import os
import subprocess
import sys
from multiprocessing import get_context

import cv2
import numpy as np

import mate

SAL = os.path.join(mate.OUT, 'toque')
# frontera entre el guante y él en el fotograma 120 (a la izquierda y debajo, el guante)
FRONTERA = [(494, 742), (495, 750), (487, 768), (476, 792), (464, 814), (457, 836), (452, 860), (451, 891), (450, 912), (449, 926), (451, 948), (461, 966), (479, 980), (500, 985), (515, 976), (527, 967), (545, 961), (565, 959), (584, 967),
            (595, 987), (596, 1008), (581, 1032), (561, 1051), (543, 1064), (530, 1092), (501, 1118), (475, 1136), (441, 1153), (410, 1166)]
LADO = [(-90, 0), (489, 0), (489, 735)] + FRONTERA + [(405, 1400), (405, 1990), (-90, 1990)]


def video():
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(mate.OUT, 'n2_p.mp4'), '-vf', 'fps=24,scale=1080:1920:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 1920, 1080, 3)


def sigue(v):
    """Afín del guante del fotograma 120 a cada uno."""
    m = np.zeros((1920, 1080), np.uint8)
    cv2.fillPoly(m, [np.int32([(0, 1080), (140, 1000), (140, 850), (300, 720), (489, 725), (450, 900), (590, 965), (585, 1040), (420, 1160), (330, 1400), (240, 1720), (0, 1760)])], 255)
    s, cl = cv2.SIFT_create(2500, contrastThreshold=.01), cv2.createCLAHE(2, (8, 8))
    kd = [s.detectAndCompute(cl.apply(cv2.cvtColor(q, cv2.COLOR_BGR2GRAY)), m) for q in v]
    r, bf = [], cv2.BFMatcher()
    for k, d in kd:
        ok = [a for a, b in bf.knnMatch(kd[-1][1], d, k=2) if a.distance < .72 * b.distance]
        r.append(cv2.estimateAffinePartial2D(np.float32([kd[-1][0][a.queryIdx].pt for a in ok]), np.float32([k[a.trainIdx].pt for a in ok]), ransacReprojThreshold=2)[0])
    return np.array(r)


def uno(a):
    n, im, M = a
    cv2.setNumThreads(1)
    m = mate.lee('n2_p', n)
    q = 4                                                   # el polígono, con decimales
    pol = (M[:, :2] @ np.float64(LADO).T).T + M[:, 2]
    fr = (M[:, :2] @ np.float64(FRONTERA).T).T + M[:, 2]
    lado = np.zeros((1920, 1080), np.uint8)
    cv2.fillPoly(lado, [np.int32(pol * 2 ** q)], 255, cv2.LINE_AA, q)
    # la frontera se ajusta sola al borde de verdad en una banda estrecha
    banda = np.zeros_like(lado)
    cv2.polylines(banda, [np.int32(fr * 2 ** q)], False, 255, 13, cv2.LINE_AA, q)
    x0, y0, x1, y1 = 330, 640, 720, 1260
    g = np.where(lado > 127, cv2.GC_FGD, cv2.GC_BGD).astype(np.uint8)
    g[banda > 127] = np.where(lado[banda > 127] > 127, cv2.GC_PR_FGD, cv2.GC_PR_BGD)
    z = (np.clip(im[y0:y1, x0:x1] / 255., 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)
    gz = g[y0:y1, x0:x1].copy()
    cv2.grabCut(z, gz, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    f = lado.copy()
    fz = np.isin(gz, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8) * 255
    fz = cv2.morphologyEx(cv2.medianBlur(fz, 5), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    f[y0:y1, x0:x1] = np.where(banda[y0:y1, x0:x1] > 127, fz, f[y0:y1, x0:x1])
    a = np.minimum(m, cv2.GaussianBlur(f.astype(np.float32) / 255, (0, 0), 1.0))
    # él sin el guante: lo que tapaba se rellena con lo de alrededor, muy suave (es negro)
    tapa = cv2.dilate((a > .02).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    cuerpo = (m > .5) & (f < 128)
    tapa[cv2.erode(cuerpo.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
    chor = np.zeros_like(lado)                              # la llama del codo y su resplandor
    cv2.fillPoly(chor, [np.int32([(0, 1180), (130, 1180), (420, 1500), (420, 1920), (0, 1920)])], 255)
    # el relleno: lo negro de alrededor (ni él, ni el guante, ni la llama), promediado muy ancho
    libre = cv2.erode(((m < .02) & (chor < 1)).astype(np.uint8), np.ones((25, 25), np.uint8)).astype(np.float32)
    s4, l4 = cv2.resize(im.astype(np.float32) * libre[..., None], (270, 480), interpolation=cv2.INTER_AREA), cv2.resize(libre, (270, 480), interpolation=cv2.INTER_AREA)
    num, den = np.zeros_like(s4), np.zeros_like(l4)
    for g_, w_ in ((10, 1), (28, .05), (80, .002)):
        num, den = num + w_ * cv2.GaussianBlur(s4, (0, 0), g_), den + w_ * cv2.GaussianBlur(l4, (0, 0), g_)
    r4 = cv2.resize(num / np.maximum(den, 1e-6)[..., None], (1080, 1920), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    rel = r4 + np.random.default_rng(n).normal(0, .8, (1920, 1080, 1)).astype(np.float32)
    k = cv2.GaussianBlur(tapa.astype(np.float32) / 255, (0, 0), 2.2)[..., None]
    k = np.maximum(k, (tapa[..., None] > 0) * (a[..., None] > .02))
    kc = cv2.GaussianBlur(chor.astype(np.float32) / 255, (0, 0), 40)[..., None]
    sin = im * (1 - k) + rel * k
    lin = lambda x: (np.clip(x, 0, 255) / 255) ** 2.2
    ch = np.clip(lin(sin) - lin(r4), 0, 1) * kc             # solo la luz que añade
    el = sin * (1 - kc) + rel * kc
    # el metal limpio de lo que se cuela por el borde: el color, llevado hacia fuera desde dentro
    den = cv2.erode((a > .97).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32)
    s, w = cv2.GaussianBlur(im.astype(np.float32) * den[..., None], (0, 0), 2.5), cv2.GaussianBlur(den, (0, 0), 2.5)[..., None]
    gu = np.where(den[..., None] > 0, im, np.where(w > 1e-3, s / np.maximum(w, 1e-3), im))
    cv2.imwrite(os.path.join(SAL, 'guante_%03d.png' % n), np.dstack([np.clip(gu + .5, 0, 255), a * 255 + .5]).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])
    cv2.imwrite(os.path.join(SAL, 'el_%03d.png' % n), np.clip(el + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])
    cv2.imwrite(os.path.join(SAL, 'chorro_%03d.png' % n), (ch ** (1 / 2.2) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])
    return n


if __name__ == '__main__':
    os.makedirs(SAL, exist_ok=True)
    v = video()[100:121]
    if not os.path.exists(os.path.join(SAL, 'M.npy')):
        np.save(os.path.join(SAL, 'M.npy'), sigue(v))
    M = np.load(os.path.join(SAL, 'M.npy'))
    ns = [int(a) for a in sys.argv[1:]] or range(100, 121)
    with get_context('spawn').Pool(min(3, len(ns))) as p:      # con fork se queda colgado: OpenCV ya ha abierto sus hilos
        for n in p.imap(uno, [(n, v[n - 100], M[n - 100]) for n in ns], chunksize=1):
            print(n, flush=True)
