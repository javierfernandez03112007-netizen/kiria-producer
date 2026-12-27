# junta M (960×320, abajo) y A, B, C (320×640 cada una, encima) en 960×960 por cuadro: libro_a = calor; libro_b (1/4) = velocidad x | velocidad y | hollín | calor máximo alrededor. La fila 0 es el suelo.
import sys, json, numpy as np, cv2, os
ny = sys.argv[1]; Q = int(sys.argv[2]); W = sys.argv[3]; os.makedirs(W, exist_ok=True)
D = [np.load(f'{q}_{ny}.npz') for q in 'MABC']; N = len(D[0]['Y']); c8 = lambda x: (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)
def rz(a, w, h): return a if a.shape == (h, w) else cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
def junta(k, e, g):
    V = np.zeros((N, 960 // e, 960 // e), np.uint8)
    for i in range(N):
        V[i, :320 // e] = c8(g(rz(D[0][k][i], 960 // e, 320 // e), 1))
        for j in range(3): d = D[j + 1]; V[i, 320 // e:, j * 320 // e:(j + 1) * 320 // e] = c8(g(rz(d[k][i], 320 // e, 640 // e), 640 / d['Y'].shape[1]))
    return V
def rej(v, c=8): n, h, w = v.shape; return np.vstack([np.hstack(list(v[i:i + c])) for i in range(0, n, c)])
Y = junta('Y', 1, lambda a, e: (a + 0.4) / 1.4)
def guarda(n, M, q): cv2.imwrite(W + n, cv2.merge([M] * 3), [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, M.shape, os.path.getsize(W + n) // 1024, 'kB')
guarda('libro_a.webp', rej(Y), Q)
S = junta('S', 4, lambda a, e: a); U = [junta(k, 4, lambda a, e: a * e / 24 / 128 + 0.5) for k in 'uv']
# 4.ª: el calor más alto cerca de cada punto (en este cuadro y el siguiente): sirve para saltarse los huecos con una sola lectura
def alto(i): m = Y[i].reshape(240, 4, 240, 4).max((1, 3)); return cv2.dilate(m, np.ones((9, 9), np.uint8))
T = [alto(i) for i in range(N)]; T = np.stack([np.maximum(T[i], T[(i + 1) % N]) for i in range(N)])
guarda('libro_b.webp', np.hstack([rej(U[0]), rej(U[1]), rej(S), rej(T)]), 90)
P = []                                                                       # contorno: hasta dónde llega la llama a cada altura (−0,5…0,5), en 9 alturas
for j in range(3):
    T = (Y[:, 320:, j * 320:(j + 1) * 320] > 80); q = T.mean(0) > 0.012; iz, de = [], []; X = (np.arange(320) + 0.5) / 320 - 0.5
    for i in range(9): a, b = max(0, int((i - 1) * 80)), min(640, int((i + 1) * 80)); m = q[a:b].any(0); iz.append(round(float(max(-0.5, X[m].min() - 0.05)) if m.any() else -0.1, 3)); de.append(round(float(min(0.5, X[m].max() + 0.05)) if m.any() else 0.1, 3))
    P.append([iz, de]); print('ABC'[j], iz, de, 'alto', max(np.where(q.any(1))[0]) / 640)
json.dump({'n': N, 'contorno': P}, open(W + 'libro.json', 'w'))
