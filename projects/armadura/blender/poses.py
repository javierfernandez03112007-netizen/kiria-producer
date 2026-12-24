"""Poses de la persona (CONTRATO.md) con el peso apoyado de verdad.

Cinemática propia sobre el esqueleto de mh_blender: cada pose dice, en los ejes del cuerpo de pie (X = izquierda de la
persona, −Y = delante, Z = arriba), cuánto gira cada hueso o hacia dónde apunta cada segmento. Luego un solucionador
coloca el cuerpo en la cama: la espalda se hunde ≈ 2 cm en el colchón (z = 0,55), la cabeza ≈ 1,2 cm en la almohada y el
cuello toca el contorno, buscando la traslación y el ángulo del cuello con un mapa de alturas de la almohada.

    import poses
    poses.posar('boca_arriba', 1.0, P)                  # P = persona.construir_persona() (o (arm, cuerpo) de mh_blender)
    poses.posar('de_lado', 1.0, P, lado=+1)             # lado +1: sobre el costado izquierdo, mira a +X, cabeza en el ala x = +0,20
    poses.posar('girar', t, P)                          # de boca arriba (t = 0) a de lado (t = 1)
    poses.posar('cuello_doblado_alta', 1.0, P)          # almohada genérica alta (cabeza a 16 cm): cuello flexionado ≈ 30°
    poses.posar('cuello_hundido', 1.0, P)               # almohada blanda: la cabeza se hunde, cuello en extensión
    poses.posar('incorporarse_nuca', t, P)              # t = 0 tumbado … 1 sentado con la mano derecha en la nuca
Opciones: apoyo=<objeto almohada> (si no, el mapa de alturas guardado de la almohada provisional), colchon=0.55,
almohada=(x, y, z) del origen de la almohada (por defecto (0, 0,70, 0,54)).
"""
import json
import math
import os

import numpy as np
import bpy
from mathutils import Vector, Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
COLCHON = 0.55
ORIGEN_ALMOHADA = (0.0, 0.70, 0.54)


def _ss(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def rot(eje, grados):
    return Quaternion(Vector(eje).normalized(), math.radians(grados))


# ------------------------------------------------------------------ cinemática
class Cuerpo:
    """Cinemática directa del esqueleto en reposo: D[b] = giro acumulado (ejes del armature), H[b] = cabeza del hueso."""

    def __init__(self, arm):
        self.arm = arm
        self.bones = arm.data.bones
        self.orden = [b.name for b in self.bones]          # mh_blender los crea con los padres antes
        self.Lc = {}                                       # giro local (en ejes del armature, relativo al padre)
        self.raiz = Vector((0, 0, 0))                      # desplazamiento extra del hueso raíz (ejes del armature)

    def reset(self):
        self.Lc = {}
        self.raiz = Vector((0, 0, 0))

    def D(self, b):
        p = self.bones[b].parent
        q = self.Lc.get(b, Quaternion())
        return (self.D(p.name) @ q) if p else q

    def H(self, b):
        bone = self.bones[b]
        p = bone.parent
        if not p:
            return bone.head_local + self.raiz
        return self.H(p.name) + self.D(p.name) @ (bone.head_local - p.head_local)

    def T(self, b):
        bone = self.bones[b]
        return self.H(b) + self.D(b) @ (bone.tail_local - bone.head_local)

    # operaciones (llamar de padres a hijos)
    def girar(self, b, eje, grados, marco=None):
        """Gira el hueso b (y sus hijos) alrededor de `eje` (ejes del cuerpo de pie, o del hueso `marco` ya girado)."""
        p = self.bones[b].parent
        Dp = self.D(p.name) if p else Quaternion()
        e = Vector(eje)
        if marco:
            e = self.D(marco) @ e
        R = rot(e, grados)
        self.Lc[b] = Dp.inverted() @ R @ Dp @ self.Lc.get(b, Quaternion())

    def apuntar(self, b, hasta, direccion, marco=None, giro=0.0):
        """Gira b para que el segmento cabeza(b) → cabeza(hasta) (o su cola si hasta=None) apunte a `direccion`."""
        p = self.bones[b].parent
        Dp = self.D(p.name) if p else Quaternion()
        d = Vector(direccion).normalized()
        if marco:
            d = (self.D(marco) @ d).normalized()
        a = (self.H(hasta) if hasta else self.T(b)) - self.H(b)
        R = a.normalized().rotation_difference(d)
        if giro:
            R = rot(d, giro) @ R
        D_old = self.D(b)
        self.Lc[b] = Dp.inverted() @ R @ D_old

    def ik_brazo(self, s, objetivo, polo, marco=None):
        """Dos huesos (upperarm01 y lowerarm01): la muñeca a `objetivo` (ejes del cuerpo), el codo hacia `polo`."""
        S = self.H(f'upperarm01.{s}')
        Ec = self.H(f'lowerarm01.{s}')
        W = self.H(f'wrist.{s}')
        a, bl = (Ec - S).length, (W - Ec).length
        T = Vector(objetivo)
        d = T - S
        L = min(d.length, a + bl - 1e-4)
        d.normalize()
        pl = Vector(polo)
        if marco:
            pl = self.D(marco) @ pl
        pl = (pl - d * pl.dot(d)).normalized()
        ca = (a * a + L * L - bl * bl) / (2 * a * L)
        sa = math.sqrt(max(0.0, 1 - ca * ca))
        E = S + (d * ca + pl * sa) * a
        self.apuntar(f'upperarm01.{s}', f'lowerarm01.{s}', E - S)
        self.apuntar(f'lowerarm01.{s}', f'wrist.{s}', S + d * L - E)

    def aplicar(self):
        """Pasa los giros a las pose bones del armature (cuaternión local = B⁻¹ · L · B)."""
        for pb in self.arm.pose.bones:
            pb.rotation_mode = 'QUATERNION'
            B = self.bones[pb.name].matrix_local.to_quaternion()
            q = self.Lc.get(pb.name, Quaternion())
            pb.rotation_quaternion = B.inverted() @ q @ B
            pb.location = (0, 0, 0)
        r = self.arm.pose.bones[self.orden[0]]
        B = self.bones[self.orden[0]].matrix_local.to_3x3()
        r.location = B.inverted() @ self.raiz

    def matrices(self):
        """Matriz 4×4 (ejes del armature) de cada hueso: v' = D (v − h0) + h."""
        out = {}
        for b in self.orden:
            D = self.D(b).to_matrix().to_4x4()
            out[b] = Matrix.Translation(self.H(b)) @ D @ Matrix.Translation(-self.bones[b].head_local)
        return out


# ------------------------------------------------------------------ piel posada rápida (para el solucionador)
class Muestra:
    """Unos miles de vértices de la piel con sus pesos (los 4 mayores), por zonas, para medir apoyos sin evaluar Blender."""

    def __init__(self, cuerpo, n=9000, seed=1):
        me = cuerpo.data
        nv = len(me.vertices)
        rng = np.random.default_rng(seed)
        idx = np.sort(rng.choice(nv, min(n, nv), replace=False))
        P = np.zeros(nv * 3, np.float32)
        me.vertices.foreach_get('co', P)
        self.P = P.reshape(-1, 3)[idx].astype(np.float64)
        names = [g.name for g in cuerpo.vertex_groups]
        W = np.zeros((len(idx), len(names)))
        pos = {v: i for i, v in enumerate(idx)}
        huesos = set(cuerpo.parent.data.bones.keys()) if cuerpo.parent and cuerpo.parent.type == 'ARMATURE' else None
        valido = [huesos is None or nm in huesos for nm in names]     # fuera 'piel_visible' y demás grupos que no son huesos
        for v in idx:
            for ge in me.vertices[int(v)].groups:
                if valido[ge.group]:
                    W[pos[v], ge.group] = ge.weight
        W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
        self.W, self.names = W, names
        self.idx = idx
        z = self.P[:, 2]
        g = lambda b: W[:, names.index(b)] if b in names else 0
        self.cabeza = (g('head') > 0.6)
        self.cuello = ((g('neck01') + g('neck02') + g('neck03')) > 0.5)
        self.tronco = ((sum(g(f'spine0{i}') for i in range(1, 6)) + g('root') + g('clavicle.L') + g('clavicle.R')
                        + g('shoulder01.L') + g('shoulder01.R') + g('pelvis.L') + g('pelvis.R')) > 0.5)
        self.hombro = {s: (g(f'shoulder01.{s}') + g(f'upperarm01.{s}') + g(f'clavicle.{s}')) > 0.5 for s in 'LR'}
        self.piernas = sum((g(f'upperleg0{i}.{s}') + g(f'lowerleg0{i}.{s}') + g(f'foot.{s}')) for i in (1, 2) for s in 'LR') > 0.5
        self.brazos = sum((g(f'upperarm0{i}.{s}') + g(f'lowerarm0{i}.{s}') + g(f'wrist.{s}')) for i in (1, 2) for s in 'LR') > 0.5

    def posar(self, K, Mobj):
        Ms = K.matrices()
        out = np.zeros_like(self.P)
        Ph = np.c_[self.P, np.ones(len(self.P))]
        for j, b in enumerate(self.names):
            if b not in Ms:
                continue
            w = self.W[:, j]
            s = w > 0
            if not s.any():
                continue
            M = np.array(Mobj @ Ms[b])
            out[s] += w[s, None] * (Ph[s] @ M.T)[:, :3]
        return out


# ------------------------------------------------------------------ apoyos: colchón y mapa de alturas de la almohada
class Apoyo:
    def __init__(self, ob=None, origen=ORIGEN_ALMOHADA, paso=0.004):
        f = os.path.join(HERE, 'apoyo.npz')                     # la almohada definitiva
        if not os.path.exists(f):
            f = os.path.join(HERE, 'apoyo_provisional.npz')
        if ob is None and os.path.exists(f):
            d = np.load(f)
            self.xs, self.ys, self.Hm = d['xs'], d['ys'], d['H']
            self.o = np.array(origen)
            return
        if ob is None:
            raise SystemExit('falta apoyo_provisional.npz: llama a poses.guardar_apoyo(objeto_almohada)')
        self.desde_objeto(ob, paso)
        self.o = np.array(origen)

    def desde_objeto(self, ob, paso):
        """Alturas (en ejes locales de la almohada: origen en la base) muestreadas con rayos hacia abajo."""
        from mathutils.bvhtree import BVHTree
        dg = bpy.context.evaluated_depsgraph_get()
        obs = [ob] + [c for c in ob.children_recursive if c.type == 'MESH']
        obs = [o for o in obs if o.type == 'MESH']
        trees = []
        inv = ob.matrix_world.inverted()
        for o in obs:
            e = o.evaluated_get(dg)
            me = e.to_mesh()
            M = inv @ o.matrix_world
            V = [M @ v.co for v in me.vertices]
            trees.append(BVHTree.FromPolygons(V, [p.vertices[:] for p in me.polygons]))
            e.to_mesh_clear()
        self.xs = np.arange(-0.36, 0.36, paso)
        self.ys = np.arange(-0.26, 0.24, paso)
        H = np.zeros((len(self.xs), len(self.ys)))
        for i, x in enumerate(self.xs):
            for j, y in enumerate(self.ys):
                best = 0.0
                for t in trees:
                    loc, _, _, _ = t.ray_cast(Vector((x, y, 0.5)), Vector((0, 0, -1)))
                    if loc is not None:
                        best = max(best, loc.z)
                H[i, j] = best
        self.Hm = H

    def guardar(self):
        np.savez_compressed(os.path.join(HERE, 'apoyo.npz'), xs=self.xs, ys=self.ys, H=self.Hm)

    def altura(self, X, Y):
        """Altura del mundo (z) de la superficie de la almohada en (X, Y); −inf fuera de ella."""
        u = (X - self.o[0] - self.xs[0]) / (self.xs[1] - self.xs[0])
        v = (Y - self.o[1] - self.ys[0]) / (self.ys[1] - self.ys[0])
        i0 = np.clip(np.floor(u).astype(int), 0, len(self.xs) - 2)
        j0 = np.clip(np.floor(v).astype(int), 0, len(self.ys) - 2)
        fu, fv = np.clip(u - i0, 0, 1), np.clip(v - j0, 0, 1)
        H = self.Hm
        h = (H[i0, j0] * (1 - fu) * (1 - fv) + H[i0 + 1, j0] * fu * (1 - fv) + H[i0, j0 + 1] * (1 - fu) * fv
             + H[i0 + 1, j0 + 1] * fu * fv)
        fuera = (u < 0) | (v < 0) | (u > len(self.xs) - 1) | (v > len(self.ys) - 1) | (h <= 1e-4)
        return np.where(fuera, -np.inf, h + self.o[2])


class AlmohadaGenerica:
    """Almohada genérica (rectangular, 70 × 45 cm) para las poses del plano B: alta (alto 0,16) o blanda hundida."""

    def __init__(self, alto=0.16, hundido=0.0, origen=(0.0, 0.79, 0.54)):
        self.alto, self.hundido, self.o = alto, hundido, np.array(origen)

    def altura(self, X, Y):
        u = (X - self.o[0]) / 0.35
        v = (Y - self.o[1]) / 0.225
        r = np.maximum(np.abs(u), np.abs(v))
        h = self.alto * np.clip(1 - np.maximum(np.abs(u) ** 6, np.abs(v) ** 4), 0, 1) ** 0.5
        h = h - self.hundido * np.exp(-(u ** 2 / 0.15 + (v + 0.05) ** 2 / 0.35))
        return np.where(r < 1, h + self.o[2], -np.inf)


def guardar_apoyo(ob):
    a = Apoyo.__new__(Apoyo)
    a.desde_objeto(ob, 0.004)
    a.guardar()
    return a


# ------------------------------------------------------------------ poses (en los ejes del cuerpo de pie)
# Signos: +X flexiona cuello/tronco hacia delante y dobla la rodilla; −X flexiona la cadera; +Y inclina la cabeza hacia
# el hombro izquierdo; +Z gira la cara a la izquierda (y la pierna izquierda hacia fuera).
def dedos(K, s, k=1.0):
    """Dedos relajados (semiflexionados hacia la palma) — k = 0 rectos, 1 relajados, 2 puño."""
    import persona
    persona.dedos_mano(K, s, 0.55 * k)


def tumbado(K, brazos='lado'):
    """Cuerpo relajado tumbado: brazos junto al cuerpo, piernas rectas un poco abiertas y los pies caídos hacia fuera."""
    for s, sx in (('L', 1), ('R', -1)):
        if brazos == 'lado':
            K.apuntar(f'upperarm01.{s}', f'lowerarm01.{s}', (sx * 0.30, 0.10, -1))
            K.apuntar(f'lowerarm01.{s}', f'wrist.{s}', (sx * 0.12, -0.10, -1), giro=-sx * 60)   # palmas hacia el muslo
        K.girar(f'upperleg02.{s}', (0, 1, 0), sx * 4)
        K.girar(f'upperleg02.{s}', (0, 0, 1), sx * 18)
        K.girar(f'lowerleg01.{s}', (1, 0, 0), 4)
        K.girar(f'foot.{s}', (1, 0, 0), 28)
        dedos(K, s, 1.0)


def cuello(K, flex=0.0, lat=0.0, giro=0.0):
    """Reparte la flexión (+ hacia delante), la inclinación lateral (+ hacia el hombro izquierdo) y el giro de la cara."""
    for b, k in (('neck01', 0.30), ('neck02', 0.30), ('neck03', 0.22), ('head', 0.18)):
        if flex:
            K.girar(b, (1, 0, 0), flex * k)
        if lat:
            K.girar(b, (0, 1, 0), lat * k)
        if giro:
            K.girar(b, (0, 0, 1), giro * k)


def pose_boca_arriba(K, flex=0.0):
    K.reset()
    tumbado(K)
    cuello(K, flex, 0, 4)


def pose_de_lado(K, lat=0.0, lado=1):
    """Sobre el costado (lado +1: el izquierdo abajo, mira a +X): rodillas dobladas, el brazo de abajo hacia delante."""
    K.reset()
    lo, hi = ('L', 'R') if lado > 0 else ('R', 'L')
    sx = 1 if lo == 'L' else -1
    K.girar('spine03', (1, 0, 0), 6)
    K.girar('spine01', (1, 0, 0), 6)
    K.girar('spine02', (0, 0, 1), -sx * 6)                       # el pecho rota un poco hacia la cama
    # piernas: cadera y rodillas flexionadas, la de arriba más adelantada
    for s, cad, rod in ((lo, 38, 55), (hi, 52, 70)):
        K.girar(f'upperleg02.{s}', (1, 0, 0), -cad)
        K.girar(f'upperleg02.{s}', (0, 1, 0), (7 if s == lo else 13) * (1 if s == 'L' else -1))   # aducción
        K.girar(f'lowerleg01.{s}', (1, 0, 0), rod)
        K.girar(f'foot.{s}', (1, 0, 0), 22)
    # brazo de abajo: hacia delante, el codo doblado, la mano cerca de la cara; el de arriba, apoyado delante del pecho
    K.apuntar(f'upperarm01.{lo}', f'lowerarm01.{lo}', (sx * 0.15, -1.0, 0.05))
    K.apuntar(f'lowerarm01.{lo}', f'wrist.{lo}', (-sx * 0.25, -0.35, 1.0))
    # (en estos ejes, +X·sx es «hacia la cama»): el brazo de arriba cae delante del pecho y la mano descansa en la sábana
    K.apuntar(f'upperarm01.{hi}', f'lowerarm01.{hi}', (sx * 0.50, -0.62, -0.60))
    K.apuntar(f'lowerarm01.{hi}', f'wrist.{hi}', (sx * 0.75, -0.62, 0.15))
    dedos(K, 'L', 1.1)
    dedos(K, 'R', 1.1)
    cuello(K, 8, lat * sx, 0)


def pose_sentado_nuca(K, t):
    """Se incorpora (el tronco sube hasta ≈ 80°) y al final se lleva la mano derecha a la nuca."""
    K.reset()
    s1 = _ss(t / 0.75)                               # sube el tronco
    s2 = _ss((t - 0.45) / 0.55)                      # la mano va a la nuca
    a = 98 * s1
    K.girar('root', (1, 0, 0), a * 0.55)
    K.girar('spine05', (1, 0, 0), a * 0.15)
    K.girar('spine04', (1, 0, 0), a * 0.10)
    K.girar('spine03', (1, 0, 0), a * 0.10)
    K.girar('spine02', (1, 0, 0), a * 0.10)
    for s, sx in (('L', 1), ('R', -1)):
        K.girar(f'upperleg01.{s}', (1, 0, 0), -a * 0.55)  # las piernas se quedan en la cama
        K.girar(f'upperleg02.{s}', (0, 0, 1), sx * 12)
        K.girar(f'lowerleg01.{s}', (1, 0, 0), 6 + 10 * s1)
        K.girar(f'upperleg02.{s}', (1, 0, 0), -6 * s1)
        K.girar(f'foot.{s}', (1, 0, 0), 25)
    # brazo izquierdo: empuja en la cama al incorporarse y luego descansa en el muslo
    # (direcciones en los ejes del tronco, que ya se ha incorporado)
    K.apuntar('upperarm01.L', 'lowerarm01.L', Vector((0.30, 0.10, -1)).lerp(Vector((0.22, -0.30, -1)), s1), marco='spine02')
    K.apuntar('lowerarm01.L', 'wrist.L', Vector((0.12, -0.10, -1)).lerp(Vector((0.05, -0.95, -0.35)), s1), marco='spine02')
    # brazo derecho: junto al cuerpo → la mano en la nuca (IK con el codo hacia fuera y delante)
    K.apuntar('upperarm01.R', 'lowerarm01.R', Vector((-0.30, 0.10, -1)).lerp(Vector((-0.28, -0.20, -1)), s1), marco='spine02')
    K.apuntar('lowerarm01.R', 'wrist.R', Vector((-0.12, -0.10, -1)).lerp(Vector((-0.05, -0.9, -0.5)), s1), marco='spine02')
    if s2 > 0:
        # objetivo en los ejes del tronco (spine01): detrás del cuello, a la derecha
        n0 = K.H('neck02')
        Dm = K.D('spine01')
        obj = n0 + Dm @ Vector((-0.075, 0.070, -0.03))
        w_ini = K.H('wrist.R')
        K.ik_brazo('R', w_ini.lerp(obj, s2), Dm @ Vector((-1.0, -0.10, -0.45)))     # codo hacia fuera y abajo: el brazo no pasa por la cara
        K.apuntar('wrist.R', 'finger3-1.R', (Dm @ Vector((0.90, 0.38, -0.12))).lerp(K.T('wrist.R') - K.H('wrist.R'), 1 - s2))
    dedos(K, 'L', 1.0)
    dedos(K, 'R', 1.0 + 0.3 * s2)                  # los dedos rodean la nuca
    cuello(K, 8 * s1 + 4 * s2, -3 * s2, 0)                 # cabeza casi neutra, leve molestia


# ------------------------------------------------------------------ colocación en la cama
def _rx(g):
    return Matrix.Rotation(math.radians(g), 4, 'X')


def _ry(g):
    return Matrix.Rotation(math.radians(g), 4, 'Y')


def penetracion(Q, mascara, apoyo):
    if not mascara.any():
        return -1.0, None
    q = Q[mascara]
    h = apoyo.altura(q[:, 0], q[:, 1])
    pen = h - q[:, 2]
    i = int(np.argmax(pen))
    return float(pen[i]), q[i]


def _colchon_tz(Q, grupos):
    """Subir hasta que ningún grupo {máscara: hundimiento} se meta en el colchón más de lo suyo."""
    return max((COLCHON - h) - Q[m, 2].min() for m, h in grupos if m.any())


def resolver_tumbado(K, S, apoyo, rotacion, flexiones, poner, y_cabeza, x_cabeza=0.0, hund_cab=0.012, hund_cuello=0.005,
                     hund_colchon=0.022, grupos=None, extra=None, contra_tronco=False):
    """Busca el ángulo del cuello (flexion/inclinación) y la traslación en y que apoyan cabeza y cuello en la almohada
    con el tronco hundido en el colchón. `poner(K, ang)` aplica la pose con ese ángulo. Devuelve (ang, Matriz del objeto)."""
    mejor = None
    grupos = grupos or [(S.tronco, hund_colchon), (S.piernas, hund_colchon * 0.8)]
    for ang in flexiones:
        poner(K, ang)
        Q0 = S.posar(K, rotacion)
        # la cabeza al sitio pedido (x, y de su centro) y el tronco al colchón
        hc = np.array(rotacion @ K.H('head').to_4d())[:3] + np.array(rotacion.to_3x3() @ (K.D('head') @ Vector((0, -0.01, 0.07))))
        tz = _colchon_tz(Q0, grupos)
        for dy in np.arange(-0.05, 0.0501, 0.005):
            tr = np.array([x_cabeza - hc[0], y_cabeza + dy - hc[1], tz])
            Q = Q0 + tr
            pc, _ = penetracion(Q, S.cabeza, apoyo)
            pn, _ = penetracion(Q, S.cuello, apoyo)
            E = ((pc - hund_cab) / 0.002) ** 2 + (max(pn - hund_cuello, 0) / 0.002) ** 2 + (dy / 0.04) ** 2
            if pn < hund_cuello - 0.01:
                E += ((hund_cuello - 0.01 - pn) / 0.01) ** 2          # el cuello sin apoyo, peor
            if extra:
                E += extra(Q)
            if contra_tronco:
                pt, _ = penetracion(Q, S.tronco, apoyo)
                E += (max(pt - 0.02, 0) / 0.003) ** 2
            if mejor is None or E < mejor[0]:
                mejor = (E, ang, tr)
    E, ang, tr = mejor
    poner(K, ang)
    return ang, Matrix.Translation(Vector(tr)) @ rotacion, E


_CACHE = {}


def _ctx(P):
    arm = P.arm if hasattr(P, 'arm') else P[0]
    body = P.cuerpo if hasattr(P, 'cuerpo') else P[1]
    key = (arm.as_pointer(), body.as_pointer(), arm.name, body.name)
    if _CACHE.get('clave') != key:                 # otra persona (o escena nueva): no reutilizar nada
        _CACHE.clear()
        _CACHE['clave'] = key
        _CACHE['ctx'] = (Cuerpo(arm), Muestra(body))
    return arm, body, _CACHE['ctx'][0], _CACHE['ctx'][1]


def _aplicar(arm, K, Mobj):
    K.aplicar()
    arm.matrix_world = Mobj
    bpy.context.view_layer.update()


def resolver(nombre, t, P, apoyo=None, lado=1):
    """→ (K con la pose, matriz del objeto armature, info)."""
    arm, body, K, S = _ctx(P)
    ap = apoyo if apoyo is not None else Apoyo()
    if nombre == 'boca_arriba':
        # con la forma definitiva (contorno ≈ 11,5 cm, hueco ≈ 6,5 cm hacia y local +0,06) la cabeza va algo más atrás y el
        # contorno se comprime ≈ 3 cm bajo el cuello: cuello en ≈ 15° de flexión (cabeza y espalda en línea)
        ang, M, E = resolver_tumbado(K, S, ap, _rx(-90), np.arange(-6, 24.1, 1.5), pose_boca_arriba, ORIGEN_ALMOHADA[1] + 0.06,
                                    hund_cuello=0.03)
        return K, M, {'flexion_cuello': ang, 'error': E}
    if nombre == 'de_lado':
        rotac = _ry(90 * lado) @ _rx(-90)
        hombro = S.hombro['L' if lado > 0 else 'R']
        def extra(Q):
            p, _ = penetracion(Q, hombro, ap)
            return (max(p, 0) / 0.002) ** 2
        # de lado el hombro se hunde de verdad en el colchón (≈ 7 cm) y la cadera ≈ 5 cm: así la cabeza queda en línea
        ang, M, E = resolver_tumbado(K, S, ap, rotac, np.arange(-15, 15.1, 1.5), lambda K_, a: pose_de_lado(K_, a, lado),
                                     ORIGEN_ALMOHADA[1] + 0.02, x_cabeza=0.20 * lado, hund_cab=0.012, hund_cuello=0.02,
                                     grupos=[(S.tronco, 0.05), (S.piernas, 0.035), (hombro, 0.07), (S.brazos, 0.09)],
                                     extra=extra)
        return K, M, {'inclinacion_cuello': ang, 'error': E}
    if nombre == 'cuello_doblado_alta':
        g = AlmohadaGenerica(alto=0.14)
        ang, M, E = resolver_tumbado(K, S, g, _rx(-90), np.arange(-10, 50.1, 1.5), pose_boca_arriba, 0.76, hund_cab=0.025,
                                     hund_cuello=0.03, contra_tronco=True)
        return K, M, {'flexion_cuello': ang, 'error': E, 'almohada': 'genérica alta 16 cm'}
    if nombre == 'cuello_hundido':
        g = AlmohadaGenerica(alto=0.13, hundido=0.085)
        ang, M, E = resolver_tumbado(K, S, g, _rx(-90), np.arange(-35, 10.1, 1.5), pose_boca_arriba, 0.76, hund_cab=0.035,
                                     hund_cuello=0.03, contra_tronco=True)
        return K, M, {'flexion_cuello': ang, 'error': E, 'almohada': 'genérica blanda hundida'}
    raise ValueError(nombre)


def posar(nombre, t=1.0, P=None, apoyo=None, lado=1):
    """Pone la persona en la pose `nombre` (t de 0 a 1 en las animadas) y devuelve un dict con lo resuelto."""
    arm, body, K, S = _ctx(P)
    if nombre in ('boca_arriba', 'de_lado', 'cuello_doblado_alta', 'cuello_hundido'):
        K, M, info = resolver(nombre, t, P, apoyo, lado)
        _aplicar(arm, K, M)
        # cuánto entran cabeza y cuello en la almohada (para deformar la espuma en la escena)
        ap = apoyo if apoyo is not None else Apoyo()
        if nombre == 'cuello_doblado_alta':
            ap = AlmohadaGenerica(alto=0.14)
        elif nombre == 'cuello_hundido':
            ap = AlmohadaGenerica(alto=0.13, hundido=0.085)
        Q = S.posar(K, M)
        for k_, m_ in (('cabeza', S.cabeza), ('cuello', S.cuello)):
            pen, punto = penetracion(Q, m_, ap)
            info['hundido_' + k_] = round(pen, 4)
            info['punto_' + k_] = None if punto is None else [round(float(c), 4) for c in punto]
        return info
    if nombre == 'girar':
        return girar(t, P, apoyo, lado)
    if nombre == 'incorporarse_nuca':
        return incorporarse(t, P, apoyo)
    raise ValueError(nombre)


def _extremos(P, apoyo, lado):
    key = ('extremos', lado, id(apoyo))
    if key not in _CACHE:
        arm, body, K, S = _ctx(P)
        K, Ma, ia = resolver('boca_arriba', 1, P, apoyo)
        La = dict(K.Lc)
        K, Mb, ib = resolver('de_lado', 1, P, apoyo, lado)
        Lb = dict(K.Lc)
        _CACHE[key] = (La, Ma.copy(), Lb, Mb.copy())
    return _CACHE[key]


def girar(t, P, apoyo=None, lado=1):
    """De boca arriba a de lado: las piernas se doblan primero, el cuerpo rueda y la cabeza pasa del hueco al ala."""
    arm, body, K, S = _ctx(P)
    La, Ma, Lb, Mb = _extremos(P, apoyo, lado)
    ap = apoyo if apoyo is not None else Apoyo()
    s_rueda = _ss((t - 0.15) / 0.75)
    s_piernas = _ss(t / 0.55)
    K.reset()
    hi = 'R' if lado > 0 else 'L'
    Lm = _brazo_cruzado(P, La, hi)
    for b in K.orden:
        qa, qb = La.get(b, Quaternion()), Lb.get(b, Quaternion())
        s = s_piernas if ('leg' in b or 'foot' in b) else s_rueda
        if b in Lm:
            # el brazo de arriba pasa por delante del pecho (no por el aire)
            sa = _ss(s_rueda / 0.5)
            sb = _ss((s_rueda - 0.5) / 0.5)
            K.Lc[b] = qa.slerp(Lm[b], sa) if s_rueda < 0.5 else Lm[b].slerp(qb, sb)
        else:
            K.Lc[b] = qa.slerp(qb, s)
    # rodar alrededor del eje largo del cuerpo y llevar la cabeza al ala
    la, ra, _ = Ma.decompose()
    lb, rb, _ = Mb.decompose()
    R = ra.slerp(rb, s_rueda).to_matrix().to_4x4()
    loc = la.lerp(lb, s_rueda)
    M = Matrix.Translation(loc) @ R
    # el brazo de abajo se desliza por la sábana: su dirección en el mundo gira en horizontal del principio al final
    lo = 'L' if lado > 0 else 'R'
    Ka, Kb = Cuerpo(arm), Cuerpo(arm)
    Ka.Lc, Kb.Lc = dict(La), dict(Lb)
    Rinv = R.to_3x3().inverted()
    for b_, h_ in ((f'upperarm01.{lo}', f'lowerarm01.{lo}'), (f'lowerarm01.{lo}', f'wrist.{lo}')):
        da = Ma.to_3x3() @ (Ka.H(h_) - Ka.H(b_))
        db = Mb.to_3x3() @ (Kb.H(h_) - Kb.H(b_))
        ha, hb = Vector((da.x, da.y, 0)).normalized(), Vector((db.x, db.y, 0)).normalized()
        hz = Vector((ha.x, ha.y)).angle_signed(Vector((hb.x, hb.y)))
        h = (Matrix.Rotation(-hz * s_rueda, 3, 'Z') @ ha)
        z = da.normalized().z * (1 - s_rueda) + db.normalized().z * s_rueda - 0.05 * math.sin(math.pi * s_rueda)
        dw = (h * math.sqrt(max(0.0, 1 - z * z)) + Vector((0, 0, z))).normalized()
        K.apuntar(b_, h_, Rinv @ dw)
    Q = S.posar(K, M)
    # que nada se meta de más en el colchón ni en la almohada: subir lo justo
    # los mismos hundimientos que las dos poses resueltas (boca arriba → de lado), mezclados con el giro
    s = s_rueda
    hombro = S.hombro['L' if lado > 0 else 'R']
    tz = max(0.0, _colchon_tz(Q, [(S.tronco, 0.022 + 0.028 * s), (S.piernas, 0.018 + 0.017 * s),
                                  (hombro, 0.03 + 0.04 * s), (S.brazos, 0.05 + 0.04 * s)]))
    pc, _ = penetracion(Q, S.cabeza, ap)
    tz = max(tz, pc - 0.014)
    M = Matrix.Translation((0, 0, tz)) @ M
    _aplicar(arm, K, M)
    return {'rueda': s_rueda}


def _brazo_cruzado(P, La, s):
    """Giros del brazo `s` cruzado sobre la tripa (pose intermedia al girar)."""
    arm, body, K, S = _ctx(P)
    K2 = Cuerpo(arm)
    K2.Lc = dict(La)
    sx = 1 if s == 'L' else -1
    K2.apuntar(f'upperarm01.{s}', f'lowerarm01.{s}', (-sx * 0.15, -0.45, -0.88))
    K2.apuntar(f'lowerarm01.{s}', f'wrist.{s}', (-sx * 0.95, -0.25, 0.2))
    return {b: K2.Lc.get(b, Quaternion()) for b in K2.orden if b.endswith('.' + s) and ('arm' in b)}


def incorporarse(t, P, apoyo=None):
    arm, body, K, S = _ctx(P)
    La, Ma, _, _ = _extremos(P, apoyo, 1)
    pose_sentado_nuca(K, t)
    # mantener las piernas donde estaban tumbado: rodillas en el mismo sitio y muslos en el colchón
    K0 = Cuerpo(arm)
    K0.Lc = dict(La)
    rod0 = Ma @ K0.H('lowerleg01.L').to_4d()
    rod = Ma @ K.H('lowerleg01.L').to_4d()
    M = Matrix.Translation((rod0 - rod).to_3d()) @ Ma
    Q = S.posar(K, M)
    # sentado, el peso va a las nalgas (se hunden ≈ 4 cm); las piernas, ≈ 1,5 cm
    s1 = _ss(t / 0.75)
    tz = _colchon_tz(Q, [(S.tronco, 0.022 + 0.018 * s1), (S.piernas, 0.022 - 0.007 * s1)])
    M = Matrix.Translation((0, 0, tz)) @ M
    _aplicar(arm, K, M)
    return {}
