"""«La IA en la calle»: la SILUETA de Javi y el MOVIMIENTO del fondo en la presentación, para poner los títulos grandes DETRÁS de él
(«GRANADA», «IA») pegados a la calle mientras la cámara se acerca.

  · silueta, en dos modelos (se bajan aparte a /root/models/seg/, NO van en el repo), lo lento, guardado tal cual por fotograma:
      – U²-Net de personas (u2net_human_seg.onnx) sobre un recorte alrededor de él → out/mask/u%04d.png: el borde fino (pelo,
        dedos, el micro), pero se «pega» a la gente que pasa por detrás cuando la toca en la imagen (junto al hombro, el cuello);
      – SAM (vit_b cuantizado) con una caja y dos puntos sobre él (cara y pecho) → out/mask/s%04d.png: separa a CADA persona, así
        que dice cuál es Javi; su borde es basto (sale a ¼ de resolución), por eso solo sirve de límite: la silueta de U²-Net
        dentro de la de SAM ensanchada 12 px (cabe el pelo; la gente de detrás queda fuera);
  · refinado (rápido, se puede repetir solo): U²-Net dentro del límite de SAM, apretada (0,25–0,75: fuera los restos flojos),
    ajustada a los bordes de la imagen con un filtro guiado (radio 4) y suavizada con los fotogramas vecinos (0,2 · 0,6 · 0,2) para
    que no tiemble → out/mask/m%04d.png. OJO: el filtro guiado de OpenCV con guía EN COLOR en 0–1 y eps pequeño degenera en un
    desenfoque (la matriz de covarianzas no se invierte bien en float32): el borde pasaba de 5 a más de 14 px y dejaba un halo de
    calle alrededor del pelo y una raya del color del título dentro del jersey. Con la guía en 0–255 (eps 10) sale nítido;
  · fondo, uno por título: la calle de SU zona (sin él), con Lucas-Kanade fotograma a fotograma (con ida y vuelta) y una semejanza
    (escala + giro + desplazamiento) con RANSAC → out/track_<título>.json (matrices 2 × 3 que llevan su fotograma de referencia a
    cada fotograma). Local y no de toda la imagen: el suelo (lleno de baldosas, muy cerca) se mueve mucho más que las fachadas, y
    una transformación de toda la imagen se iba con él (hasta 60 px de error en las fachadas en un segundo; local: 4–8 px).

    python3 mascara.py              (≈ 20 min con 4 núcleos: los dos modelos, el refinado y el fondo)
    python3 mascara.py --refinar    (solo el refinado y el fondo, con los modelos ya pasados)
    python3 mascara.py --fondo      (solo el seguimiento: p. ej. al mover un título)
    curl -L -o /root/models/seg/u2net_human_seg.onnx https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net_human_seg.onnx
    (igual con vit_b-encoder-quant.onnx y vit_b-decoder-quant.onnx)
"""
import json
import os
import sys
import time

import cv2
import numpy as np

from compose_presentacion import H, N, ROOT, TITULOS, W, decoder

SEG = os.environ.get("SEG", "/root/models/seg")
OUT = os.path.join(ROOT, "out", "mask")
S = 1024 / max(W, H)                                      # SAM trabaja con el lado largo a 1024 (y relleno hasta 1024 × 1024)
NW, NH = int(W * S + 0.5), int(H * S + 0.5)
HOLGURA = 12                                              # px que se ensancha la silueta de SAM (el pelo rizado cabe)
HOLGURA_CUERPO = 4                                        # … pero del mentón para abajo solo 4 px: ahí no hay pelo y sí gente detrás
APRIETA = (0.25, 0.75)                                    # el paso de U²-Net de 0 a 1, apretado a este tramo
GUIA_R, GUIA_EPS = 4, 10.0                                # filtro guiado, con la guía en 0–255: radio y suavidad (en unidades de 0–255²)
VECINOS = (0.2, 0.6, 0.2)                                 # suavizado en el tiempo


def modelos():
    import onnxruntime as ort
    cpu = ["CPUExecutionProvider"]
    return (ort.InferenceSession(os.path.join(SEG, "u2net_human_seg.onnx"), providers=cpu),
            ort.InferenceSession(os.path.join(SEG, "vit_b-encoder-quant.onnx"), providers=cpu),
            ort.InferenceSession(os.path.join(SEG, "vit_b-decoder-quant.onnx"), providers=cpu))


def u2net(U2, rgb):
    x = cv2.resize(rgb, (320, 320), interpolation=cv2.INTER_AREA).astype(np.float32)
    x = x / max(float(x.max()), 1e-6)
    x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
    o = U2.run(None, {U2.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    o = (o - o.min()) / (o.max() - o.min() + 1e-9)
    return cv2.resize(o, (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_CUBIC).clip(0, 1)


def sam(E, D, rgb, box, puntos):
    """La silueta de la persona que señalan la caja y los puntos, como «logits» (> 0 = es ella), a tamaño completo.
    El decodificador exportado escala mal su salida a tamaño completo (sale desplazada), así que se usa la de ¼ y se escala aquí."""
    x = np.zeros((1024, 1024, 3), np.float32)
    x[:NH, :NW] = (cv2.resize(rgb, (NW, NH), interpolation=cv2.INTER_AREA).astype(np.float32) - (123.675, 116.28, 103.53)) / (58.395, 57.12, 57.375)
    emb = E.run(None, {"x": x.transpose(2, 0, 1)[None]})[0]
    c = np.array(list(puntos) + [box[:2], box[2:]], np.float32)[None] * S
    l = np.array([[1] * len(puntos) + [2, 3]], np.float32)
    _, _, low = D.run(None, {"image_embeddings": emb, "point_coords": c, "point_labels": l, "mask_input": np.zeros((1, 1, 256, 256), np.float32),
                             "has_mask_input": np.zeros(1, np.float32), "orig_im_size": np.array([H, W], np.float32)})
    lg = cv2.resize(low[0, 0], (1024, 1024), interpolation=cv2.INTER_LINEAR)[:NH, :NW]
    return cv2.resize(lg, (W, H), interpolation=cv2.INTER_LINEAR)


def caja(m, mx=1.5, my=1.15, extra=80):
    ys, xs = np.where(m > 0.5)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx, cy, w, h = (x0 + x1) // 2, (y0 + y1) // 2, int((x1 - x0) * mx) + extra, int((y1 - y0) * my) + extra
    return max(0, cx - w // 2), max(0, cy - h // 2), min(W, cx + w // 2), min(H, cy + h // 2)


def siluetas():
    """Los dos modelos, fotograma a fotograma → out/mask/u%04d.png (U²-Net) y s%04d.png (el límite de SAM)."""
    U2, E, D = modelos()
    dec, prev, t0 = decoder(), None, time.time()
    for fi in range(N):
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        rgb = cv2.cvtColor(np.frombuffer(buf, np.uint8).reshape(H, W, 3), cv2.COLOR_BGR2RGB)
        X0, Y0, X1, Y1 = caja(prev if prev is not None else u2net(U2, rgb))
        u = np.zeros((H, W), np.float32)
        u[Y0:Y1, X0:X1] = u2net(U2, rgb[Y0:Y1, X0:X1])
        # solo la mancha más grande (él y lo que le toque), con margen para el borde suave
        n, lab, st, _ = cv2.connectedComponentsWithStats((u > 0.5).astype(np.uint8), 8)
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        u *= cv2.dilate((lab == big).astype(np.uint8), np.ones((31, 31), np.uint8)).astype(np.float32)
        # quién es él: SAM con su caja y dos puntos (la cara, arriba en medio; el pecho, a un tercio de la altura)
        ys, xs = np.where(lab == big)
        y0, y1 = ys.min(), ys.max()
        cara = [float(np.median(xs[ys < y0 + 120])), y0 + 70.0]
        pecho = [float(np.median(xs)), y0 + (y1 - y0) * 0.3]
        box = np.array([xs.min() - 20, y0 - 20, xs.max() + 20, y1 + 20], np.float32)
        suyo = (sam(E, D, rgb, box, [cara, pecho]) > 0).astype(np.uint8)
        lim = cv2.GaussianBlur(cv2.dilate(suyo, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * HOLGURA + 1,) * 2)).astype(np.float32), (0, 0), 4)
        prev = u * lim
        cv2.imwrite(os.path.join(OUT, f"u{fi:04d}.png"), (u * 255 + 0.5).astype(np.uint8))
        cv2.imwrite(os.path.join(OUT, f"s{fi:04d}.png"), (lim * 255 + 0.5).astype(np.uint8))
        if fi % 20 == 0:
            print(f"  {fi}/{N} · {time.time() - t0:.0f} s", flush=True)
    dec.kill()


def limite(s):
    """El límite de SAM con la holgura según la altura: 12 px en la cabeza (el pelo rizado), 4 px del mentón para abajo (hombros y
    cuello, donde se pegaba la gente que pasa por detrás). s%04d.png guarda la silueta de SAM ya ensanchada 12 px y difuminada: se
    recupera la de SAM estrechándola otra vez."""
    e = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
    suyo = cv2.erode((s > 127).astype(np.uint8), e(HOLGURA))
    ys = np.where(suyo.any(1))[0]
    if len(ys) == 0:
        return s.astype(np.float32) / 255
    y0 = ys[0]
    anchos = suyo[y0:y0 + 600].sum(1).astype(np.float32)
    alto = 1.25 * float(np.median(anchos[:60]))           # primera idea del alto de la cabeza (con el pelo ≈ 1,25 veces su ancho)…
    for _ in range(2):                                    # … y su ancho de verdad: lo más ancho entre el 20 y el 60 % de su alto
        a, b = int(0.2 * alto), max(int(0.2 * alto) + 4, int(0.6 * alto))
        alto = 1.25 * float(np.percentile(anchos[a:b], 80))
    wy = np.clip((y0 + 1.1 * alto - np.arange(H)) / (0.35 * alto), 0, 1).astype(np.float32)[:, None]   # 1 hasta ¾ de la cabeza, 0 en el mentón
    grande = cv2.GaussianBlur(cv2.dilate(suyo, e(HOLGURA)).astype(np.float32), (0, 0), 4)
    chico = cv2.GaussianBlur(cv2.dilate(suyo, e(HOLGURA_CUERPO)).astype(np.float32), (0, 0), 2)
    return chico + (grande - chico) * wy


def filtro_guiado(I, p, r, eps):
    """Filtro guiado con guía EN COLOR (He et al. 2010), el mismo que cv2.ximgproc.guidedFilter, para cuando OpenCV viene sin «contrib»
    (aquí: opencv-python-headless 5.1). I: guía H × W × 3 en 0–255; p: la silueta en 0–1; eps se suma a las varianzas (unidades de 0–255²).
    La inversa de la matriz de covarianzas 3 × 3 de cada píxel, por cofactores y en float64 (en float32 se pierde precisión)."""
    k = (2 * r + 1, 2 * r + 1)
    f = lambda x: cv2.boxFilter(x, cv2.CV_64F, k, normalize=True, borderType=cv2.BORDER_REFLECT)
    I = I.astype(np.float64)
    p = p.astype(np.float64)
    m = [f(I[..., c]) for c in range(3)]
    mp = f(p)
    cp = [f(I[..., c] * p) - m[c] * mp for c in range(3)]
    v = lambda a, b: f(I[..., a] * I[..., b]) - m[a] * m[b]
    s00, s11, s22 = v(0, 0) + eps, v(1, 1) + eps, v(2, 2) + eps
    s01, s02, s12 = v(0, 1), v(0, 2), v(1, 2)
    c00, c01, c02 = s11 * s22 - s12 * s12, s02 * s12 - s01 * s22, s01 * s12 - s02 * s11
    c11, c12, c22 = s00 * s22 - s02 * s02, s01 * s02 - s00 * s12, s00 * s11 - s01 * s01
    det = s00 * c00 + s01 * c01 + s02 * c02
    a0 = (c00 * cp[0] + c01 * cp[1] + c02 * cp[2]) / det
    a1 = (c01 * cp[0] + c11 * cp[1] + c12 * cp[2]) / det
    a2 = (c02 * cp[0] + c12 * cp[1] + c22 * cp[2]) / det
    b = mp - a0 * m[0] - a1 * m[1] - a2 * m[2]
    return (f(a0) * I[..., 0] + f(a1) * I[..., 1] + f(a2) * I[..., 2] + f(b)).astype(np.float32)


def guiado(guia, m):
    if hasattr(cv2, "ximgproc"):
        return cv2.ximgproc.guidedFilter(guia, m, GUIA_R, GUIA_EPS)
    return filtro_guiado(guia, m, GUIA_R, GUIA_EPS)


def refinar():
    """U²-Net dentro de SAM, apretada, pegada a los bordes de la imagen y suavizada en el tiempo → out/mask/m%04d.png."""
    dec, ms = decoder(), []
    lo, hi = APRIETA
    for fi in range(N):
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        u, s = (cv2.imread(os.path.join(OUT, f"{k}{fi:04d}.png"), cv2.IMREAD_GRAYSCALE) for k in "us")
        if u is None or s is None:
            break
        m = np.clip((u.astype(np.float32) / 255 - lo) / (hi - lo), 0, 1)
        m = m * m * (3 - 2 * m)
        guia = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32)          # en 0–255 (ver arriba)
        m = guiado(guia, m).clip(0, 1) * limite(s)
        ms.append(m.astype(np.float16))
    dec.kill()
    n = len(ms)
    for i in range(n):
        m = sum(w * ms[min(n - 1, max(0, i + d))].astype(np.float32) for w, d in zip(VECINOS, (-1, 0, 1)))
        cv2.imwrite(os.path.join(OUT, f"m{i:04d}.png"), (np.clip(m, 0, 1) * 255 + 0.5).astype(np.uint8))
    print(f"siluetas refinadas → {OUT}/m*.png ({n})")


def fondo():
    """Cada título pegado a la calle de su zona (ver arriba) → out/track_<título>.json."""
    dec, g = decoder(), []
    while len(g) < N:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        g.append(cv2.cvtColor(np.frombuffer(buf, np.uint8).reshape(H, W, 3), cv2.COLOR_BGR2GRAY))
    dec.kill()
    n = len(g)
    libre = [cv2.dilate((cv2.imread(os.path.join(OUT, f"m{i:04d}.png"), cv2.IMREAD_GRAYSCALE) > 50).astype(np.uint8), np.ones((41, 41), np.uint8)) == 0
             for i in range(n)]
    for T in TITULOS:
        x0, y0, x1, y1 = T["zona"]
        A, track = np.eye(3), {T["ref"]: np.eye(3)[:2].tolist()}
        for i in range(T["ref"], n - 1):
            # la zona del título llevada al fotograma i, sin él
            esq = (A @ np.array([[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]], np.float64).T).T[:, :2]
            msk = np.zeros((H, W), np.uint8)
            cv2.fillConvexPoly(msk, esq.astype(np.int32), 255)
            msk[~libre[i]] = 0
            p0 = cv2.goodFeaturesToTrack(g[i], 600, 0.005, 10, mask=msk, blockSize=7)
            p1, st, _ = cv2.calcOpticalFlowPyrLK(g[i], g[i + 1], p0, None, winSize=(25, 25), maxLevel=3)
            pb, st2, _ = cv2.calcOpticalFlowPyrLK(g[i + 1], g[i], p1, None, winSize=(25, 25), maxLevel=3)
            ok = (st[:, 0] == 1) & (st2[:, 0] == 1) & (np.linalg.norm(pb - p0, axis=2)[:, 0] < 0.5)
            M = cv2.estimateAffinePartial2D(p0[ok], p1[ok], method=cv2.RANSAC, ransacReprojThreshold=1.0)[0] if ok.sum() >= 8 else None
            if M is None:
                print(f"  {T['nombre']}: pocos puntos en el fotograma {i}; se queda quieto ahí")
                M = np.eye(3)[:2]
            A = np.vstack([M, [0, 0, 1]]) @ A
            track[i + 1] = A[:2].tolist()
        json.dump(track, open(os.path.join(ROOT, "out", f"track_{T['nombre']}.json"), "w"))
        s_ = np.hypot(A[0, 0], A[1, 0])
        print(f"fondo de {T['nombre']} → out/track_{T['nombre']}.json (fotogramas {T['ref']}–{n - 1}; al final escala {s_:.3f}, "
              f"desplazamiento {A[0, 2]:.0f}, {A[1, 2]:.0f} px)")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "--fondo" not in sys.argv:
        if "--refinar" not in sys.argv:
            siluetas()
        refinar()
    fondo()
