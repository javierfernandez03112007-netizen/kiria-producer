# LAS SOMBRAS DE LAS NUBES: un mapa que se repite (512², 5,2 km): cúmulos sueltos, de canto blando
import numpy as np, cv2, os
N = 512; y, x = np.mgrid[0:N, 0:N].astype(np.float32); rng = np.random.default_rng(int(os.environ.get('SEM', 5))); s = np.zeros((N, N), np.float32)
def ru(k, sd): g = np.random.default_rng(sd).random((k, k), np.float32); g = np.pad(g, 3, mode='wrap'); q = N // k; return cv2.resize(g, None, fx=q, fy=q, interpolation=cv2.INTER_CUBIC)[3 * q:3 * q + N, 3 * q:3 * q + N] - .5
for _ in range(17):
    cx, cy, r = rng.random() * N, rng.random() * N, rng.uniform(13, 40)
    for i in range(6): a, d = rng.random() * 6.28, r * .8 * rng.random(); u, v, q = cx + d * 1.4 * np.cos(a), cy + d * np.sin(a), r * rng.uniform(.4, .8); dx = np.abs(x - u % N); dy = np.abs(y - v % N); dx = np.minimum(dx, N - dx); dy = np.minimum(dy, N - dy); s = np.maximum(s, 1 - np.hypot(dx, dy) / q)
s = s + .55 * ru(32, 1) + .35 * ru(64, 2) + .2 * ru(128, 3); s = np.clip((s - .12) / .30, 0, 1); s = s * s * (3 - 2 * s); s = np.tile(s, (3, 3)); s = cv2.GaussianBlur(s, (0, 0), 1.8)[N:2 * N, N:2 * N]; print('cubierto', s.mean()); cv2.imwrite(os.path.dirname(os.path.abspath(__file__)) + '/../nubes.png', (s * 255).astype(np.uint8))
