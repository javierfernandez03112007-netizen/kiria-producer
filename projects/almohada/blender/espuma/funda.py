"""Plano I, partes 3 y 4: la funda que se quita, la funda en la lavadora y la alternativa de la funda doblada.

- EscenaFunda(forma).quitar(t): una cremallera discreta del mismo gris, en la banda de malla de atrás (a media altura,
  por detrás y por los dos costados hasta cerca de delante: no sale en la foto del cliente), se abre (t 0–0,3) y la tapa
  de la funda (arriba acolchada + banda de malla de encima de la cremallera) se levanta y se desliza hacia delante sobre
  el núcleo (t 0,3–1), dejando ver la espuma. La tela es tela simulada de Blender (cloth, con colisión contra la
  espuma y el suelo): se simula una malla gruesa (≈ 6 mm) y la funda de verdad (la de almohada2, con sus rombos y su malla)
  la sigue con Surface Deform. La simulación se guarda en _cache/ (se repite solo si cambia la forma).
- EscenaLavadora().estado(t): la funda arrugada dentro del tambor de una lavadora genérica de carga frontal (sin marca,
  logos ni letras), puerta abierta; la cámara se acerca despacio (≈ 1 s).
- EscenaDoblada().estado(t): la funda limpia doblada sobre la cama, con luz de mañana.
"""
import hashlib
import json
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import comun as C  # noqa: E402
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from skimage.measure import marching_cubes  # noqa: E402

import almohada2  # noqa: E402
from almohada import nodos, N, mate  # noqa: E402

CACHE = os.environ.get('SIM') or os.path.join(HERE, 'sim')     # simulaciones de tela, en git (todas las máquinas usan la misma)
Z_CREM = float(os.environ.get('Z_CREM', 0.035))     # altura de la cremallera en la banda de malla
Y_CREM = float(os.environ.get('Y_CREM', -0.06))     # la cremallera va por detrás de esta y (la parte de delante hace de bisagra)
COL_CREM = (0.13, 0.135, 0.145)                     # gris de la malla tal como se ve (hilo + agujeros)


def _coords(me):
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V)
    return V.reshape(-1, 3)


def nucleo(m, hueco=0.003, paso=0.0025, nombre='nucleo'):
    """Núcleo de espuma: la forma de la almohada metida `hueco` hacia dentro (marching cubes de la SDF)."""
    from almohada2 import forma2
    xs = np.arange(forma2.X0 + 0.01, forma2.X1 - 0.01, paso)
    ys = np.arange(forma2.Y0 + 0.01, forma2.Y1 - 0.01, paso)
    zs = np.arange(-0.004, 0.17, paso)
    XX, YY = np.meshgrid(xs, ys, indexing='ij')
    F = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for k, z in enumerate(zs):
        F[:, :, k] = (m.sdf(XX.ravel(), YY.ravel(), np.full(XX.size, z)) + hueco).reshape(XX.shape)
    v, f, _, _ = marching_cubes(F, 0.0, spacing=(paso, paso, paso))
    v += np.array([xs[0], ys[0], zs[0]])
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v.tolist(), [], f[:, ::-1].tolist())
    me.update()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', v.ravel())
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mat_espuma_piel(nombre='espuma_piel'):
    """La espuma por fuera (piel del molde): los mismos poros pero más finos y como relieve (bump), sin desplazamiento."""
    import espuma
    m = espuma.mat_espuma(nombre, celda=0.00035, prof=0.00012)
    m.displacement_method = 'BUMP'
    return m


def _banda_crem(P, nrm, m):
    """Puntos en la banda de la cremallera: pared (normal casi horizontal), a la altura Z_CREM y por detrás de Y_CREM."""
    return (np.abs(P[:, 2] - Z_CREM) < 1) & (np.abs(nrm[:, 2]) < 0.6) & (P[:, 1] > Y_CREM)


def _cortar(ob, ancho):
    """Quita las caras de la banda de la cremallera (deja dos bordes: arriba y abajo)."""
    me = ob.data
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    quitar = []
    for fc in bm.faces:
        c = fc.calc_center_median(); n = fc.normal
        if abs(c.z - Z_CREM) < ancho / 2 and abs(n.z) < 0.6 and c.y > Y_CREM:
            quitar.append(fc)
    bmesh.ops.delete(bm, geom=quitar, context='FACES')
    bm.to_mesh(me); bm.free(); me.update()


def _grupo(ob, nombre, idx, peso=1.0):
    g = ob.vertex_groups.new(name=nombre)
    g.add([int(i) for i in idx], peso, 'REPLACE')
    return g


def _punto_triangulo(P, A, B, Cc):
    """Punto más cercano de cada P a su triángulo ABC (vectorizado, Ericson). Devuelve (u, v, w) baricéntricas."""
    ab, ac, ap = B - A, Cc - A, P - A
    d1 = np.sum(ab * ap, 1); d2 = np.sum(ac * ap, 1)
    bp = P - B; d3 = np.sum(ab * bp, 1); d4 = np.sum(ac * bp, 1)
    cp = P - Cc; d5 = np.sum(ab * cp, 1); d6 = np.sum(ac * cp, 1)
    va = d3 * d6 - d5 * d4; vb = d5 * d2 - d1 * d6; vc = d1 * d4 - d3 * d2
    den = np.where(np.abs(va + vb + vc) < 1e-30, 1e-30, va + vb + vc)
    v = vb / den; w = vc / den
    u = 1 - v - w
    # regiones fuera del triángulo: recortar y renormalizar (aproximación suficiente para puntos casi encima)
    uvw = np.clip(np.stack([u, v, w], 1), 0, 1)
    uvw /= np.maximum(uvw.sum(1, keepdims=True), 1e-12)
    return uvw


class Atado:
    """Una malla fina que sigue a una malla gruesa de triángulos: cada vértice, atado al triángulo más cercano en reposo
    (baricéntricas + distancia por la normal). `lado` opcional (+1/−1) limita el atado a los triángulos de ese lado de la
    cremallera, para que nada cruce la abertura."""

    def __init__(self, Pf, V0, T, lado=None, lado_t=None, k=12):
        from scipy.spatial import cKDTree
        cen = V0[T].mean(1)
        idx = np.zeros(len(Pf), int); uvw = np.zeros((len(Pf), 3)); hh = np.zeros(len(Pf))
        grupos = [(np.ones(len(Pf), bool), np.arange(len(T)))] if lado is None else \
            [(lado == sg, np.nonzero(lado_t == sg)[0]) for sg in (1, -1, 0)]
        for sel, tri in grupos:
            if not sel.any() or not len(tri):
                continue
            tr = cKDTree(cen[tri])
            _, cand = tr.query(Pf[sel], k=min(k, len(tri)))
            cand = tri[np.atleast_2d(cand)]
            mejor = np.full(sel.sum(), np.inf); bi = np.zeros(sel.sum(), int); bu = np.zeros((sel.sum(), 3))
            Q = Pf[sel]
            for j in range(cand.shape[1]):
                t_ = T[cand[:, j]]
                A, B, Cc = V0[t_[:, 0]], V0[t_[:, 1]], V0[t_[:, 2]]
                w = _punto_triangulo(Q, A, B, Cc)
                X = w[:, :1] * A + w[:, 1:2] * B + w[:, 2:] * Cc
                d = np.linalg.norm(Q - X, axis=1)
                m = d < mejor
                mejor[m] = d[m]; bi[m] = cand[m, j]; bu[m] = w[m]
            idx[sel] = bi; uvw[sel] = bu
        self.T, self.idx, self.uvw = T, idx, uvw
        X, n = self._base(V0)
        self.h = np.sum((Pf - X) * n, 1)
        self.t = Pf - X - n * self.h[:, None]          # resto tangente (pequeño)

    def _base(self, V):
        t_ = self.T[self.idx]
        A, B, Cc = V[t_[:, 0]], V[t_[:, 1]], V[t_[:, 2]]
        X = self.uvw[:, :1] * A + self.uvw[:, 1:2] * B + self.uvw[:, 2:] * Cc
        n = np.cross(B - A, Cc - A); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        return X, n

    def __call__(self, V):
        X, n = self._base(V)
        return X + n * self.h[:, None] + self.t


def dientes_cremallera(poly, nombre='cremallera', pared=None):
    """Dos filas de dientes pequeños y la cinta, del mismo gris que la malla, siguiendo la pared a la altura Z_CREM.
    Cada diente lleva el atributo 'lado' (+1 arriba, −1 abajo) para separarse al abrir."""
    sel = poly[:, 1] > Y_CREM + 0.004
    # tramos seguidos del contorno por detrás de Y_CREM (empieza en el centro de atrás y gira: un solo tramo)
    pts = poly[sel]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    cortes = np.nonzero(np.diff(d) > 0.02)[0]
    if len(cortes):          # reordenar para que el tramo sea continuo
        k = cortes[0] + 1
        pts = np.r_[pts[k:], pts[:k]]
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    L = d[-1]
    s = np.arange(0.004, L - 0.004, 0.0024)
    x = np.interp(s, d, pts[:, 0]); y = np.interp(s, d, pts[:, 1])
    tx, ty = np.gradient(x), np.gradient(y); tn = np.hypot(tx, ty); tx /= tn; ty /= tn
    # normal hacia fuera (el contorno va en sentido antihorario: fuera = (ty, −tx))
    nx, ny = ty, -tx
    if pared is not None:
        # llevar la cremallera a la superficie real de la pared (la funda está algo más fuera que el contorno)
        from scipy.spatial import cKDTree
        tr = cKDTree(pared[:, :2])
        _, j = tr.query(np.c_[x, y])
        off = (pared[j, 0] - x) * nx + (pared[j, 1] - y) * ny
        from scipy.ndimage import uniform_filter1d
        off = uniform_filter1d(off, 9)
        x = x + nx * off; y = y + ny * off
    bm = bmesh.new()
    lado_l = []
    for k in range(len(s)):
        for lado in (1, -1):
            if (k % 2 == 0) != (lado > 0):
                continue
            c = Vector((x[k] + nx[k] * 0.0006, y[k] + ny[k] * 0.0006, Z_CREM + lado * 0.0008))
            geom = bmesh.ops.create_cube(bm, size=1.0)
            vs = geom['verts']
            M = Matrix(((tx[k], 0, nx[k]), (ty[k], 0, ny[k]), (0, 1, 0))).to_4x4()
            M = Matrix.Translation(c) @ M @ Matrix.Diagonal((0.0019, 0.0021, 0.0011, 1))
            bmesh.ops.transform(bm, matrix=M, verts=vs)
            lado_l += [lado] * len(vs)
    # cinta: dos tiras finas sobre la malla, a cada lado de los dientes
    for lado in (1, -1):
        prev = None
        for k in range(len(s)):
            z0 = Z_CREM + lado * 0.0021; z1 = Z_CREM + lado * 0.0052
            a = bm.verts.new((x[k] + nx[k] * 0.0004, y[k] + ny[k] * 0.0004, z0))
            b = bm.verts.new((x[k] + nx[k] * 0.0004, y[k] + ny[k] * 0.0004, z1))
            lado_l += [lado, lado]
            if prev:
                bm.faces.new((prev[0], a, b, prev[1]) if lado > 0 else (prev[0], prev[1], b, a))
            prev = (a, b)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me); bm.free()
    at = me.attributes.new('lado', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.array(lado_l, float))
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    mt = C.mat_simple('cremallera', COL_CREM, 0.55)
    me.materials.append(mt)
    camino = np.stack([x, y, nx, ny, tx, ty], 1)
    return ob, camino


def cursor_cremallera(nombre='cursor'):
    """Cursor y tirador de plástico, del mismo gris (sin marca)."""
    bm = bmesh.new()
    g = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.transform(bm, matrix=Matrix.Diagonal((0.011, 0.0045, 0.0075, 1)), verts=g['verts'])
    g2 = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0.0035, -0.010)) @ Matrix.Diagonal((0.006, 0.0018, 0.016, 1)), verts=g2['verts'])
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    bv = ob.modifiers.new('bisel', 'BEVEL'); bv.width = 0.0012; bv.segments = 3
    me.materials.append(bpy.data.materials.get('cremallera') or C.mat_simple('cremallera', COL_CREM, 0.55))
    return ob


class EscenaFunda:
    FPS = 30
    N_SIM = int(os.environ.get('N_SIM', 54))        # fotogramas simulados de la tapa (t 0,3–1)

    def __init__(self, forma=None):
        forma = forma or C.cargar_forma()
        self.forma = forma
        C.mundo((0.40, 0.40, 0.41), 0.10)
        C.estudio((0.16, 0.16, 0.165))
        A = almohada2.construir(forma)
        self.m = A['modelo']; self.alta = A['almohada']; self.rib = A['ribete']
        # núcleo de espuma (lo que queda a la vista)
        self.nuc = nucleo(self.m)
        self.nuc.data.materials.append(mat_espuma_piel())
        # malla gruesa para la simulación
        self.proxy = self._proxy()
        _cortar(self.proxy, 0.007)
        _cortar(self.alta, 0.0026)
        A0 = _coords(self.alta.data)
        banda = A0[np.abs(A0[:, 2] - Z_CREM) < 0.004]
        self.dientes, self.camino = dientes_cremallera(A['contorno'], pared=banda)
        self.cursor = cursor_cremallera()
        self.V0 = _coords(self.proxy.data)
        self.D0 = _coords(self.dientes.data)
        self.sim = self._simular()
        # la funda de verdad (y los dientes) sigue a la malla gruesa
        # la funda de verdad y los dientes siguen a la malla gruesa (atado propio a sus triángulos, sin cruzar la abertura)
        T = np.zeros(len(self.proxy.data.polygons) * 3, int); self.proxy.data.polygons.foreach_get('vertices', T); T = T.reshape(-1, 3)
        cen = self.V0[T].mean(1)
        lt = np.where(cen[:, 2] > Z_CREM, 1, -1)
        self.A0 = _coords(self.alta.data)
        la = np.where(self.A0[:, 2] > Z_CREM, 1, -1)
        self.atado = Atado(self.A0, self.V0, T, la, lt)
        lado = np.zeros(len(self.D0)); self.dientes.data.attributes['lado'].data.foreach_get('value', lado)
        self.atado_d = Atado(self.D0, self.V0, T, lado.astype(int), lt)
        self.proxy.hide_render = True
        self.cam = C.camara(lens=40)
        C.area('clave', (0.7, 0.9, 1.0), (0, 0, 0.05), 55, 1.2, (1.0, 0.985, 0.965))
        C.area('relleno', (-0.9, 0.5, 0.45), (0, 0, 0.06), 10, 1.5, (0.96, 0.98, 1.0))
        C.area('recorte', (-0.3, -1.0, 0.6), (0, 0, 0.06), 30, 0.8)

    def _proxy(self):
        o = self.alta.copy(); o.data = self.alta.data.copy(); o.name = 'funda_sim'
        bpy.context.scene.collection.objects.link(o)
        for k in list(o.modifiers):
            o.modifiers.remove(k)
        o.data.materials.clear()
        o.data.remesh_voxel_size = float(os.environ.get('VOXEL_SIM', 0.006))
        bpy.context.view_layer.objects.active = o
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
            bpy.ops.object.voxel_remesh()
        bm = bmesh.new(); bm.from_mesh(o.data)          # triángulos: Surface Deform no admite polígonos cóncavos
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
        o.hide_render = True
        return o

    def _clave(self):
        h = hashlib.md5(json.dumps(self.forma, sort_keys=True).encode()).hexdigest()[:10]
        return os.path.join(CACHE, f'funda_{h}_{self.N_SIM}_{len(self.V0)}.npy')

    def _simular(self):
        ruta = self._clave()
        if os.path.exists(ruta):
            return np.load(ruta)
        sc = bpy.context.scene
        P = self.V0
        me = self.proxy.data
        me.update(); nrm = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('normal', nrm); nrm = nrm.reshape(-1, 3)
        en_pared = (np.abs(nrm[:, 2]) < 0.7)
        cerca = np.abs(P[:, 2] - Z_CREM) < 0.012
        detras = P[:, 1] > Y_CREM
        abajo = (P[:, 2] < Z_CREM) & (~((P[:, 1] <= Y_CREM) & (P[:, 2] > 0.012)))   # lo de debajo de la cremallera y la base
        borde_sup = en_pared & cerca & detras & (P[:, 2] > Z_CREM)
        # se agarra la funda por el centro de atrás (≈ 12 cm del borde de arriba de la cremallera) y se tira hacia
        # arriba y hacia delante, por encima de la almohada: el resto de la tapa va detrás, como tela
        agarre = borde_sup & (np.abs(P[:, 0]) < float(os.environ.get('AGARRE', 0.20))) & (P[:, 1] > 0.10)
        _grupo(self.proxy, 'tirar', np.nonzero(agarre)[0])
        _grupo(self.proxy, 'fijo', np.nonzero(abajo | agarre)[0])
        piv = bpy.data.objects.new('agarre', None); sc.collection.objects.link(piv)
        c0 = P[agarre].mean(0)
        piv.location = tuple(c0)
        bpy.context.view_layer.update()            # matrix_world al día antes de la inversa del gancho
        hk = self.proxy.modifiers.new('tirar', 'HOOK'); hk.object = piv; hk.vertex_group = 'tirar'
        hk.center = piv.location
        hk.matrix_inverse = piv.matrix_world.inverted()
        cl = self.proxy.modifiers.new('tela', 'CLOTH')
        s = cl.settings
        s.quality = 10; s.mass = 0.3; s.tension_stiffness = 15; s.compression_stiffness = 15
        s.shear_stiffness = 5; s.bending_stiffness = float(os.environ.get('RIGIDEZ', 0.12)); s.air_damping = 1.0
        s.vertex_group_mass = 'fijo'; s.pin_stiffness = 1.0
        cs = cl.collision_settings
        cs.collision_quality = 4; cs.distance_min = 0.002; cs.use_self_collision = True; cs.self_distance_min = 0.002
        cs.friction = 2.0
        cl.point_cache.frame_start = 1; cl.point_cache.frame_end = self.N_SIM + 1
        # para chocar, un núcleo algo más pequeño (6 mm por dentro): la tela no empieza pegada a la espuma
        choque = nucleo(self.m, hueco=0.006, paso=0.004, nombre='nucleo_choque')
        choque.hide_render = True
        choque.modifiers.new('choque', 'COLLISION'); choque.collision.thickness_outer = 0.002; choque.collision.cloth_friction = 0.3
        est = bpy.data.objects.get('estudio')
        if est:
            est.modifiers.new('choque', 'COLLISION'); est.collision.thickness_outer = 0.003; est.collision.cloth_friction = 5
        sc.frame_start = 1; sc.frame_end = self.N_SIM + 1
        sc.render.fps = self.FPS
        # recorrido del agarre: arriba, hacia delante por encima, y abajo delante de la almohada
        ruta_ = [(0.0, c0), (0.25, (0, 0.14, 0.26)), (0.55, (0, -0.10, 0.34)), (0.85, (0, -0.42, 0.16)), (1.0, (0, -0.52, 0.03))]
        for f in range(1, self.N_SIM + 2):
            u = (f - 1) / self.N_SIM
            for (ua, pa), (ub, pb) in zip(ruta_[:-1], ruta_[1:]):
                if ua <= u <= ub:
                    k = C.suave((u - ua) / (ub - ua)) * 0.5 + 0.5 * (u - ua) / (ub - ua)
                    piv.location = tuple(np.array(pa) * (1 - k) + np.array(pb) * k)
                    break
            piv.keyframe_insert('location', frame=f)
        out = []
        dg = bpy.context.evaluated_depsgraph_get()
        for f in range(1, self.N_SIM + 2):
            sc.frame_set(f)
            ev = self.proxy.evaluated_get(dg)
            m2 = ev.to_mesh(); out.append(_coords(m2)); ev.to_mesh_clear()
            print('simulación de la funda: fotograma', f, '/', self.N_SIM + 1, flush=True)
        arr = np.array(out, np.float32)
        os.makedirs(CACHE, exist_ok=True); np.save(ruta, arr)
        self.proxy.modifiers.clear()
        bpy.data.objects.remove(piv, do_unlink=True)
        bpy.data.objects.remove(choque, do_unlink=True)
        for o in (est,):
            if o:
                for k in list(o.modifiers):
                    if k.type == 'COLLISION':
                        o.modifiers.remove(k)
        return arr

    def _poner_proxy(self, V):
        me = self.proxy.data
        me.vertices.foreach_set('co', V.ravel()); me.update()
        md = self.dientes.data; md.vertices.foreach_set('co', self.atado_d(V).ravel()); md.update()
        ma = self.alta.data; ma.vertices.foreach_set('co', self.atado(V).ravel()); ma.update()

    def quitar(self, t):
        """0–0,3: el cursor recorre la cremallera y la abre (los dientes se separan detrás); 0,3–1: la tapa se va."""
        if self.proxy.modifiers:
            self.proxy.modifiers.clear()
        x, y, nx, ny, tx, ty = self.camino.T
        n = len(x)
        a = C.suave(t / 0.3)
        k = min(int(a * (n - 1)), n - 1)
        # cursor sobre la cremallera, mirando hacia fuera
        c = Vector((x[k] + nx[k] * 0.003, y[k] + ny[k] * 0.003, Z_CREM))
        M = Matrix(((tx[k], nx[k], 0), (ty[k], ny[k], 0), (0, 0, 1))).to_4x4()
        self.cursor.matrix_world = Matrix.Translation(c) @ M
        self.cursor.hide_render = t > 0.45
        if t <= 0.3:
            # apertura detrás del cursor: lo de arriba sube un poco (hasta 4 mm), sin simulación
            V = self.V0.copy()
            s_cur = k
            from scipy.spatial import cKDTree
            tr = cKDTree(np.c_[x, y])
            dist, j = tr.query(V[:, :2])
            abierto = (j < s_cur) & (V[:, 1] > Y_CREM) & (np.abs(V[:, 2] - Z_CREM) < 0.03) & (V[:, 2] > Z_CREM)
            sep = 0.004 * np.clip((s_cur - j) / 25, 0, 1) * np.exp(-np.abs(V[:, 2] - Z_CREM) / 0.012)
            V[abierto, 2] += sep[abierto]
            V[abierto, 0] += nx[j[abierto]] * sep[abierto] * 0.4
            V[abierto, 1] += ny[j[abierto]] * sep[abierto] * 0.4
            self._poner_proxy(V)
        else:
            u = (t - 0.3) / 0.7 * (len(self.sim) - 1)
            i = int(math.floor(u)); fr = u - i
            V = self.sim[min(i, len(self.sim) - 1)] * (1 - fr) + self.sim[min(i + 1, len(self.sim) - 1)] * fr
            self._poner_proxy(V)
        # cámara: detrás a la izquierda y arriba (se ve la cremallera y luego la espuma)
        d = np.array(C.mezcla((-0.30, 0.90, 0.45), (-0.95, -0.05, 0.75), C.suave(max(t - 0.25, 0) / 0.75)))
        d /= np.linalg.norm(d)
        o = np.array(C.mezcla((0.0, 0.16, 0.055), (0.0, -0.10, 0.06), C.suave(max(t - 0.25, 0) / 0.75)))
        P = self.V0[::40]
        if t < 0.3:      # cerca de la cremallera (la mitad de atrás)
            Q = P[P[:, 1] > 0.0]
        else:            # toda la almohada y la tapa que cae delante
            Q = np.r_[P, P * np.array([1, 1, 0]) + np.array([0, -0.30, 0.0])]
        D1 = float(os.environ.get('DIST_CREM', 0.30))
        D2 = C.encuadrar(self.cam, o, d, np.r_[P, P * np.array([1, 1, 0]) + np.array([0, -0.30, 0.0])], 0.02)
        k = C.suave((t - 0.25) / 0.45)
        C.mirar(self.cam, o + d * (D1 * (1 - k) + D2 * k), o)


# ---------------------------------------------------------------------- lavadora
def mat_acero_tambor():
    m = bpy.data.materials.new('acero_tambor')
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (0.55, 0.56, 0.57, 1); bs.inputs['Metallic'].default_value = 1.0
    bs.inputs['Roughness'].default_value = 0.35
    lk.new(bs.outputs[0], out.inputs['Surface'])
    # agujeros del tambor (rejilla de puntos en coordenadas UV del cilindro)
    tc = N(nt, 'ShaderNodeTexCoord')
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (90, 30, 1)
    lk.new(tc.outputs['UV'], mp.inputs['Vector'])
    vo = N(nt, 'ShaderNodeTexVoronoi', feature='F1'); vo.inputs['Randomness'].default_value = 0.0; vo.inputs['Scale'].default_value = 1.0
    lk.new(mp.outputs[0], vo.inputs['Vector'])
    mr = N(nt, 'ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.12; mr.inputs['From Max'].default_value = 0.16
    lk.new(vo.outputs['Distance'], mr.inputs['Value'])
    c = N(nt, 'ShaderNodeMix', data_type='RGBA'); c.inputs['A'].default_value = (0.01, 0.01, 0.01, 1); c.inputs['B'].default_value = (0.55, 0.56, 0.57, 1)
    lk.new(mr.outputs[0], c.inputs['Factor']); lk.new(c.outputs['Result'], bs.inputs['Base Color'])
    bu = N(nt, 'ShaderNodeBump'); bu.inputs['Distance'].default_value = 0.002
    lk.new(mr.outputs[0], bu.inputs['Height']); lk.new(bu.outputs[0], bs.inputs['Normal'])
    return m


def lavadora_generica():
    """Carga frontal genérica: mueble blanco 60 × 60 × 85 cm con cantos redondeados, panel liso con un mando sin
    números, puerta redonda abierta (aro blanco, cristal ahumado), junta de goma gris y tambor de acero perforado.
    Origen: centro de la base delantera; la boca del tambor mira a −Y, a 0,47 m de altura."""
    obs = []
    blanco = C.mat_simple('lav_blanco', (0.80, 0.80, 0.80), 0.25, **{'Coat Weight': 0.4})
    goma = C.mat_simple('lav_goma', (0.10, 0.10, 0.11), 0.6)
    gris = C.mat_simple('lav_gris', (0.35, 0.35, 0.36), 0.35)
    cristal = bpy.data.materials.new('lav_cristal'); cristal.use_nodes = True
    b = cristal.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 1.0; b.inputs['Roughness'].default_value = 0.02
    b.inputs['Base Color'].default_value = (0.55, 0.58, 0.60, 1); b.inputs['IOR'].default_value = 1.5
    # mueble con el hueco de la boca
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.30, 0.425)); cu = bpy.context.active_object
    cu.scale = (0.60, 0.60, 0.85); bpy.ops.object.transform_apply(scale=True)
    for (rr, dd, yy) in ((0.175, 0.12, 0.0), (0.25, 0.54, 0.31)):      # boca en el frente y hueco del tambor dentro
        bpy.ops.mesh.primitive_cylinder_add(radius=rr, depth=dd, location=(0, yy, 0.47), rotation=(math.pi / 2, 0, 0), vertices=96)
        hueco = bpy.context.active_object
        bo = cu.modifiers.new('hueco', 'BOOLEAN'); bo.object = hueco; bo.operation = 'DIFFERENCE'
        bpy.context.view_layer.objects.active = cu
        with bpy.context.temp_override(object=cu, active_object=cu):
            bpy.ops.object.modifier_apply(modifier='hueco')
        bpy.data.objects.remove(hueco, do_unlink=True)
    bv = cu.modifiers.new('bisel', 'BEVEL'); bv.width = 0.012; bv.segments = 4; bv.limit_method = 'ANGLE'
    cu.data.materials.append(blanco); obs.append(cu)
    # tambor
    bpy.ops.mesh.primitive_cylinder_add(radius=0.235, depth=0.36, location=(0, 0.26, 0.47), rotation=(math.pi / 2, 0, 0), vertices=128, end_fill_type='NOTHING')
    ta = bpy.context.active_object; ta.name = 'tambor'; ta.data.materials.append(mat_acero_tambor())
    for p in ta.data.polygons:
        p.use_smooth = True
    bpy.ops.mesh.primitive_circle_add(radius=0.235, location=(0, 0.44, 0.47), rotation=(math.pi / 2, 0, 0), vertices=128, fill_type='NGON')
    fo = bpy.context.active_object; fo.name = 'tambor_fondo'; fo.data.materials.append(ta.data.materials[0])
    obs += [ta, fo]
    # junta de goma (toro que une la boca con el tambor)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.03, location=(0, 0.035, 0.47), rotation=(math.pi / 2, 0, 0), major_segments=96, minor_segments=24)
    ju = bpy.context.active_object; ju.name = 'junta'; ju.data.materials.append(goma); obs.append(ju)
    for p in ju.data.polygons:
        p.use_smooth = True
    # puerta abierta (bisagra a la izquierda, girada 105°)
    piv = bpy.data.objects.new('lav_bisagra', None); bpy.context.scene.collection.objects.link(piv)
    piv.location = (-0.215, -0.01, 0.47)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.195, minor_radius=0.03, location=(0.215, -0.03, 0.0), rotation=(math.pi / 2, 0, 0), major_segments=96, minor_segments=24)
    aro = bpy.context.active_object; aro.data.materials.append(blanco); aro.parent = piv
    for p in aro.data.polygons:
        p.use_smooth = True
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.30, location=(0.215, 0.20, 0.0), segments=64, ring_count=32)
    vi = bpy.context.active_object
    bm = bmesh.new(); bm.from_mesh(vi.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > -0.215], context='VERTS')
    bm.to_mesh(vi.data); bm.free()
    so = vi.modifiers.new('g', 'SOLIDIFY'); so.thickness = 0.006
    vi.data.materials.append(cristal); vi.parent = piv
    for p in vi.data.polygons:
        p.use_smooth = True
    piv.rotation_euler = (0, 0, math.radians(-82))
    obs += [aro, vi, piv]
    # panel de mandos liso: un mando giratorio sin marcas
    bpy.ops.mesh.primitive_cylinder_add(radius=0.028, depth=0.02, location=(0.18, -0.005, 0.77), rotation=(math.pi / 2, 0, 0), vertices=64)
    mn = bpy.context.active_object; mn.data.materials.append(gris)
    bv = mn.modifiers.new('b', 'BEVEL'); bv.width = 0.004; bv.segments = 3
    obs.append(mn)
    return obs


class EscenaLavadora:
    N_SIM = 80

    def __init__(self):
        C.mundo((0.42, 0.42, 0.43), 0.12)
        bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
        su = bpy.context.active_object; su.data.materials.append(C.mat_simple('suelo_lav', (0.30, 0.30, 0.31), 0.5))
        bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0.62, 2.0), rotation=(math.pi / 2, 0, 0))
        pa = bpy.context.active_object; pa.data.materials.append(C.mat_simple('pared_lav', (0.55, 0.55, 0.55), 0.9))
        self.obs = lavadora_generica()
        self.tela = self._funda_arrugada()
        self.cam = C.camara(lens=35)
        C.area('ventana', (-1.2, -1.0, 1.4), (0, 0.2, 0.47), 22, 1.4, (1.0, 0.98, 0.95))
        C.area('relleno', (1.0, -1.2, 0.8), (0, 0.2, 0.47), 8, 1.5)
        C.area('dentro', (0.0, -0.5, 0.52), (0, 0.3, 0.42), 5, 0.25)

    def _funda_arrugada(self):
        """Una pieza de tela con la cara acolchada blanca y la banda de malla gris, que cae al fondo del tambor
        (simulación de tela, guardada en _cache/)."""
        import tejido
        ruta = os.path.join(CACHE, f'lavadora_{self.N_SIM}.npy')
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=72, y_subdivisions=60, size=1.0, location=(0, 0.25, 0.60),
                                        rotation=(math.radians(28), math.radians(18), 0))
        ob = bpy.context.active_object; ob.scale = (0.52, 0.42, 1)
        bpy.ops.object.transform_apply(scale=True, rotation=True, location=True)
        me = ob.data
        V = _coords(me)
        uv = me.uv_layers.active or me.uv_layers.new(name='UVMap')
        li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
        uvn = me.uv_layers.new(name='uv_tela'); uvn.data.foreach_set('uv', (V[li][:, [0, 2]] * 1.0).ravel())
        uvm = me.uv_layers.new(name='uv_malla'); uvm.data.foreach_set('uv', (V[li][:, [0, 2]]).ravel())
        me.materials.append(almohada2.mat_tela()); me.materials.append(almohada2.mat_malla())
        cen = np.array([p.center[:] for p in me.polygons])
        mi = (np.abs(cen[:, 2] - 0.60) > 0.07).astype(int)          # bandas de malla a los lados
        me.polygons.foreach_set('material_index', mi)
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
        if os.path.exists(ruta):
            sim = np.load(ruta)
        else:
            col = [o for o in self.obs if o.name in ('tambor', 'tambor_fondo', 'junta')]
            for o in col:
                if o.name == 'tambor':            # normales hacia dentro: la tela choca por dentro del tambor
                    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
                o.modifiers.new('choque', 'COLLISION'); o.collision.thickness_outer = 0.004; o.collision.thickness_inner = 0.02
            cl = ob.modifiers.new('tela', 'CLOTH'); s = cl.settings
            s.quality = 6; s.mass = 0.25; s.bending_stiffness = 6.0; s.air_damping = 2
            cs = cl.collision_settings; cs.use_self_collision = True; cs.distance_min = 0.003; cs.self_distance_min = 0.002
            cl.point_cache.frame_end = self.N_SIM
            sc = bpy.context.scene
            out = []
            dg = bpy.context.evaluated_depsgraph_get()
            for f in range(1, self.N_SIM + 1):
                sc.frame_set(f)
                ev = ob.evaluated_get(dg); m2 = ev.to_mesh(); out.append(_coords(m2)); ev.to_mesh_clear()
                print('simulación lavadora', f, flush=True)
            sim = np.array(out, np.float32); os.makedirs(CACHE, exist_ok=True); np.save(ruta, sim)
            ob.modifiers.clear()
            for o in col:
                o.modifiers.remove(o.modifiers['choque'])
        me.vertices.foreach_set('co', sim[-1].ravel()); me.update()
        so = ob.modifiers.new('grosor', 'SOLIDIFY'); so.thickness = 0.004
        sd = ob.modifiers.new('suave', 'SUBSURF'); sd.levels = 1; sd.render_levels = 2
        return ob

    def estado(self, t):
        o = np.array((-0.10, 0.20, 0.40))
        p = np.array(C.mezcla((0.12, -0.85, 0.80), (0.10, -0.75, 0.74), C.suave(t)))
        C.mirar(self.cam, p, o)


# ---------------------------------------------------------------------- funda doblada sobre la cama
class EscenaDoblada:
    def __init__(self):
        import tejido
        C.mundo((0.45, 0.44, 0.42), 0.20)
        # cama: colchón con una sábana blanca con arrugas suaves
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=260, y_subdivisions=260, size=3.0, location=(0, 0, 0.55))
        cama = bpy.context.active_object
        me = cama.data; V = _coords(me)
        rng = np.random.default_rng(2)
        z = np.zeros(len(V))
        for k in range(14):
            c = rng.uniform(-0.8, 0.8, 2); r = rng.uniform(0.05, 0.25); a = rng.uniform(-0.004, 0.006)
            z += a * np.exp(-((V[:, 0] - c[0]) ** 2 + (V[:, 1] - c[1]) ** 2) / (2 * r * r))
        V[:, 2] += z; me.vertices.foreach_set('co', V.ravel()); me.update()
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
        sab = tejido.mat_punto('sabana', (0.78, 0.78, 0.77), esc=1.6)
        uv = me.uv_layers.active
        li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
        uv.data.foreach_set('uv', V[li, :2].ravel())
        me.materials.append(sab)
        bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 1.0, 1.5), rotation=(math.pi / 2, 0, 0))
        pa = bpy.context.active_object; pa.data.materials.append(C.mat_simple('pared_dorm', (0.50, 0.47, 0.43), 0.9))
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.95, 0.85)); cb = bpy.context.active_object
        cb.scale = (1.6, 0.06, 0.6); bpy.ops.object.transform_apply(scale=True)
        bv = cb.modifiers.new('b', 'BEVEL'); bv.width = 0.02; bv.segments = 4
        cb.data.materials.append(C.mat_simple('cabecero', (0.33, 0.30, 0.27), 0.7))
        self.pila = self._doblada()
        self.cam = C.camara(lens=50)
        # luz de mañana por una ventana a la izquierda, cálida y suave
        C.area('ventana', (-1.4, 0.4, 1.3), (0, 0, 0.6), 110, 1.2, (1.0, 0.93, 0.84))
        C.area('relleno', (0.9, -1.2, 1.1), (0, 0, 0.6), 18, 2.0, (0.95, 0.97, 1.0))

    def _doblada(self):
        """Funda doblada en zigzag (una tira de tela de 5 mm que se pliega tres veces), con la parte de malla gris en
        la capa del medio: se ve en los cantos. Arrugas suaves para que parezca tela y no cartón."""
        W, D, e = 0.30, 0.21, 0.0055
        capas = 4
        r = 0.0062                                   # radio del pliegue (centro de la tela)
        pts = []
        z = 0.553 + e / 2
        for k in range(capas):
            xs = np.linspace(-W / 2 + r, W / 2 - r, 60)
            if k % 2:
                xs = xs[::-1]
            pts += [(x, z) for x in xs]
            if k < capas - 1:
                lado = 1 if k % 2 == 0 else -1
                cx = (W / 2 - r) * lado
                for a in np.linspace(0, math.pi, 14)[1:-1]:
                    pts.append((cx + lado * r * math.sin(a), z + r - r * math.cos(a)))
                z += 2 * r
        pts = np.array(pts)
        sl = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
        ys = np.linspace(-D / 2, D / 2, 90)
        rng = np.random.default_rng(4)
        V = []
        for (x, zz), ss in zip(pts, sl):
            for y in ys:
                V.append((x, y, zz))
        V = np.array(V)
        # arrugas suaves y algo de hinchado entre pliegues
        ondas = np.zeros(len(V))
        for _ in range(10):
            c = rng.uniform(-1, 1, 2) * [W / 2, D / 2]; rr = rng.uniform(0.02, 0.06); a = rng.uniform(-0.0012, 0.0012)
            ondas += a * np.exp(-((V[:, 0] - c[0]) ** 2 + (V[:, 1] - c[1]) ** 2) / (2 * rr * rr))
        capa = np.round((V[:, 2] - 0.553 - e / 2) / (2 * r))
        V[:, 2] += ondas * (0.4 + 0.2 * capa) - 0.0012 * (np.abs(V[:, 1]) / (D / 2)) ** 3
        nsx, ny = len(pts), len(ys)
        ii = np.arange(nsx * ny).reshape(nsx, ny)
        F = np.stack([ii[:-1, :-1].ravel(), ii[:-1, 1:].ravel(), ii[1:, 1:].ravel(), ii[1:, :-1].ravel()], 1)
        me = bpy.data.meshes.new('funda_doblada')
        me.from_pydata(V.tolist(), [], F.tolist()); me.update()
        S = np.repeat(sl, ny); Y = np.tile(ys, nsx)
        li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
        uvt = me.uv_layers.new(name='uv_tela'); uvt.data.foreach_set('uv', np.c_[S[li], Y[li]].ravel())
        uvm = me.uv_layers.new(name='uv_malla'); uvm.data.foreach_set('uv', np.c_[S[li], Y[li]].ravel())
        me.materials.append(bpy.data.materials.get('tela_acolchada') or almohada2.mat_tela())
        me.materials.append(bpy.data.materials.get('malla_gris') or almohada2.mat_malla())
        Ls = sl[-1]
        sc_ = np.array([np.mean(S[list(p.vertices)]) for p in me.polygons])
        mi = ((sc_ > 0.42 * Ls) & (sc_ < 0.62 * Ls)).astype(int)
        me.polygons.foreach_set('material_index', mi)
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
        ob = bpy.data.objects.new('funda_doblada', me); bpy.context.scene.collection.objects.link(ob)
        so = ob.modifiers.new('grosor', 'SOLIDIFY'); so.thickness = e; so.offset = 0.0; so.use_even_offset = True
        sd = ob.modifiers.new('suave', 'SUBSURF'); sd.levels = 1; sd.render_levels = 2
        return [ob]

    def estado(self, t):
        o = np.array((0.0, 0.0, 0.565))
        d = np.array(C.mezcla((-0.35, -0.80, 0.36), (-0.28, -0.80, 0.32), C.suave(t))); d /= np.linalg.norm(d)
        P = np.array([[sx * 0.16, sy * 0.11, 0.55 + sz * 0.045] for sx in (-1, 1) for sy in (-1, 1) for sz in (0, 1)])
        C.encuadrar(self.cam, o, d, P, 0.0)
