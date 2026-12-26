"""«Asiento trasero 2» · por dónde van los ojos: sitios fijos (VISTAS) y movimientos (MOV). Sin Blender: lo usan blender/cap2.py y montar2.py.
Ejes: metros, Z arriba, el coche mira a −Y; +X = izquierda. guin 0 = hacia el morro, + = a la derecha (90 = −X, 180 = hacia atrás, −90 = hacia la izquierda del coche); cab + = arriba."""
import math
import numpy as np
rad = np.radians


def base(g, c, r=0.):                                       # derecha, arriba, delante
    g, c, r = rad(g), rad(c), rad(r); f = np.array([-math.sin(g) * math.cos(c), -math.cos(g) * math.cos(c), math.sin(c)]); d0 = np.array([-math.cos(g), math.sin(g), 0.]); a0 = np.cross(d0, f)
    return np.stack([d0 * math.cos(r) + a0 * math.sin(r), a0 * math.cos(r) - d0 * math.sin(r), f])


def hacia(ojo, p): d = np.asarray(p, float) - np.asarray(ojo, float); return dict(ojo=tuple(ojo), guin=math.degrees(math.atan2(-d[0], -d[1])), cab=math.degrees(math.atan2(d[2], math.hypot(d[0], d[1]))))


C2 = (-1.22, .74, 1.42); C2B = (-1.06, .77, 1.27); C4 = (-2.42, 1.02, 1.52); ROL_A, ROL_B = -30, -22; C3A = (-1.00, -.25, 1.355); C3B = (-.98, .12, 1.42); PANT = (-.012, -.722, .872); OJO = (.38, -.02, 1.24)
VISTAS = {
    # puerta de atrás, desde C2: el cinturón y el cojín · la alfombrilla
    'asiento': dict(**hacia(C2, (-.38, .90, .74)), fov=66, td=68, res=(1080, 1920)),
    'broche': dict(**hacia(C2, (-.24, .87, .66)), fov=36, td=68, res=(1080, 1920)),
    'alfombra': dict(**hacia(C2B, (-.45, .28, .22)), fov=50, td=68, res=(1080, 1920)),
    'barro': dict(**hacia(C2B, (-.435, .28, .22)), fov=34, td=68, res=(1080, 1920)),          # las huellas de la alfombrilla, de cerca
    'mano': dict(**hacia(C2B, (-.42, .66, .55)), fov=50, td=68, mano=1.3),
    'portada': dict(**hacia((-1.80, 1.02, 1.50), (-.47, .74, .93)), alab=-3, fov=44, td=0, res=(1080, 1920)),          # la ventanilla mojada, recién cerrada: solo para la portada
    # dos pasos más atrás: las huellas entran en el coche
    'huellas': dict(**hacia(C4, (-1.10, .68, .42)), fov=74, td=68, res=(1080, 1920)),
    'suelo': dict(**hacia(C4, (-1.70, .82, .0)), fov=72, td=68, res=(1080, 1920)), 'arriba': dict(**hacia(C4, (-.52, .66, .95)), fov=74, td=68, res=(1080, 1920)),          # lo que se sale de «huellas» por abajo y por arriba
    # ventanilla de delante: donde te paras (a) y un paso después (b); la pantalla de cerca, con la cabeza ladeada para verla derecha
    'a_ancha': dict(**hacia(C3A, PANT), fov=58, res=(1080, 1920)), 'a_cerca': dict(**hacia(C3A, PANT), alab=ROL_A, fov=20, res=(1080, 1920)),
    'b_ancha': dict(ojo=C3B, guin=-70., cab=-17., fov=96, res=(1080, 1920)), 'b_cerca': dict(**hacia(C3B, PANT), alab=ROL_B, fov=20, res=(1080, 1920)),
    'b_vuelta': dict(ojo=C3B, guin=-85.5, cab=-19.5, alab=1.5, fov=58, res=(1080, 1920)),          # el cristal, cuando dejas de mirar la pantalla y te ves en él
}


# ---------------------------------------------------------------- movimientos: (segundo, ojos, adónde miran [punto, o (guin, cab)], ladeo, fov, puerta conductor, puerta trasera derecha)
MOV = {
    # sales del coche, lo rodeas por detrás bajo la lluvia y abres la puerta de atrás
    'salir': [(0.00, OJO, (-14, -13), 0, 60, 0, 0), (0.22, (.41, -.03, 1.245), (-62, -13), -2, 66, 5, 0), (0.45, (.56, -.08, 1.25), (-96, -10), -3, 70, 40, 0), (0.75, (.90, -.10, 1.30), (-128, -10), -2, 72, 62, 0), (1.05, (1.28, .16, 1.50), (-168, -13), 1, 72, 62, 0), (1.40, (1.52, .98, 1.63), (.80, 2.75, .92), 2, 72, 60, 0),
              (1.75, (1.56, 2.02, 1.66), (.48, 2.42, .86), 2, 72, 60, 0), (2.10, (1.26, 2.98, 1.65), (.15, 2.05, .90), 2, 70, 60, 0), (2.45, (.38, 3.42, 1.62), (-.10, 1.75, 1.00), 1, 68, 60, 0), (2.80, (-.60, 3.32, 1.62), (-.35, 1.50, 1.00), 0, 68, 60, 0), (3.12, (-1.30, 2.62, 1.62), (-.72, 1.15, 1.00), 1, 68, 60, 0), (3.42, (-1.52, 1.86, 1.58), (-.84, .78, .98), 1, 66, 60, 2),
              (3.70, (-1.52, 1.48, 1.54), (-.80, .74, .92), 0, 66, 60, 34), (3.95, (-1.42, 1.12, 1.48), (-.52, .84, .84), 0, 65, 60, 62), (4.25, C2, (-.36, .92, .80), 0, 62, 60, 68)],
    # te metes un poco, apoyas la mano en el asiento (blender/tocar.py) y al levantarla los ojos se van al suelo del coche
    'tocar': [(0.00, C2, (-.36, .92, .80), 0, 44, 60, 68), (0.55, (-1.10, .76, 1.30), (-.40, .70, .57), 1, 50, 60, 68), (1.00, C2B, (-.42, .65, .55), 1, 47, 60, 68), (1.55, C2B, (-.42, .64, .56), 0, 46, 60, 68), (2.15, C2B, (-.44, .45, .36), 0, 50, 60, 68), (2.50, C2B, (-.45, .28, .22), 0, 44, 60, 68)],
    # te echas atrás y ves de dónde vienen las huellas
    'retro': [(0.00, C2B, (-.45, .28, .22), 0, 40, 60, 68), (0.45, (-1.56, .88, 1.42), (-1.05, .52, .0), 1, 54, 60, 68), (0.95, C4, (-1.72, .80, .0), 0, 58, 60, 68)],
    # portazo, y los ojos se van a la ventanilla de delante
    'cerrar': [(0.00, C4, (-.52, .66, .60), 0, 62, 60, 68), (0.32, (-2.12, 1.10, 1.54), (-.80, .62, .72), 0, 64, 60, 64), (0.56, (-1.84, 1.13, 1.56), (-.86, .78, 1.02), -1, 63, 60, 30), (0.70, (-1.77, 1.10, 1.56), (-.86, .81, 1.10), -1, 62, 60, 0), (0.88, (-1.73, .98, 1.55), (-.86, .66, 1.12), 1, 62, 60, 0), (1.14, (-1.50, .48, 1.52), (-.80, -.10, 1.13), 1, 62, 60, 0),
               (1.50, (-1.14, -.10, 1.41), (-.20, -.62, .96), -6, 56, 60, 0), (1.80, C3A, PANT, -14, 50, 60, 0)],
    # un paso de lado, sin dejar de mirar la pantalla
    'paso': [(0.0, C3A, PANT, ROL_A, 19, 60, 0), (0.95, C3B, PANT, ROL_B, 19, 60, 0)],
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
    if nombre == 'cerrar': a = np.where(t > .70, np.exp(-(t - .70) / .07) * np.sin((t - .70) * 62), 0); r['cab'] += a * 1.3; r['alab'] += a * .9           # el golpe
    r['ojo'] = o; return r


def dura(nombre): return MOV[nombre][-1][0]
def nfot(nombre): return int(round(dura(nombre) * FPS)) + 1
