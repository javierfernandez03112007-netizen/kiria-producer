"""«Asiento trasero 2» · por dónde van los ojos: sitios fijos (VISTAS) y movimientos (MOV). Sin Blender: lo usan blender/cap2.py y montar2.py.
Ejes: metros, Z arriba, el coche mira a −Y; +X = izquierda. guin 0 = hacia el morro, + = a la derecha (90 = −X, 180 = hacia atrás, −90 = hacia la izquierda del coche); cab + = arriba."""
import math
import numpy as np
rad = np.radians


def base(g, c, r=0.):                                       # derecha, arriba, delante
    g, c, r = rad(g), rad(c), rad(r); f = np.array([-math.sin(g) * math.cos(c), -math.cos(g) * math.cos(c), math.sin(c)]); d0 = np.array([-math.cos(g), math.sin(g), 0.]); a0 = np.cross(d0, f)
    return np.stack([d0 * math.cos(r) + a0 * math.sin(r), a0 * math.cos(r) - d0 * math.sin(r), f])


def hacia(ojo, p): d = np.asarray(p, float) - np.asarray(ojo, float); return dict(ojo=tuple(ojo), guin=math.degrees(math.atan2(-d[0], -d[1])), cab=math.degrees(math.atan2(d[2], math.hypot(d[0], d[1]))))


C2 = (-1.22, .74, 1.42); C3A = (-1.00, -.25, 1.42); C3B = (-.98, .12, 1.42); PANT = (-.012, -.722, .872); OJO = (.38, -.02, 1.24)
VISTAS = {
    'p_cinturon': dict(**hacia(C2, (-.36, .92, .80)), fov=62, td=68),
    'p_alfombra': dict(**hacia(C2, (-.46, .30, .24)), fov=42, td=68),
    'p_suelo': dict(**hacia(C2, (-1.05, .30, .0)), fov=60, td=68),
    'p_ventana': dict(**hacia(C3B, PANT), fov=50),
}


# ---------------------------------------------------------------- movimientos: (segundo, ojos, adónde miran [punto, o (guin, cab)], ladeo, fov, puerta conductor, puerta trasera derecha)
MOV = {
    # sales del coche, lo rodeas por detrás bajo la lluvia y abres la puerta de atrás
    'salir': [(0.00, OJO, (-14, -13), 0, 60, 0, 0), (0.22, (.41, -.03, 1.245), (-62, -13), -2, 66, 5, 0), (0.45, (.56, -.08, 1.25), (-96, -10), -3, 70, 40, 0), (0.75, (.90, -.10, 1.30), (-128, -10), -2, 72, 62, 0), (1.05, (1.28, .16, 1.50), (-168, -13), 1, 72, 62, 0), (1.40, (1.52, .98, 1.63), (.80, 2.75, .92), 2, 72, 60, 0),
              (1.75, (1.56, 2.02, 1.66), (.48, 2.42, .86), 2, 72, 60, 0), (2.10, (1.26, 2.98, 1.65), (.15, 2.05, .90), 2, 70, 60, 0), (2.45, (.38, 3.42, 1.62), (-.10, 1.75, 1.00), 1, 68, 60, 0), (2.80, (-.60, 3.32, 1.62), (-.35, 1.50, 1.00), 0, 68, 60, 0), (3.12, (-1.30, 2.62, 1.62), (-.72, 1.15, 1.00), 1, 68, 60, 0), (3.42, (-1.52, 1.86, 1.58), (-.84, .78, .98), 1, 66, 60, 2),
              (3.70, (-1.52, 1.48, 1.54), (-.80, .74, .92), 0, 66, 60, 34), (3.95, (-1.42, 1.12, 1.48), (-.52, .84, .84), 0, 65, 60, 62), (4.25, C2, (-.36, .92, .80), 0, 62, 60, 68)],
    # das un paso atrás, portazo, y los ojos se van a la ventanilla de delante
    'cerrar': [(0.00, C2, (-.42, .30, .24), 0, 44, 60, 68), (0.24, (-1.36, 1.02, 1.50), (-.62, .50, .60), 0, 58, 60, 66), (0.48, (-1.50, 1.24, 1.56), (-.86, .62, .95), -1, 64, 60, 30), (0.62, (-1.52, 1.24, 1.57), (-.86, .60, 1.00), -1, 64, 60, 0), (0.74, (-1.51, 1.18, 1.56), (-.86, .55, 1.08), 1, 64, 60, 0), (1.05, (-1.40, .55, 1.52), (-.80, -.10, 1.14), 1, 62, 60, 0), (1.40, (-1.12, -.12, 1.44), (-.20, -.62, .96), 0, 56, 60, 0), (1.70, C3A, PANT, 0, 50, 60, 0)],
    'paso': [(0.0, C3A, PANT, 0, 21, 60, 0), (0.95, C3B, PANT, 0, 21, 60, 0)],
}
FPS = 30


def _hermite(t, T, V):
    """Paso suave por todos los puntos (tangentes limitadas: no se pasa de largo)."""
    T, V = np.asarray(T, float), np.asarray(V, float); V = V.reshape(len(T), -1); h = np.diff(T); d = np.diff(V, axis=0) / h[:, None]; m = np.zeros_like(V)
    for i in range(1, len(T) - 1):
        w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; a, b = d[i - 1], d[i]; ok = a * b > 0; m[i][ok] = (w1 + w2) / (w1 / a[ok] + w2 / b[ok])
    i = np.clip(np.searchsorted(T, t, side='right') - 1, 0, len(T) - 2); u = ((t - T[i]) / h[i]).clip(0, 1)[..., None]; H = h[i][..., None]
    return V[i] * (2 * u ** 3 - 3 * u ** 2 + 1) + H * m[i] * (u ** 3 - 2 * u ** 2 + u) + V[i + 1] * (-2 * u ** 3 + 3 * u ** 2) + H * m[i + 1] * (u ** 3 - u ** 2)


def mov(nombre, t):
    """Estado de los ojos en los segundos t (vector) de un movimiento: dict de vectores (ojo, guin, cab, alab, fov, ci, td)."""
    Q = MOV[nombre]; t = np.atleast_1d(np.asarray(t, float)); T = [q[0] for q in Q]; g = []; c = []
    for q in Q:
        if len(q[2]) == 3: h = hacia(q[1], q[2]); a, b = h['guin'], h['cab']
        else: a, b = q[2]
        if g:
            while a > g[-1] + 180: a -= 360
            while a < g[-1] - 180: a += 360
        g.append(a); c.append(b)
    o = _hermite(t, T, [q[1] for q in Q]); r = {k: _hermite(t, T, v)[:, 0] for k, v in dict(guin=g, cab=c, alab=[q[3] for q in Q], fov=[q[4] for q in Q], ci=[q[5] for q in Q], td=[q[6] for q in Q]).items()}
    if nombre == 'salir':                                   # el paso al andar: sube y baja, y se ladea un poco
        a = np.interp(t, [1.0, 1.3, 3.2, 3.7], [0, 1, 1, 0]); f = 2 * math.pi * 2.55 * t; o[:, 2] += a * .020 * np.sin(f * 1.0); r['alab'] += a * .7 * np.sin(f * .5); r['cab'] += a * .6 * np.sin(f + .8)
    if nombre == 'cerrar': a = np.where(t > .62, np.exp(-(t - .62) / .07) * np.sin((t - .62) * 62), 0); r['cab'] += a * 1.3; r['alab'] += a * .9           # el golpe
    r['ojo'] = o; return r


def dura(nombre): return MOV[nombre][-1][0]
def nfot(nombre): return int(round(dura(nombre) * FPS)) + 1
