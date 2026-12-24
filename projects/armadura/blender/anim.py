"""La animación de la armadura: 45 s a 30 fps (1350 fotogramas), sin voz. Todo es función del tiempo (pose de Javi, cada
pieza, la ropa que se aprieta, las líneas de luz, las luces, la cámara y los propulsores), así cada máquina reconstruye la
escena igual y renderiza su tramo. Se hornea en claves (fcurves) para que Cycles calcule el desenfoque de movimiento.

    /opt/bpy/bin/python anim.py OUT A B [pct] [spp] [paso] [pelo]     # fotogramas A..B-1 → OUT/fNNNNN.jpg
    (vista previa: pct 25, spp 6, paso 2)

Guion (s):  0 negro, se enciende el foco · 2,4 botas · 5 espinillas · 7 rodillas · 8,8 muslos · 10,4 cadera · 13 espalda y
abdomen · 15,2 pecho (se cierra a 18) · 17,6 hombros · 20,4 antebrazo derecho: llega abierto, mete el brazo y se cierra ·
23,6 brazos · 25,6 guantes (anillo a anillo) y puño · 29,8 cuello · 30,4 casco · 31,6 la cara baja y se cierra · 35,2
visera · 37,5 se encienden las líneas · 41,4 se agacha y despega · 44,4 se apaga el foco.
"""
import math
import os
import sys
import time

import numpy as np
import bpy
from mathutils import Vector, Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import escena as E  # noqa: E402
import javi  # noqa: E402
import persona as PS  # noqa: E402
import poses  # noqa: E402
import traje as TR  # noqa: E402

FPS = 30
DUR = 45.0
NFR = int(round(DUR * FPS))


# ------------------------------------------------------------------ curvas
def cl(u):
    return min(max(u, 0.0), 1.0)


def ss(u):
    u = cl(u)
    return u * u * (3 - 2 * u)


def ease_out(u, p=2.2):
    u = cl(u)
    return 1 - (1 - u) ** p


def tramo(t, a, b):
    return ss((t - a) / (b - a)) if b > a else float(t >= a)


def bez(p0, p1, p2, p3, u):
    a = 1 - u
    return p0 * a ** 3 + p1 * 3 * a * a * u + p2 * 3 * a * u * u + p3 * u ** 3


def ruido(t, f, semilla):
    """Ruido suave (suma de senos) para el pulso de la cámara y los micromovimientos."""
    r = np.random.default_rng(semilla)
    fs = f * (0.6 + 0.8 * r.random(3))
    ph = r.random(3) * 6.283
    return float(np.sum(np.sin(t * fs * 6.283 + ph)) / 3.0)


def V(*a):
    return Vector(a if len(a) == 3 else a[0])


# ------------------------------------------------------------------ guion de las piezas
# nombre: (t0 sale, t1 llega abierta, t2 empieza a cerrar, t3 cerrada) y opciones
CAL = {
    'bota.L': (2.4, 4.6, 4.8, 5.05, {}), 'bota.R': (3.0, 5.3, 5.5, 5.75, {}),
    'espinilla.L': (5.0, 7.0, 7.2, 7.45, {}), 'espinilla.R': (5.6, 7.7, 7.9, 8.15, {}),
    'rodillera.L': (7.0, 8.7, 8.75, 8.95, {}), 'rodillera.R': (7.4, 9.0, 9.05, 9.25, {}),
    'muslo.L': (8.8, 10.6, 10.8, 11.05, {}), 'muslo.R': (9.3, 11.1, 11.3, 11.55, {}),
    'cadera': (10.4, 12.2, 12.35, 12.6, {}),
    'ingle': (11.2, 12.8, 12.85, 13.05, {}), 'gluteo': (11.5, 13.2, 13.25, 13.45, {}),
    'espalda': (13.0, 15.0, 15.05, 15.3, {'desde': (0.3, 1, 0.35)}),
    'abdomen0': (13.8, 15.6, 15.7, 15.9, {}), 'abdomen1': (14.2, 16.0, 16.1, 16.3, {}), 'abdomen2': (14.6, 16.4, 16.5, 16.7, {}),
    'pecho': (15.2, 17.4, 17.8, 18.15, {'desde': (-0.4, -1, 0.5), 'abre': 72}),
    'hombrera.L': (17.6, 19.2, 19.25, 19.45, {}), 'hombrera.R': (18.0, 19.6, 19.65, 19.85, {}),
    'antebrazo.R': (20.4, 22.3, 23.35, 23.6, {'desde': (-0.7, -1, 0.3), 'abre': 48}),
    'antebrazo.L': (21.0, 23.0, 23.15, 23.4, {'abre': 48}),
    'brazo.R': (23.6, 25.4, 25.55, 25.8, {}), 'brazo.L': (23.9, 25.7, 25.85, 26.1, {}),
    'codera.R': (24.9, 26.1, 26.15, 26.35, {}), 'codera.L': (25.2, 26.4, 26.45, 26.65, {}),
    'mano.R': (25.6, 27.2, 27.3, 27.5, {}), 'mano.L': (26.0, 27.6, 27.7, 27.9, {}),
    'cuello': (29.8, 31.4, 31.5, 31.7, {}),
    'casco': (30.4, 32.4, 32.5, 32.75, {'sep': 0.11, 'atras': 0.05}),
    'cara': (31.6, 33.4, 33.8, 34.5, {'desde': (0, -0.4, 1), 'abre': -68}),
}
# anillos de los dedos: de la base a la punta, dedo a dedo (cada uno entra deslizando en 0,14 s)
for s_, t_ in (('R', 27.6), ('L', 28.0)):
    k_ = 0
    for j_ in (1, 2, 3):
        for i_ in (1, 2, 3, 4, 5):
            a_ = t_ + 0.085 * k_
            CAL[f'dedo{i_}{j_}.{s_}'] = (a_, a_, a_, a_ + 0.14, {})
            k_ += 1

T_BRAZO = (22.4, 23.3, 23.9, 24.8)       # el brazo derecho sube (se dobla el codo) hacia el antebrazo abierto y baja
T_PUNO = (29.3, 29.7, 30.3, 30.7)
T_PELO = 32.80                           # el pelo queda dentro del casco (se aplasta al cerrarse y se oculta)
T_APLASTA = (32.40, 32.72)
T_VISERA = 35.2
T_LINEAS = (37.5, 38.9)
T_AGACHA = (41.4, 41.9)
T_DESPEGA = 42.0
T_APAGA = 44.4
ROPA = {'pies': (4.8, 5.75), 'pierna.L': (7.2, 11.05), 'pierna.R': (7.9, 11.55), 'cadera': (12.35, 12.6),
        'torso': (15.0, 18.15), 'manga.R': (25.55, 25.8), 'manga.L': (25.85, 26.1)}


# ------------------------------------------------------------------ pose
def pose_extra(t):
    def extra(K):
        # mira al suelo y levanta la cabeza al encenderse el foco; micromovimientos de persona viva
        flex = 14 * (1 - tramo(t, 1.4, 2.7)) + 0.8 * ruido(t, 0.13, 1)
        poses.cuello(K, flex=flex, lat=0.6 * ruido(t, 0.09, 2), giro=1.0 * ruido(t, 0.07, 3))
        # el brazo derecho entra en el antebrazo
        a0, a1, a2, a3 = T_BRAZO
        k = tramo(t, a0, a1) * (1 - tramo(t, a2, a3))
        if k > 0:
            K.girar('upperarm01.R', (1, 0, 0), -16 * k)
            K.girar('upperarm01.R', (0, 1, 0), 6 * k)
            K.girar('lowerarm01.R', (1, 0, 0), -58 * k)
        # puño
        p0, p1, p2, p3 = T_PUNO
        kp = tramo(t, p0, p1) * (1 - tramo(t, p2, p3))
        if kp > 0:
            poses.dedos(K, 'R', 1.25 * kp)
        # agacharse y despegar
        ka = tramo(t, *T_AGACHA) * (1 - tramo(t, T_DESPEGA, T_DESPEGA + 0.35))
        if ka > 0:
            for s in ('L', 'R'):
                K.girar(f'upperleg01.{s}', (1, 0, 0), -30 * ka)
                K.girar(f'lowerleg01.{s}', (1, 0, 0), 56 * ka)
                K.girar(f'foot.{s}', (1, 0, 0), -26 * ka)
            K.girar('spine05', (1, 0, 0), -10 * ka)
        z = -0.085 * ka
        if t > T_DESPEGA:
            u = t - T_DESPEGA
            z += 1.2 * u + 0.5 * 15.0 * u * u
        K.raiz = Vector((0, 0.025 * ka, z))
    return extra


class Poses:
    """Cinemática por tiempo (sin evaluar Blender): matrices de cada hueso, con caché."""
    def __init__(self, arm):
        self.arm = arm
        self.K = poses.Cuerpo(arm)
        self.cache = {}
        Kb = poses.Cuerpo(arm)
        javi.pose_base(Kb)
        self.base = Kb.matrices()
        self.base_inv = {b: m.inverted() for b, m in self.base.items()}

    def en(self, t):
        t = round(t, 5)
        if t not in self.cache:
            K = self.K
            K.reset()
            javi.pose_base(K)
            pose_extra(t)(K)
            self.cache[t] = (K.matrices(), dict(K.Lc), Vector(K.raiz))
            if len(self.cache) > 4000:
                self.cache.clear()
        return self.cache[t]

    def aplicar(self, t):
        _, Lc, raiz = self.en(t)
        self.K.Lc, self.K.raiz = dict(Lc), Vector(raiz)
        self.K.aplicar()

    def pegada(self, hueso, t):
        """Transformación rígida de una pieza pegada a `hueso` (de la pose base a la pose en t)."""
        M, _, _ = self.en(t)
        return M[hueso] @ self.base_inv[hueso]

    def punto(self, hueso, t, extremo='head'):
        """Cabeza (o cola) del hueso en la pose de t."""
        M, _, _ = self.en(t)
        b = self.arm.data.bones[hueso]
        p = b.head_local if extremo == 'head' else b.tail_local
        return M[hueso] @ Vector(p)


# ------------------------------------------------------------------ piezas
def _rot_eje(p, eje, ang):
    p = Vector(p)
    return Matrix.Translation(p) @ Matrix.Rotation(math.radians(ang), 4, Vector(eje).normalized()) @ Matrix.Translation(-p)


class Piezas:
    def __init__(self, T, PO, semilla=4):
        self.T = TR.piezas(T)
        self.PO = PO
        rng = np.random.default_rng(semilla)
        self.info = {}
        for n, p in self.T.items():
            t0, t1, t2, t3, op = CAL[n]
            cen = [Vector(c) for c in p['centros']]
            C = Vector(p['centro'])
            info = {'t': (t0, t1, t2, t3), 'op': op, 'cen': cen, 'C': C}
            # dirección de salida de cada mitad (cierre) o de la pieza
            radial = Vector((C.x, C.y + 0.02, 0.0))
            if radial.length < 0.03:
                radial = Vector((0, -1, 0))
            radial.normalize()
            yaw = math.radians(rng.uniform(-35, 35))
            radial = Matrix.Rotation(yaw, 3, 'Z') @ radial
            if 'desde' in op:
                d = Vector(op['desde']).normalized()
            elif p['modo'] == 'una':
                d = (Vector(p['entra']) + radial * 0.6).normalized()
            else:
                d = radial
            d.z += rng.uniform(0.15, 0.55)
            info['desde'] = d.normalized()
            info['dist'] = op.get('dist', rng.uniform(2.6, 3.2))
            ax = Vector(rng.normal(size=3)).normalized()
            info['giro'] = Quaternion(ax, math.radians(rng.uniform(100, 170)))
            info['lat'] = Vector(rng.normal(size=3)) * 0.5
            # apertura de cada mitad
            ab = []
            for i, o in enumerate(p['obs']):
                if p['modo'] == 'cierre':
                    dv = cen[i] - C
                    dv = dv.normalized() if dv.length > 1e-4 else Vector((0, 1, 0))
                    if 'atras' in op:
                        dv = (dv + Vector((0, op['atras'] * 10, 0.1))).normalized()
                    dd = (dv + Vector((0, 0, rng.uniform(0.2, 0.5)))).normalized()
                    ab.append(('t', dv * op.get('sep', 0.09), dd))
                elif p['modo'] in ('bisagra', 'visor'):
                    ph, ej = p['bisagras'][i]
                    ph, ej = Vector(ph), Vector(ej).normalized()
                    ang = op.get('abre', 55)
                    if p['modo'] == 'bisagra' and len(p['obs']) == 2:
                        va, vb = cen[i] - ph, cen[1 - i] - ph
                        sg = 1.0 if ej.dot(va.cross(vb)) > 0 else -1.0
                        if (np.asarray(p['bisagras'][0][0]) != np.asarray(p['bisagras'][1][0])).any():
                            # puertas con bisagra propia: se abren hacia delante
                            sg = 1.0 if (_rot_eje(ph, ej, 10) @ cen[i]).y < cen[i].y else -1.0
                            ab.append(('r', ph, ej, sg * ang))
                            continue
                        ab.append(('r', ph, ej, -sg * ang))
                    else:
                        ab.append(('r', ph, ej, ang))
                elif p['modo'] == 'desliza':
                    ab.append(('t', Vector(p['entra']) * 0.032, None))
                else:
                    ab.append(('t', Vector(p['entra']) * op.get('sep', 0.07), None))
            info['ab'] = ab
            self.info[n] = info

    def _abrir(self, n, i, k):
        a = self.info[n]['ab'][i]
        if a[0] == 't':
            return Matrix.Translation(a[1] * k)
        return _rot_eje(a[1], a[2], a[3] * k)

    def matriz(self, n, i, t):
        """Matriz de la mitad i de la pieza n en t, o None si aún no ha salido."""
        p, f = self.T[n], self.info[n]
        t0, t1, t2, t3 = f['t']
        if t < t0:
            return None
        A = self.PO.pegada(p['hueso'], t2)
        if t >= t2:
            u = (t - t2) / max(t3 - t2, 1e-6)
            k = 1 - ss(u)
            if t > t3:                                  # rebote de 1 mm al encajar
                k = -0.012 * math.sin(min((t - t3) / 0.16, 1) * math.pi) * math.exp(-(t - t3) * 8)
            return self.PO.pegada(p['hueso'], t) @ self._abrir(n, i, k)
        D = A @ self._abrir(n, i, 1.0)
        if t >= t1:
            fl = 0.0015 * math.sin((t - t1) * 7.0 + i)
            return Matrix.Translation(Vector((0, 0, fl))) @ D
        u = (t - t0) / max(t1 - t0, 1e-6)
        ue = ease_out(u, 2.3)
        if p['modo'] == 'cierre':
            Cd = D @ f['cen'][i]
            dsal = f['ab'][i][2] or f['desde']
        else:
            Cd = A @ f['C']
            dsal = f['desde']
        S0 = Cd + dsal * f['dist']
        S1 = S0 + (Cd - S0) * 0.35 + f['lat']
        S2 = Cd + dsal * 0.45
        pos = bez(S0, S1, S2, Cd, ue)
        q = f['giro'].slerp(Quaternion(), ss(ue ** 0.8))
        return Matrix.Translation(pos) @ q.to_matrix().to_4x4() @ Matrix.Translation(-Cd) @ D


# ------------------------------------------------------------------ cámara
# planos: (t inicio, t fin, [(t, posición, mira, lente, f)])  — mira puede ser función de la pose
def _j(h, d=(0, 0, 0), ext='head', lag=0.0):
    return lambda PO, t: PO.punto(h, t - lag, ext) + Vector(d)


PLANOS = [
    (0.0, 4.2, [(0.0, (0.0, -6.3, 1.22), (0, 0, 0.95), 50, 5.6), (4.2, (0.15, -5.0, 1.12), (0, 0, 0.92), 50, 5.6)]),
    (4.2, 9.6, [(4.2, (1.05, -1.55, 0.20), (0.05, -0.04, 0.26), 32, 2.8), (9.6, (-0.55, -1.75, 0.34), (-0.02, -0.04, 0.38), 32, 2.8)]),
    (9.6, 14.2, [(9.6, (1.45, -1.85, 0.52), (0.0, 0.0, 0.62), 40, 3.2), (14.2, (1.15, -2.05, 1.02), (0.0, 0.0, 0.88), 40, 3.2)]),
    (14.2, 20.4, [(14.2, (-1.75, -0.65, 1.28), (0, 0.0, 1.20), 40, 3.2), (17.0, (-1.25, -1.45, 1.30), (0, -0.02, 1.22), 40, 3.2),
                  (20.4, (-0.35, -1.95, 1.34), (0, -0.04, 1.26), 40, 3.2)]),
    (20.4, 26.6, [(20.4, (-1.05, -1.25, 1.30), _j('lowerarm01.R', (0, -0.12, -0.02)), 45, 2.4),
                  (26.6, (-0.85, -1.10, 1.20), _j('lowerarm01.R', (0, -0.08, -0.05)), 45, 2.4)]),
    (26.6, 31.0, [(26.6, (-0.80, -0.78, 0.98), _j('wrist.R', (0, -0.03, -0.04)), 55, 2.4),
                  (31.0, (-0.62, -0.86, 1.02), _j('wrist.R', (0, -0.03, -0.03)), 55, 2.4)]),
    (31.0, 37.0, [(31.0, (0.05, -0.80, 1.69), (0, -0.05, 1.665), 55, 2.8), (37.0, (0.0, -0.64, 1.68), (0, -0.05, 1.67), 55, 2.8)]),
    (37.0, 41.2, [(37.0, (0.0, -3.25, 0.42), (0, 0, 1.02), 32, 5.0), (41.2, (0.05, -2.75, 0.48), (0, 0, 1.05), 32, 5.0)]),
    (41.2, 45.0, [(41.2, (0.85, -4.0, 0.34), _j('spine02', (0, 0, -0.1)), 28, 6.0),
                  (42.5, (0.82, -4.0, 0.40), _j('spine02', (0, 0, -0.2), lag=0.12), 28, 6.0),
                  (43.4, (0.80, -4.05, 0.46), (0, 0, 3.2), 28, 6.0),
                  (44.3, (0.78, -4.1, 0.42), (0, 0, 0.55), 28, 6.0), (45.0, (0.76, -4.1, 0.42), (0, 0, 0.55), 28, 6.0)]),
]


def camara_en(PO, t):
    for a, b, kf in PLANOS:
        if a <= t < b or (t >= b and (a, b, kf) == PLANOS[-1]):
            break
    ts = [k[0] for k in kf]
    j = max(0, min(len(kf) - 2, int(np.searchsorted(ts, t, side='right')) - 1))
    k0, k1 = kf[j], kf[j + 1]
    u = ss((t - k0[0]) / (k1[0] - k0[0]))
    def ev(x):
        return x(PO, t) if callable(x) else Vector(x)
    pos = ev(k0[1]).lerp(ev(k1[1]), u)
    mira = ev(k0[2]).lerp(ev(k1[2]), u)
    lente = k0[3] + (k1[3] - k0[3]) * u
    fst = k0[4] + (k1[4] - k0[4]) * u
    # pulso de cámara en mano (muy leve)
    pos = pos + Vector((ruido(t, 0.35, 11), ruido(t, 0.31, 12), ruido(t, 0.27, 13))) * 0.0035
    mira = mira + Vector((ruido(t, 0.22, 14), ruido(t, 0.25, 15), ruido(t, 0.2, 16))) * 0.0025
    if T_DESPEGA < t < T_DESPEGA + 0.9:                       # temblor del despegue
        f_ = (1 - (t - T_DESPEGA) / 0.9) ** 2
        pos = pos + Vector((ruido(t, 9, 17), ruido(t, 8, 18), ruido(t, 10, 19))) * 0.012 * f_
    return pos, mira, lente, fst


def corte_en(t):
    """True si t es el último fotograma de un plano (la cámara salta al siguiente: sin desenfoque entre planos)."""
    for a, b, _ in PLANOS[:-1]:
        if abs(t - (b - 1.0 / FPS)) < 0.5 / FPS:
            return True
    return False


# ------------------------------------------------------------------ luces
def foco_en(t):
    if t < 0.35:
        return 0.0
    if t < 0.40:
        return 1.0
    if t < 0.47:
        return 0.12
    if t < T_APAGA:
        return 1.0
    return max(0.0, 1 - (t - T_APAGA) / 0.08)


# ------------------------------------------------------------------ propulsores
def mat_chorro(nombre):
    """Chorro de los propulsores: emisión blanca azulada que se desvanece a lo largo del cono (fuerza = propiedad 'fuerza')."""
    m = bpy.data.materials.new(nombre)
    nt = PS._nodos(m)
    out = PS.N(nt, 'ShaderNodeOutputMaterial')
    tc = PS.N(nt, 'ShaderNodeTexCoord')
    sep = PS.N(nt, 'ShaderNodeSeparateXYZ')
    PS.L(nt, tc.outputs['Generated'], sep.inputs[0])
    fz = TR.OBJ(nt, 'fuerza', 'Fac')
    g = PS.M(nt, 'POWER', sep.outputs['Z'], 2.2)                 # 1 en la boca, 0 en la punta (el cono apunta hacia abajo)
    em = PS.N(nt, 'ShaderNodeEmission')
    em.inputs['Color'].default_value = (0.78, 0.88, 1.0, 1)
    PS.L(nt, PS.M(nt, 'MULTIPLY', PS.M(nt, 'MULTIPLY', g, fz), 60.0), em.inputs['Strength'])
    tr = PS.N(nt, 'ShaderNodeBsdfTransparent')
    mx = PS.N(nt, 'ShaderNodeAddShader')
    PS.L(nt, em.outputs[0], mx.inputs[0])
    PS.L(nt, tr.outputs[0], mx.inputs[1])
    PS.L(nt, mx.outputs[0], out.inputs[0])
    return m


def propulsores(P, PO):
    obs = []
    m = mat_chorro('chorro')
    for s in ('L', 'R'):
        pie = PO.punto(f'foot.{s}', 0.0)
        c = Vector((pie.x, pie.y - 0.02, 0.0))
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.0, radius2=0.05, depth=0.38, location=(c.x, c.y, c.z - 0.19 - 0.007))
        ob = bpy.context.object
        ob.name = f'chorro.{s}'
        ob.data.materials.append(m)
        ob['fuerza'] = 0.0
        ob.visible_shadow = False
        L = bpy.data.lights.new(f'luz_chorro.{s}', 'POINT')
        L.energy = 0.0
        L.color = (0.8, 0.9, 1.0)
        L.shadow_soft_size = 0.04
        lo = bpy.data.objects.new(f'luz_chorro.{s}', L)
        bpy.context.collection.objects.link(lo)
        lo.location = (c.x, c.y, c.z - 0.05)
        obs.append((s, ob, lo, ob.matrix_world.copy(), lo.matrix_world.copy()))
    return obs


# ------------------------------------------------------------------ escena
class Escena:
    def __init__(self, n_pelo=70000, previa=False):
        t0 = time.time()
        E.limpiar()
        E.mundo_negro()
        self.suelo = E.suelo()
        self.foco = E.foco(y=-0.45, z=4.1)
        self.contorno = E.relleno()
        self.reflejos = E.reflejos()
        self.rebote = E.rebote()
        self.P = javi.construir(n_pelo=n_pelo)
        self.T = TR.construir(self.P)
        TR.encender(self.T, 1.0)
        self.PO = Poses(self.P.arm)
        self.PZ = Piezas(self.T, self.PO)
        self.chorros = propulsores(self.P, self.PO)
        # las cajas de reflejo solo iluminan el metal
        E.solo_metal(self.reflejos, [o for p in TR.piezas(self.T).values() for o in p['obs']])
        self.cam = E.camara((0, -5, 1.2), (0, 0, 1), 50)
        self.cam.data.dof.use_dof = True
        self.e0 = {'foco': self.foco.data.energy, 'contorno': [o.data.energy for o in self.contorno + [self.rebote]],
                   'reflejos': [o.data.energy for o in self.reflejos]}
        print('escena montada en %.1f s' % (time.time() - t0))

    # estado completo en t (para hornear)
    def estado(self, t):
        PO, PZ = self.PO, self.PZ
        PO.aplicar(t)
        out = {}
        for n, p in TR.piezas(self.T).items():
            for i, o in enumerate(p['obs']):
                M = PZ.matriz(n, i, t)
                out[o.name] = M
        return out


# ------------------------------------------------------------------ horneado (claves para el desenfoque de movimiento)
class Horno:
    def __init__(self):
        self.k = {}

    def poner(self, idb, ruta, idx, f, v):
        self.k.setdefault((idb, ruta, idx), []).append((f, v))

    def volcar(self, constantes=()):
        for (idb, ruta, idx), pts in self.k.items():
            ad = idb.animation_data or idb.animation_data_create()
            if ad.action is None:
                ad.action = bpy.data.actions.new(idb.name + '_acc')
            fc = _fcurve(idb, ad.action, ruta, idx)
            fc.keyframe_points.add(len(pts))
            co = np.array(pts, np.float32).ravel()
            fc.keyframe_points.foreach_set('co', co)
            interp = 0 if (ruta in constantes or ruta.startswith('hide')) else 1        # CONSTANT / LINEAR
            fc.keyframe_points.foreach_set('interpolation', [interp] * len(pts))
            fc.update()


def _fcurve(idb, act, ruta, idx):
    try:
        return act.fcurve_ensure_for_datablock(idb, ruta, index=idx)
    except Exception:  # noqa: BLE001
        pass
    try:
        fc = act.fcurves.find(ruta, index=idx)
        return fc or act.fcurves.new(ruta, index=idx)
    except Exception:  # noqa: BLE001
        idb.keyframe_insert(ruta, index=idx, frame=0)
        for fc in _todas_fcurves(act):
            if fc.data_path == ruta and fc.array_index == idx:
                fc.keyframe_points.clear()
                return fc
        raise


def _todas_fcurves(act):
    try:
        return list(act.fcurves)
    except Exception:  # noqa: BLE001
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out += list(cb.fcurves)
        return out


def hornear(S, frames, previa=False):
    """Claves de todo lo que se mueve, fotograma a fotograma (más uno antes y otro después para el desenfoque)."""
    H = Horno()
    arm = S.P.arm
    pbs = list(arm.pose.bones)
    root = pbs[0]
    cam = S.cam
    cam.rotation_mode = 'QUATERNION'
    piezas = [(n, i, o) for n, p in TR.piezas(S.T).items() for i, o in enumerate(p['obs'])]
    for _, _, o in piezas:
        o.rotation_mode = 'QUATERNION'
    qprev = {}
    oculto_lejos = Matrix.Translation((0, 0, -50))
    pelo = [S.P.objs[k] for k in ('pelo',) if k in S.P.objs]
    tela = {n: S.P.objs[n] for n in ('camiseta', 'pantalon', 'calcetines') if n in S.P.objs}
    for f in frames:
        t = f / FPS
        S.PO.aplicar(t)
        for pb in pbs:
            q = pb.rotation_quaternion.copy()
            key = ('pb', pb.name)
            if key in qprev and qprev[key].dot(q) < 0:
                q.negate()
            qprev[key] = q
            for c in range(4):
                H.poner(arm, f'pose.bones["{pb.name}"].rotation_quaternion', c, f, q[c])
        for c in range(3):
            H.poner(arm, f'pose.bones["{root.name}"].location', c, f, root.location[c])
        # piezas
        for n, i, o in piezas:
            M = S.PZ.matriz(n, i, t)
            vis = M is not None
            if not vis:                                   # antes de salir: quieta en su punto de salida (sin estela)
                M = S.PZ.matriz(n, i, S.PZ.info[n]['t'][0])
            loc, q, sc = M.decompose()
            if o.name in qprev and qprev[o.name].dot(q) < 0:
                q.negate()
            qprev[o.name] = q
            for c in range(3):
                H.poner(o, 'location', c, f, loc[c])
            for c in range(4):
                H.poner(o, 'rotation_quaternion', c, f, q[c])
            H.poner(o, 'hide_render', 0, f, 0.0 if vis else 1.0)
            # línea de luz: enciende de una vez en el barrido final (y antes en el antebrazo, el puño y la visera)
            on = luz_on(n, o, S, t)
            H.poner(o, '["luz_on"]', 0, f, on)
        # cámara
        pos, mira, lente, fst = camara_en(S.PO, t)
        q = (mira - pos).to_track_quat('-Z', 'Y')
        if 'cam' in qprev and qprev['cam'].dot(q) < 0:
            q.negate()
        qprev['cam'] = q
        for c in range(3):
            H.poner(cam, 'location', c, f, pos[c])
        for c in range(4):
            H.poner(cam, 'rotation_quaternion', c, f, q[c])
        H.poner(cam.data, 'lens', 0, f, lente)
        H.poner(cam.data, 'dof.focus_distance', 0, f, (mira - pos).length)
        H.poner(cam.data, 'dof.aperture_fstop', 0, f, fst)
        # luces
        k = foco_en(t)
        H.poner(S.foco.data, 'energy', 0, f, S.e0['foco'] * k)
        for o, e in zip(S.contorno + [S.rebote], S.e0['contorno']):
            H.poner(o.data, 'energy', 0, f, e * k)
        for o, e in zip(S.reflejos, S.e0['reflejos']):
            H.poner(o.data, 'energy', 0, f, e * k)
        # ropa que se aprieta bajo la armadura
        for reg, (a, b) in ROPA.items():
            v = tramo(t, a, b)
            for nombre, regs in javi.REGIONES.items():
                if reg in regs and nombre in tela:
                    kb = tela[nombre].data.shape_keys
                    H.poner(kb, f'key_blocks["cenida_{reg}"].value', 0, f, v)
        # respiración (hasta que se cierra el pecho)
        resp = 0.5 + 0.5 * math.sin(t * 2 * math.pi / 4.2)
        for o in (S.P.cuerpo, tela.get('camiseta')):
            if o is not None and o.data.shape_keys and 'respiracion' in o.data.shape_keys.key_blocks:
                H.poner(o.data.shape_keys, 'key_blocks["respiracion"].value', 0, f, resp * (1 - tramo(t, 17.8, 18.2)) * 0.8)
        for o in pelo:
            H.poner(o, 'hide_render', 0, f, 1.0 if t >= T_PELO else 0.0)
        if getattr(S.P, 'aplastar', None):
            ob_, ruta_ = S.P.aplastar
            H.poner(ob_, ruta_, 0, f, tramo(t, *T_APLASTA))
        # propulsores
        fz = tramo(t, T_DESPEGA - 0.2, T_DESPEGA) * (1 + 0.12 * ruido(t, 13, 21))
        if t > T_DESPEGA + 1.6:
            fz *= max(0.0, 1 - (t - T_DESPEGA - 1.6) / 0.4)
        for s, ob, lo, M0, L0 in S.chorros:
            A = S.PO.pegada(f'foot.{s}', t)
            for o_, M_ in ((ob, M0), (lo, L0)):
                loc, q, sc = (A @ M_).decompose()
                o_.rotation_mode = 'QUATERNION'
                for c in range(3):
                    H.poner(o_, 'location', c, f, loc[c])
                for c in range(4):
                    H.poner(o_, 'rotation_quaternion', c, f, q[c])
            H.poner(ob, '["fuerza"]', 0, f, fz)
            H.poner(lo.data, 'energy', 0, f, 900.0 * fz)
    H.volcar(constantes=('["luz_on"]',))
    # cortes de plano: la cámara no se desenfoca entre un plano y el siguiente
    ad = cam.animation_data
    if ad and ad.action:
        for fc in _todas_fcurves(ad.action):
            for kp in fc.keyframe_points:
                if corte_en(kp.co[0] / FPS):
                    kp.interpolation = 'CONSTANT'


def luz_on(n, o, S, t):
    if t < T_LINEAS[0]:
        if n == 'cara' and o.name.startswith('visera'):
            return tramo(t, T_VISERA, T_VISERA + 0.08) * (0.55 + 0.45 * float(t > T_VISERA + 0.14))
        if n == 'antebrazo.R':                       # al cerrar el puño parpadea una vez
            return 0.7 if T_PUNO[1] + 0.05 < t < T_PUNO[1] + 0.22 else 0.0
        return 0.0
    c = Vector(S.T[n]['centro'])
    d = (c - Vector((0, -0.12, 1.22))).length
    ta = T_LINEAS[0] + d * 0.9
    return tramo(t, ta, ta + 0.12)


# ------------------------------------------------------------------ render
def preparar_render(S, pct, spp, previa=False):
    E.ajustes(pct, spp, int(os.environ.get('HILOS', '0')))
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.render.use_motion_blur = not previa
    sc.render.motion_blur_shutter = 0.5
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.04 if previa else 0.02
    sc.render.image_settings.quality = 95
    sc.camera = S.cam


def main():
    out = sys.argv[1]
    A, B = int(sys.argv[2]), int(sys.argv[3])
    pct = int(sys.argv[4]) if len(sys.argv) > 4 else 100
    spp = int(sys.argv[5]) if len(sys.argv) > 5 else 48
    paso = int(sys.argv[6]) if len(sys.argv) > 6 else 1
    n_pelo = int(sys.argv[7]) if len(sys.argv) > 7 else 70000
    previa = pct < 60
    os.makedirs(out, exist_ok=True)
    S = Escena(n_pelo=n_pelo, previa=previa)
    frames = list(range(max(0, A - 1), min(NFR, B + 1)))
    t0 = time.time()
    hornear(S, frames, previa)
    print('horneado %d fotogramas en %.1f s' % (len(frames), time.time() - t0))
    preparar_render(S, pct, spp, previa)
    sc = bpy.context.scene
    for f in range(A, B, paso):
        ruta = os.path.join(out, 'f%05d.jpg' % f)
        if os.path.exists(ruta) and os.path.getsize(ruta) > 0:
            continue
        sc.frame_set(f)
        sc.render.filepath = ruta
        t1 = time.time()
        bpy.ops.render.render(write_still=True)
        print('f%05d %.1f s' % (f, time.time() - t1), flush=True)


if __name__ == '__main__':
    main()
