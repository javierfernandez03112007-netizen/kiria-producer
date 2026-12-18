"""Forma de la almohada cervical de mariposa (37 × 62 × 12 cm), como campo de distancias (SDF) en numpy → malla con marching cubes.
Ejes (Blender): X a lo ancho (62 cm), Y de delante (−Y, hacia los hombros) a detrás (+Y), Z hacia arriba (altura, 12 cm en las alas).
Partes (foto del cliente): hueco central (la cabeza), contorno cervical (el rodillo delantero, bajo la nuca), alas laterales (más altas,
para dormir de lado), y el borde delantero con una escotadura en el centro (la «mariposa» vista desde arriba)."""
import numpy as np

A, B = 0.31, 0.185          # medio ancho y medio fondo (62 × 37 cm)
R_ESQ = 0.065               # radio de las esquinas vistas desde arriba
R_BORDE = 0.028             # redondeo del borde de arriba (la tela dobla sobre la espuma)
R_PIE = 0.008               # redondeo del borde de abajo


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def contorno(x, y):
    """SDF 2D de la planta (negativo dentro): rectángulo redondeado con una escotadura grande delante y otra pequeña detrás
    (vista desde arriba, una mariposa: dos alas delante y la espalda un poco hundida en el centro)."""
    qx, qy = np.abs(x) - (A - R_ESQ), np.abs(y) - (B - R_ESQ)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - R_ESQ
    # escotadura delantera (para los hombros): elipse centrada fuera del borde → entra ≈ 8 cm en el centro
    e1 = (np.hypot(x / 0.165, (y + B + 0.040) / 0.120) - 1) * 0.120
    d = smax(d, -e1, 0.04)
    # escotadura trasera, suave (≈ 2,5 cm)
    e2 = (np.hypot(x / 0.17, (y - B - 0.050) / 0.075) - 1) * 0.075
    d = smax(d, -e2, 0.045)
    return d


def altura(x, y):
    """Altura de la cara de arriba (m): espalda ≈ 10,5 cm, hueco central ≈ 6,5 cm, contorno cervical ≈ 11,5 cm, alas ≈ 12 cm."""
    ax = np.abs(x)
    h = 0.103 + 0.019 * np.clip((ax - 0.10) / 0.15, 0, 1) ** 1.4                      # las alas suben hasta ≈ 12 cm
    # hueco central: fondo ancho y suave
    d = (x / 0.118) ** 2 + ((y - 0.020) / 0.085) ** 2
    h = h - 0.046 * np.exp(-d ** 1.3)
    # contorno cervical: el rodillo delantero, que sigue la escotadura (en S vista desde arriba) y se funde con las alas
    yr = -0.070 - 0.055 * np.clip(ax / 0.20, 0, 1) ** 2
    h = h + 0.022 * np.exp(-((y - yr) / 0.032) ** 2) * (1 - 0.75 * np.clip((ax - 0.13) / 0.10, 0, 1))
    # la espalda baja un poco hacia el borde
    h = h - 0.008 * np.clip((y - 0.09) / 0.09, 0, 1) ** 2
    return h


def sdf(X, Y, Z):
    d2 = contorno(X, Y)
    H = altura(X, Y)
    gy, gx = np.gradient(H, Y[0, :, 0] if H.ndim == 3 else Y[:, 0], axis=1) if False else (None, None)  # (no usado)
    top = Z - H
    # intersección redondeada de la pared (d2) y la tapa (top)
    a, b = d2 + R_BORDE, top + R_BORDE
    f = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - R_BORDE
    # suelo redondeado
    a, b = f + R_PIE, -Z + R_PIE
    f = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - R_PIE
    return f


def malla(paso=0.0025, inset=0.0):
    """Marching cubes de la SDF (inset > 0: la espuma de dentro, más pequeña). Devuelve (verts, caras) en metros."""
    from skimage.measure import marching_cubes
    xs = np.arange(-A - 0.02, A + 0.02, paso)
    ys = np.arange(-B - 0.02, B + 0.02, paso)
    zs = np.arange(-0.01, 0.15, paso)
    X, Y, Z = np.meshgrid(xs, ys, zs, indexing='ij')
    F = sdf(X, Y, Z) + inset
    v, f, n, _ = marching_cubes(F.astype(np.float32), 0.0, spacing=(paso, paso, paso))
    v += np.array([xs[0], ys[0], zs[0]])
    return v, f
