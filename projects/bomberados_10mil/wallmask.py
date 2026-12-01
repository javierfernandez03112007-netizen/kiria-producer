# Máscara fija de la pared de cada clip (lo que se sustituye) y la pared limpia (para quitar el halo blanco del borde).
# Uso: python3 wallmask.py out/seg/clip<N>  (después de seg_clips.py)
import numpy as np, cv2, glob, sys
def build(d, n=14):
    fs = sorted(glob.glob(f"{d}/f*.jpg")); idx = np.linspace(0, len(fs) - 1, n).astype(int)
    F = np.stack([cv2.imread(fs[i]) for i in idx]).astype(np.float32)
    A = np.stack([cv2.imread(fs[i].replace("/f", "/a").replace(".jpg", ".png"), 0) for i in idx]).astype(np.float32) / 255
    M = np.median(F, 0); Amax = A.max(0)
    H, W = M.shape[:2]
    hsv = cv2.cvtColor(M.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    wall_like = (hsv[:, :, 2] > 125) & (hsv[:, :, 1] < 80)
    free = Amax < 0.15
    # la línea del sillón: en cada columna libre de persona, la primera fila (desde arriba) con 25 px seguidos «no pared»
    ys = np.full(W, -1)
    nw = (~wall_like).astype(np.uint8)
    run = cv2.filter2D(nw.astype(np.float32), -1, np.ones((25, 1), np.float32) / 25, anchor=(0, 0), borderType=cv2.BORDER_CONSTANT)
    for x in range(W):
        col = (run[:, x] > 0.95) & free[:, x]
        r = np.nonzero(col[150:])[0]
        if len(r): ys[x] = r[0] + 150
    valid = ys > 0
    med = np.median(ys[valid])
    sofa_cols = valid & (np.abs(ys - med) < 120)
    xs = np.nonzero(sofa_cols)[0]
    right_end = xs.max()
    xs = xs[(xs > 40) & (xs < right_end - 60)]
    for _ in range(4):                                   # ajuste robusto (quita columnas raras)
        p = np.polyfit(xs, ys[xs], 1); r = np.abs(np.polyval(p, xs) - ys[xs])
        xs = xs[r < max(4.0, np.percentile(r, 80))]
    p = np.polyfit(xs, ys[xs], 1)
    line = np.polyval(p, np.arange(W))
    yy = np.arange(H)[:, None]
    wall = (yy < line[None, :] - 1).astype(np.float32)
    # a la derecha del brazo del sillón: pared hasta donde deje de parecerlo
    if right_end < W - 20:                   # a la derecha del brazo del sillón la pared sigue hasta abajo
        strip = np.zeros((H, W), np.float32); strip[:, right_end + 10:] = 1.0
        hh, ss = hsv[:, :, 0], hsv[:, :, 1]
        brown = ((hh < 35) | (hh > 165)) & (ss > 45) & (hsv[:, :, 2] < 200)
        arm = (~brown).copy(); arm[:, :right_end - 40] = False                     # el borde del brazo del sillón
        arm[: int(line[right_end - 40]) - 2] = False
        arm = cv2.morphologyEx(arm.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(np.float32)
        wall = np.maximum(wall, np.maximum(strip, arm))
    wall = cv2.GaussianBlur(wall, (0, 0), 1.2)
    # pared limpia: la mediana sin la persona, rellenada con un desenfoque normalizado
    m = (wall_like & free & (wall > 0.9)).astype(np.float32)
    k = 41
    num = cv2.GaussianBlur(M * m[:, :, None], (0, 0), k); den = cv2.GaussianBlur(m, (0, 0), k)[:, :, None]
    fill = num / np.maximum(den, 1e-4)
    B = np.where(m[:, :, None] > 0, cv2.GaussianBlur(M, (0, 0), 2), fill)
    return wall, B, line, right_end
if __name__ == "__main__":
    d = sys.argv[1]; wall, B, line, re_ = build(d)
    np.save(f"{d}/wall.npy", wall.astype(np.float16)); cv2.imwrite(f"{d}/clean.png", B.astype(np.uint8))
    print("linea sillon", line[0], line[-1], "fin sillon", re_)
