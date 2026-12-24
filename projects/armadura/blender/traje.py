"""La armadura (diseño propio: nada del traje de Marvel, ni rojo y dorado, ni círculo en el pecho, ni su cara de casco).
Cada pieza es una placa de metal sacada de la forma del cuerpo: la zona del cuerpo de sus huesos, hinchada hacia fuera (lo
justo para quedar por fuera de la ropa), alisada (sin músculos), con caras planas en brazos y piernas (sección poligonal, de
pieza mecanizada), recortada por planos, con grosor, bisel y subdivisión. Las piezas que se abren (antebrazos, brazos,
piernas, pecho, casco) van en dos mitades. Guantes por falanges. Casco propio: cúpula lisa, visera de cristal con una línea
de luz, la cara baja desde la frente y la parte de atrás se cierra en dos mitades.

    import traje
    T = traje.construir(P)          # P = persona.construir_persona(...)
    traje.puesta(T)                 # todas las piezas en su sitio (pose de reposo)

T[nombre] = {'obs': [mitades], 'hueso': hueso que la lleva, 'rest': [matriz de cada mitad en reposo], 'bisagra': (punto,
eje) o None, 'orden': n}. Metros, Z arriba, la persona mira a −Y (L = su izquierda = +X).
"""
import math
import os
import sys

import numpy as np
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mh_blender  # noqa: E402
import persona as PS  # noqa: E402

LUZ_COLOR = (0.80, 0.90, 1.0)


# ------------------------------------------------------------------ nodos
def _n(nt, tipo, **kw):
    return PS.N(nt, tipo, **kw)


def VM(nt, op, a, b=None):
    n = nt.nodes.new('ShaderNodeVectorMath')
    n.operation = op
    for i, x in enumerate((a, b)):
        if x is None:
            continue
        if isinstance(x, (tuple, list)):
            n.inputs[i].default_value = x
        else:
            nt.links.new(x, n.inputs[i])
    return n.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs['Vector']


def MR(nt, v, a, b, t0=0.0, t1=1.0):
    n = nt.nodes.new('ShaderNodeMapRange')
    n.interpolation_type = 'SMOOTHSTEP'
    n.clamp = True
    for k, x in (('From Min', a), ('From Max', b)):
        if isinstance(x, (int, float)):
            n.inputs[k].default_value = x
        else:
            nt.links.new(x, n.inputs[k])
    n.inputs['To Min'].default_value = t0
    n.inputs['To Max'].default_value = t1
    nt.links.new(v, n.inputs['Value'])
    return n.outputs['Result']


def OBJ(nt, nombre, salida='Vector'):
    a = nt.nodes.new('ShaderNodeAttribute')
    a.attribute_type = 'OBJECT'
    a.attribute_name = nombre
    return a.outputs[salida]


# ------------------------------------------------------------------ materiales
def _lineas_luz(nt, tc):
    """Máscara de la línea de luz de cada pieza (propiedades del objeto luz_c, luz_n, luz_a, luz_f, luz_w, luz_l): la
    franja |(p − c)·n| < w, de largo 2l en la dirección a, solo en la cara que mira hacia f. Sin propiedades → 0."""
    d = VM(nt, 'SUBTRACT', tc.outputs['Object'], OBJ(nt, 'luz_c'))
    w = OBJ(nt, 'luz_w', 'Fac')
    l_ = OBJ(nt, 'luz_l', 'Fac')
    dn = PS.M(nt, 'ABSOLUTE', VM(nt, 'DOT_PRODUCT', d, OBJ(nt, 'luz_n')))
    da = PS.M(nt, 'ABSOLUTE', VM(nt, 'DOT_PRODUCT', d, OBJ(nt, 'luz_a')))
    df = VM(nt, 'DOT_PRODUCT', tc.outputs['Normal'], OBJ(nt, 'luz_f'))
    m = MR(nt, dn, PS.M(nt, 'MULTIPLY', w, 0.55), w, 1.0, 0.0)
    m = PS.M(nt, 'MULTIPLY', m, MR(nt, da, PS.M(nt, 'MULTIPLY', l_, 0.92), l_, 1.0, 0.0))
    m = PS.M(nt, 'MULTIPLY', m, MR(nt, df, 0.25, 0.6))
    ranura = MR(nt, dn, w, PS.M(nt, 'MULTIPLY', w, 1.9), 1.0, 0.0)         # la ranura un poco más ancha que la luz
    ranura = PS.M(nt, 'MULTIPLY', ranura, MR(nt, da, l_, PS.M(nt, 'ADD', l_, 0.004), 1.0, 0.0))
    ranura = PS.M(nt, 'MULTIPLY', ranura, MR(nt, df, 0.2, 0.5))
    return m, ranura


def mat_metal(nombre='metal', color='#666b72', rough=0.34, desgaste=0.45, coat=0.5, rayas=1.0):
    """Metal satinado con barniz: rugosidad en manchas, rayitas finas de mecanizado, cantos algo más claros y gastados, y la
    línea de luz de cada pieza (ranura oscura con luz blanca dentro, que se enciende al final con el valor 'luz')."""
    m = bpy.data.materials.new(nombre)
    nt = PS._nodos(m)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    bs = _n(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Metallic'].default_value = 1.0
    bs.inputs['Coat Weight'].default_value = coat
    bs.inputs['Coat Roughness'].default_value = 0.07
    PS.L(nt, bs.outputs[0], out.inputs[0])
    tc = _n(nt, 'ShaderNodeTexCoord')
    n1 = _n(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    n1.inputs['Scale'].default_value = 6.0
    n1.inputs['Detail'].default_value = 7
    PS.L(nt, tc.outputs['Object'], n1.inputs['Vector'])
    mp = _n(nt, 'ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 1.0, 45.0)
    PS.L(nt, tc.outputs['Object'], mp.inputs['Vector'])
    n2 = _n(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    n2.inputs['Scale'].default_value = 150.0
    n2.inputs['Detail'].default_value = 2
    PS.L(nt, mp.outputs['Vector'], n2.inputs['Vector'])
    geo = _n(nt, 'ShaderNodeNewGeometry')
    canto = PS.M(nt, 'MULTIPLY', PS.M(nt, 'SUBTRACT', geo.outputs['Pointiness'], 0.53), 10.0, clamp=True)
    canto = PS.M(nt, 'MULTIPLY', canto, desgaste, clamp=True)
    luz, ranura = _lineas_luz(nt, tc)
    col = PS.MIX(nt, canto, PS.srgb(color), PS.srgb('#b4b9bf'))
    col = PS.MIX(nt, PS.M(nt, 'MULTIPLY', n1.outputs['Fac'], 0.22), col, PS.srgb('#3c3f44'))
    col = PS.MIX(nt, ranura, col, (0.012, 0.012, 0.014, 1))
    PS.L(nt, col, bs.inputs['Base Color'])
    r = PS.M(nt, 'ADD', PS.M(nt, 'MULTIPLY', PS.M(nt, 'SUBTRACT', n1.outputs['Fac'], 0.5), 0.14), rough)
    r = PS.M(nt, 'ADD', r, PS.M(nt, 'MULTIPLY', PS.M(nt, 'SUBTRACT', n2.outputs['Fac'], 0.5), 0.10 * rayas))
    r = PS.M(nt, 'SUBTRACT', r, PS.M(nt, 'MULTIPLY', canto, 0.08))
    r = PS.M(nt, 'ADD', r, PS.M(nt, 'MULTIPLY', ranura, 0.3), clamp=True)
    PS.L(nt, r, bs.inputs['Roughness'])
    alt = PS.M(nt, 'ADD', PS.M(nt, 'MULTIPLY', n2.outputs['Fac'], 0.012 * rayas), PS.M(nt, 'MULTIPLY', ranura, -1.0))
    bump = _n(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.45
    bump.inputs['Distance'].default_value = 0.0012
    PS.L(nt, alt, bump.inputs['Height'])
    PS.L(nt, bump.outputs['Normal'], bs.inputs['Normal'])
    v = _n(nt, 'ShaderNodeValue')
    v.name = 'luz'
    v.label = 'luz'
    v.outputs[0].default_value = 0.0
    PS.L(nt, PS.MIX(nt, luz, (0, 0, 0, 1), (*LUZ_COLOR, 1)), bs.inputs['Emission Color'])
    PS.L(nt, PS.M(nt, 'MULTIPLY', PS.M(nt, 'MULTIPLY', v.outputs[0], 22.0), OBJ(nt, 'luz_on', 'Fac')), bs.inputs['Emission Strength'])
    return m


def mat_compuesto(nombre='compuesto'):
    """Interior, juntas y articulaciones: compuesto negro mate con una trama finísima."""
    m = bpy.data.materials.new(nombre)
    nt = PS._nodos(m)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    bs = _n(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (0.016, 0.016, 0.018, 1)
    bs.inputs['Roughness'].default_value = 0.55
    bs.inputs['Sheen Weight'].default_value = 0.3
    tc = _n(nt, 'ShaderNodeTexCoord')
    w = _n(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    w.inputs['Scale'].default_value = 260.0
    PS.L(nt, tc.outputs['Object'], w.inputs['Vector'])
    b = _n(nt, 'ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.15
    PS.L(nt, w.outputs['Fac'], b.inputs['Height'])
    PS.L(nt, b.outputs['Normal'], bs.inputs['Normal'])
    PS.L(nt, bs.outputs[0], out.inputs[0])
    return m


def mat_visor(nombre='visor'):
    """Cristal ahumado casi negro y muy pulido, con una línea de luz fina en el centro (se enciende con 'luz')."""
    m = bpy.data.materials.new(nombre)
    nt = PS._nodos(m)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    bs = _n(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (0.003, 0.003, 0.004, 1)
    bs.inputs['Roughness'].default_value = 0.04
    bs.inputs['Coat Weight'].default_value = 1.0
    bs.inputs['Coat Roughness'].default_value = 0.01
    PS.L(nt, bs.outputs[0], out.inputs[0])
    tc = _n(nt, 'ShaderNodeTexCoord')
    luz, _ = _lineas_luz(nt, tc)
    v = _n(nt, 'ShaderNodeValue')
    v.name = 'luz'
    v.label = 'luz'
    v.outputs[0].default_value = 0.0
    PS.L(nt, PS.MIX(nt, luz, (0, 0, 0, 1), (*LUZ_COLOR, 1)), bs.inputs['Emission Color'])
    PS.L(nt, PS.M(nt, 'MULTIPLY', PS.M(nt, 'MULTIPLY', v.outputs[0], 30.0), OBJ(nt, 'luz_on', 'Fac')), bs.inputs['Emission Strength'])
    return m


def encender(T, v):
    """Enciende (1) o apaga (0) todas las líneas de luz."""
    for m in T['_mats'].values():
        if m.node_tree and 'luz' in m.node_tree.nodes:
            m.node_tree.nodes['luz'].outputs[0].default_value = v


# ------------------------------------------------------------------ molde: el cuerpo base en reposo y su ropa
class Molde:
    """El cuerpo base (sin subdividir) en la pose base de javi.py: la armadura se hace sobre esa pose."""
    def __init__(self, arm, ropa=()):
        import javi
        a2, ob = mh_blender.importar('hombre', 'molde')
        self.ob = ob
        self.arm_molde = a2
        self.K = javi.posar(a2)
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        oe = ob.evaluated_get(dg)
        me = oe.to_mesh()
        self.X = np.array([v.co[:] for v in me.vertices])
        self.Nv = np.array([v.normal[:] for v in me.vertices])
        self.F = [list(p.vertices) for p in me.polygons]
        oe.to_mesh_clear()
        self.W = PS.pesos_densos(ob)
        self.arm = arm
        self.bvh = BVHTree.FromPolygons(self.X.tolist(), self.F)
        Vs, Fs = [], []
        for o in ropa:
            Mw = o.matrix_world
            b = len(Vs)
            Vs += [tuple(Mw @ v.co) for v in o.data.vertices]
            Fs += [[b + i for i in p.vertices] for p in o.data.polygons]
        self.bvh_ropa = BVHTree.FromPolygons(Vs, Fs) if Fs else None
        self.h_ropa = np.zeros(len(self.X))
        if self.bvh_ropa is not None:
            for i in range(len(self.X)):
                n = Vector(self.Nv[i])
                hit = self.bvh_ropa.ray_cast(Vector(self.X[i]) - n * 0.004, n, 0.09)
                if hit[0] is not None:
                    self.h_ropa[i] = max(0.0, hit[3] - 0.004)

    def fuera(self, X, minimo, margen_ropa):
        """Empuja cada punto a ≥ minimo de la piel y ≥ margen_ropa por fuera de la ropa."""
        for i in range(len(X)):
            p = Vector(X[i])
            co, nr, _i, d = self.bvh.find_nearest(p)
            if co is not None and (p - co).dot(nr) < minimo:
                p = co + nr * minimo
            if self.bvh_ropa is not None:
                co, nr, _i, d = self.bvh_ropa.find_nearest(p)
                if co is not None and d < 0.06 and (p - co).dot(nr) < margen_ropa:
                    p = co + nr * margen_ropa
            X[i] = p[:]
        return X

    def w(self, *huesos, k=1.0):
        out = np.zeros(len(self.X))
        for h in huesos:
            out += self.W.get(h, 0)
        return out * k

    def J(self, hueso, extremo='head'):
        return np.array((self.K.H(hueso) if extremo == 'head' else self.K.T(hueso))[:])

    def borrar(self):
        for o in (self.ob, self.arm_molde):
            bpy.data.objects.remove(o, do_unlink=True)


def _malla(nombre, X, F):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(np.asarray(X).tolist(), [], F)
    me.update()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _vecinos_region(X, F):
    E = set()
    for f in F:
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]
            E.add((min(a, b), max(a, b)))
    E = np.array(sorted(E))
    return PS._vecinos(len(X), E)


def _u(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def facetar(X, A, B, n=8, fase=0.0, nb=20):
    """Sección poligonal de n caras planas alrededor del eje A→B: cada cara es el plano que envuelve por fuera los puntos de
    su sector (solo se mueve hacia fuera: nunca entra en el cuerpo). Las caras cambian despacio a lo largo del eje."""
    A, B = np.asarray(A, float), np.asarray(B, float)
    ax = _u(B - A)
    ref = np.array([0.0, -1.0, 0.0])
    u = _u(ref - ax * (ref @ ax))
    w = np.cross(ax, u)
    v = X - A
    t = v @ ax
    rad = v - np.outer(t, ax)
    x1, x2 = rad @ u, rad @ w
    th = np.arctan2(x2, x1)
    r = np.hypot(x1, x2)
    paso = 2 * np.pi / n
    k = np.round((th - fase) / paso)
    phi = fase + k * paso
    a = r * np.cos(th - phi)
    kk = (k % n).astype(int)
    t0, t1 = t.min(), t.max()
    tb = np.linspace(t0, t1, nb)
    bins = np.clip(np.round((t - t0) / (t1 - t0 + 1e-9) * (nb - 1)).astype(int), 0, nb - 1)
    amax = np.full((n, nb), np.nan)
    for i in range(len(X)):
        if np.isnan(amax[kk[i], bins[i]]) or a[i] > amax[kk[i], bins[i]]:
            amax[kk[i], bins[i]] = a[i]
    for j in range(n):
        ok = ~np.isnan(amax[j])
        if ok.sum() == 0:
            amax[j] = np.nanmax(amax)
            continue
        amax[j] = np.interp(tb, tb[ok], amax[j, ok])
        m = np.maximum.reduce([np.roll(amax[j], s) for s in (-1, 0, 1)])
        m[0], m[-1] = max(amax[j, 0], amax[j, 1]), max(amax[j, -1], amax[j, -2])
        amax[j] = np.convolve(np.pad(m, 1, mode='edge'), [0.25, 0.5, 0.25], 'valid')
    an = np.array([np.interp(t[i], tb, amax[kk[i]]) for i in range(len(X))])
    an = np.maximum(an, a)
    rn = an / np.maximum(np.cos(th - phi), 0.5)
    rn = np.minimum(rn, r * 1.35 + 0.004)
    return A + np.outer(t, ax) + rad * (rn / np.maximum(r, 1e-6))[:, None]


def cascaron(Mo, peso, umbral, separa, planos, suaviza=18, minimo=None, nombre='pieza', aplanar_z=None, margen_ropa=0.007,
             facetas=None):
    """Placa desde la zona del cuerpo con peso ≥ umbral: hinchada `separa` m por la normal (y por fuera de la ropa), alisada,
    con caras planas si `facetas` = (A, B, n, fase) y recortada por `planos` [(punto, normal)] (se quita lo que queda del
    lado de la normal). Devuelve el objeto, sin grosor todavía."""
    dentro = peso >= umbral
    F = [f for f in Mo.F if all(dentro[i] for i in f)]
    usados = sorted({i for f in F for i in f})
    idx = -np.ones(len(Mo.X), int)
    idx[usados] = np.arange(len(usados))
    Fr = [[int(idx[i]) for i in f] for f in F]
    off = np.maximum(separa, Mo.h_ropa[usados] + margen_ropa + 0.004)
    X = Mo.X[usados] + Mo.Nv[usados] * off[:, None]
    A, deg = _vecinos_region(X, Fr)
    X = PS.taubin(X, A, deg, np.zeros(len(X), bool), it=suaviza)
    minimo = separa * 0.8 if minimo is None else minimo
    for _ in range(3):
        X = Mo.fuera(X, minimo, margen_ropa)
        X = PS.taubin(X, A, deg, np.zeros(len(X), bool), it=3)
    X = Mo.fuera(X, minimo, margen_ropa)
    if facetas is not None:
        X = facetar(X, *facetas)
    if aplanar_z is not None:
        X[:, 2] = np.maximum(X[:, 2], aplanar_z)
    ob = _malla(nombre, X, Fr)
    _cortar(ob, planos)
    return ob


def _cortar(ob, planos):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for co, no in planos:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co), plane_no=Vector(no), clear_outer=True)
    bmesh.ops.dissolve_degenerate(bm, dist=2e-4, edges=bm.edges[:])
    bm.to_mesh(ob.data)
    bm.free()
    _islas(ob)


def _islas(ob, minimo=60):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    vist = set()
    grupos = []
    for f in bm.faces:
        if f.index in vist:
            continue
        pila, g = [f], []
        vist.add(f.index)
        while pila:
            c = pila.pop()
            g.append(c)
            for e in c.edges:
                for o in e.link_faces:
                    if o.index not in vist:
                        vist.add(o.index)
                        pila.append(o)
        grupos.append(g)
    if len(grupos) > 1:
        grande = max(grupos, key=len)
        quitar = [f for g in grupos if g is not grande and len(g) < max(minimo, len(grande) // 4) for f in g]
        bmesh.ops.delete(bm, geom=quitar, context='FACES')
        sueltos = [v for v in bm.verts if not v.link_faces]
        bmesh.ops.delete(bm, geom=sueltos, context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()


def partir(ob, co, no, hueco=0.0015):
    """Parte la placa por el plano (co, no) en dos mitades separadas por un hueco: devuelve (lado −no, lado +no)."""
    me2 = ob.data.copy()
    ob2 = bpy.data.objects.new(ob.name + '_b', me2)
    bpy.context.scene.collection.objects.link(ob2)
    co, no = Vector(co), Vector(no).normalized()
    for o, signo in ((ob, 1), (ob2, -1)):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co + no * (signo * -hueco), plane_no=no * signo, clear_outer=True)
        bmesh.ops.dissolve_degenerate(bm, dist=2e-4, edges=bm.edges[:])
        bm.to_mesh(o.data)
        bm.free()
        _islas(o)
    ob.name = ob.name + '_a'
    return ob, ob2


def acabar(ob, mats, grosor=0.0045, bisel=0.0012, sub=1):
    """Grosor hacia fuera, interior y canto de compuesto, bisel redondo y subdivisión. mats = (fuera, dentro)."""
    me = ob.data
    me.materials.clear()
    for m in mats:
        me.materials.append(m)
    so = ob.modifiers.new('grosor', 'SOLIDIFY')
    so.thickness = grosor
    so.offset = 1.0
    so.use_even_offset = False
    so.use_quality_normals = True
    so.use_rim = True
    so.material_offset = 1
    so.material_offset_rim = 1
    bv = ob.modifiers.new('bisel', 'BEVEL')
    bv.width = bisel
    bv.segments = 2
    bv.limit_method = 'ANGLE'
    bv.angle_limit = math.radians(28)
    if sub:
        ss = ob.modifiers.new('sub', 'SUBSURF')
        ss.levels = sub
        ss.render_levels = sub
    for p in me.polygons:
        p.use_smooth = True
    return ob


def luz(ob, c, n, a, f, w=0.0022, l=0.06):
    """Línea de luz de la pieza: franja de ancho 2w y largo 2l centrada en c, a lo largo de a, en la cara que mira a f."""
    ob['luz_c'] = [float(x) for x in c]
    ob['luz_n'] = [float(x) for x in _u(n)]
    ob['luz_a'] = [float(x) for x in _u(a)]
    ob['luz_f'] = [float(x) for x in _u(f)]
    ob['luz_w'] = float(w)
    ob['luz_l'] = float(l)


def _con_planos(D, r, Hd, planos, k=0.0025):
    """Recorta el radio r(D) con planos tangentes a los puntos Hd más su margen (mínimo suave de anchura k: las aristas
    quedan redondeadas y sin dientes). Da las caras planas de una pieza mecanizada."""
    for n, m in planos:
        n = _u(np.array(n, float))
        o = float(np.max(Hd @ n)) + m
        dn = D @ n
        rp = np.where(dn > 0.02, o / np.maximum(dn, 0.02), 10.0)
        r = -k * np.logaddexp(-r / k, -rp / k)
    return r


def envolvente(nombre, pts, C, margen, cono=16, alisa=40, u=72, v=48, planos=None, k=0.002):
    """Superficie lisa alrededor de los puntos: para cada dirección desde C, el alcance de los puntos en un cono más el
    margen, alisado sobre la esfera sin bajar del mínimo (no entra en ningún punto)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1.0)
    D = np.array([vv.co[:] for vv in bm.verts])
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    Hd = pts - C
    Hu = Hd / np.linalg.norm(Hd, axis=1, keepdims=True)
    cosc = math.cos(math.radians(cono))
    r = np.full(len(D), np.nan)
    for i, d in enumerate(D):
        sel = (Hu @ d) > cosc
        if sel.any():
            r[i] = np.max(Hd[sel] @ d)
    r = np.where(np.isnan(r), np.nanmin(r), r) + margen
    E_ = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges])
    A, deg = PS._vecinos(len(D), E_)
    rmin = r.copy()
    for _ in range(alisa):
        r = np.maximum((A @ r) / np.maximum(deg, 1) * 0.6 + r * 0.4, rmin)
    for _ in range(alisa // 3):
        r = (A @ r) / np.maximum(deg, 1) * 0.5 + r * 0.5
    r = np.maximum(r, rmin - margen * 0.25)
    if planos:
        r = _con_planos(D, r, Hd, planos, k)
    for vv, x in zip(bm.verts, C + D * r[:, None]):
        vv.co = Vector(x)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _abocinar(ob, c, z0, z1, extra):
    """Abre hacia fuera (en horizontal, desde el eje vertical que pasa por c) lo que está por encima de z0: caña de bota."""
    for vv in ob.data.vertices:
        z = vv.co.z
        if z > z0:
            d = Vector((vv.co.x - c[0], vv.co.y - c[1], 0.0))
            if d.length > 1e-5:
                vv.co += d.normalized() * extra * float(PS._ss(z0, z1, np.array([z]))[0])


def _aplanar_suela(ob, z0):
    for vv in ob.data.vertices:
        if vv.co.z < z0:
            vv.co.z = z0


# ------------------------------------------------------------------ casco
def casco(Mo, mats, margen=0.017):
    """Cúpula lisa alrededor de la cabeza: para cada dirección desde el centro, el alcance de la cabeza en un cono de 16°
    más el margen (más arriba, por el pelo), alisado sobre la esfera. Luego el corte del cuello, la cara (de la frente a la
    barbilla, baja desde arriba), la visera y la parte de atrás en dos mitades."""
    hw = Mo.w('head')
    H = Mo.X[hw > 0.5]
    C = np.array([0.0, (H[:, 1].min() + H[:, 1].max()) / 2, (H[:, 2].min() + H[:, 2].max()) / 2 + 0.01])
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=192, v_segments=128, radius=1.0)
    D = np.array([v.co[:] for v in bm.verts])
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    Hd = H - C
    Hn = np.linalg.norm(Hd, axis=1)
    Hu = Hd / Hn[:, None]
    cosc = math.cos(math.radians(16))
    r = np.full(len(D), np.nan)
    for i, d in enumerate(D):
        sel = (Hu @ d) > cosc
        if sel.any():
            r[i] = np.max(Hd[sel] @ d)
    r = np.where(np.isnan(r), np.nanmin(r), r)
    r += margen + 0.010 * PS._ss(0.15, 0.85, D[:, 2])
    bm.verts.ensure_lookup_table()
    E = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges])
    A, deg = PS._vecinos(len(D), E)
    rmin = r.copy()
    for _ in range(240):
        r = np.maximum((A @ r) / np.maximum(deg, 1) * 0.6 + r * 0.4, rmin)
    for _ in range(100):
        r = (A @ r) / np.maximum(deg, 1) * 0.5 + r * 0.5
    r = np.maximum(r, rmin - 0.004)
    # caras planas: frente, mentón, boca, cresta central arriba, nuca, sienes, pómulos y mandíbula (diseño propio)
    PL = [((0, -0.80, 0.60), 0.015), ((0, -0.60, -0.80), 0.015), ((0, -1, -0.12), 0.016),
          ((0.34, 0.02, 0.94), 0.019), ((-0.34, 0.02, 0.94), 0.019),
          ((0, 0.86, 0.50), 0.016), ((0, 0.93, -0.36), 0.015)]
    for sx in (1, -1):
        PL += [((sx * 0.96, -0.16, 0.22), 0.014), ((sx * 0.72, -0.60, -0.34), 0.014),
               ((sx * 0.86, 0.12, -0.50), 0.014), ((sx * 0.70, 0.62, 0.36), 0.015),
               ((sx * 0.62, -0.62, 0.48), 0.015)]
    r = _con_planos(D, r, Hd, PL, k=0.0028)
    X = C + D * r[:, None]
    for v, x in zip(bm.verts, X):
        v.co = Vector(x)
    me = bpy.data.meshes.new('casco')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('casco', me)
    bpy.context.scene.collection.objects.link(ob)
    # corte del cuello: por delante bajo la barbilla, por detrás sobre la nuca
    p0, p1 = np.array([0, -0.14, 1.528]), np.array([0, 0.06, 1.575])
    d_ = p1 - p0
    _cortar(ob, [(p0, (0, d_[2], -d_[1]))])
    # cara: lo que queda por delante del plano (de la oreja a lo alto de la frente)
    atras, cara = partir(ob, (0, -0.072, 1.68), (0, -0.92, 0.38), hueco=0.0018)
    # visera: franja a la altura de los ojos, solo por delante
    zc = 1.687
    vis_ob = cara.copy()
    vis_ob.data = cara.data.copy()
    vis_ob.name = 'visera'
    bpy.context.scene.collection.objects.link(vis_ob)
    _cortar(vis_ob, [((0, 0, zc + 0.017), (0, 0, 1)), ((0, 0, zc - 0.015), (0, 0, -1)), ((0, -0.105, 0), (0, 1, 0))])
    bmv = bmesh.new()
    bmv.from_mesh(cara.data)
    quitar = [f for f in bmv.faces if (zc - 0.0165 < f.calc_center_median().z < zc + 0.0185) and f.calc_center_median().y < -0.103]
    bmesh.ops.delete(bmv, geom=quitar, context='FACES')
    bmv.to_mesh(cara.data)
    bmv.free()
    for v in vis_ob.data.vertices:
        p = np.array(v.co[:])
        v.co = Vector(p - _u(p - C) * 0.003)
    izq, der = partir(atras, (0, 0, 0), (1, 0, 0), hueco=0.0015)        # izq = −X (la derecha de la persona)
    return {'cara': cara, 'visera': vis_ob, 'casco.R': izq, 'casco.L': der, 'C': C}


# ------------------------------------------------------------------ guantes
def _tubo(nombre, Mo, b, dorso, margen=0.0009, n=28, m=7, ini=0.0, fin=1.0, punta=False, arco=None):
    """Anillo limpio alrededor de una falange: para cada ángulo y altura, el alcance de la piel de ese hueso más el margen,
    alisado. arco: solo la parte de arriba (±arco desde el dorso). punta: tapa redondeada al final (yema)."""
    h, t = Mo.J(b), Mo.J(b, 'tail')
    v = t - h
    L = float(np.linalg.norm(v))
    ax = v / L
    P = Mo.X[Mo.w(b) > 0.35]
    rel = P - h
    sl = rel @ ax / L
    rad = rel - np.outer(rel @ ax, ax)
    e1 = _u(dorso - ax * (dorso @ ax))
    e2 = np.cross(ax, e1)
    ang = np.arctan2(rad @ e2, rad @ e1)
    rr = np.linalg.norm(rad, axis=1)
    S = np.linspace(ini, fin, m)
    cerrado = arco is None
    A = np.linspace(-np.pi, np.pi, n, endpoint=False) if cerrado else np.linspace(-arco, arco, n)
    R = np.full((m, n), np.nan)
    for i, sk in enumerate(S):
        near = np.abs(sl - np.clip(sk, 0.08, 0.92)) < 0.22
        if not near.any():
            continue
        an, rn = ang[near], rr[near]
        for j, ak in enumerate(A):
            sel = np.abs((an - ak + np.pi) % (2 * np.pi) - np.pi) < math.radians(28)
            if sel.any():
                R[i, j] = rn[sel].max()
    media = np.nanmean(R) if not np.isnan(R).all() else 0.008
    for i in range(m):
        R[i] = media if np.isnan(R[i]).all() else np.where(np.isnan(R[i]), np.nanmean(R[i]), R[i])
    for _ in range(3):
        if cerrado:
            R = 0.25 * np.roll(R, 1, 1) + 0.5 * R + 0.25 * np.roll(R, -1, 1)
        else:
            R[:, 1:-1] = 0.25 * R[:, :-2] + 0.5 * R[:, 1:-1] + 0.25 * R[:, 2:]
    for _ in range(2):
        R[1:-1] = 0.25 * R[:-2] + 0.5 * R[1:-1] + 0.25 * R[2:]
    R += margen
    U = [math.cos(a) * e1 + math.sin(a) * e2 for a in A]
    verts = [h + ax * sk * L + U[j] * R[i, j] for i, sk in enumerate(S) for j in range(n)]
    faces = []
    nj = n if cerrado else n - 1
    for i in range(m - 1):
        for j in range(nj):
            j2 = (j + 1) % n
            faces.append((i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j))
    if punta and cerrado:
        Rl = R[-1]
        capL = float(np.mean(Rl)) * 0.85
        prev = (m - 1) * n
        for kk in range(1, 4):
            th = kk / 4 * math.pi / 2
            i0 = len(verts)
            verts += [h + ax * (fin * L + capL * math.sin(th)) + U[j] * Rl[j] * math.cos(th) for j in range(n)]
            faces += [(prev + j, prev + (j + 1) % n, i0 + (j + 1) % n, i0 + j) for j in range(n)]
            prev = i0
        tip = len(verts)
        verts.append(h + ax * (fin * L + capL))
        faces += [(prev + j, prev + (j + 1) % n, tip) for j in range(n)]
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(float(c) for c in x) for x in verts], [], faces)
    me.validate()
    me.update()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def guante(Mo, s):
    """Placas lisas del dorso y la palma (dos mitades) y un anillo limpio por falange (con yema en la punta). En la falange
    de la base de los cuatro dedos, solo la placa de arriba: entre dedo y dedo no cabe un anillo entero."""
    piezas = {}
    mun = Mo.J(f'wrist.{s}')
    k2, k5 = Mo.J(f'finger2-1.{s}'), Mo.J(f'finger5-1.{s}')
    kn = np.mean([Mo.J(f'finger{i}-1.{s}') for i in (2, 3, 4, 5)], 0)
    axm = _u(kn - mun)
    dorso = _u(np.cross(axm, k2 - k5))
    h1, tip = Mo.J(f'finger3-1.{s}'), Mo.J(f'finger3-3.{s}', 'tail')
    a1 = _u(Mo.J(f'finger3-1.{s}', 'tail') - h1)
    dev = (tip - h1) - a1 * ((tip - h1) @ a1)
    if dev @ dorso > 0:                                   # los dedos se doblan hacia la palma: el dorso es el otro lado
        dorso = -dorso
    lat = _u(np.cross(dorso, axm))
    w = Mo.w(*[f'metacarpal{i}.{s}' for i in range(1, 5)]) + 0.6 * Mo.w(f'finger1-1.{s}')
    pts = Mo.X[w >= 0.45]
    C = (mun + kn) / 2 - dorso * 0.002
    PLm = [(dorso, 0.0030), (-dorso, 0.0034), (lat, 0.0032), (-lat, 0.0032)]
    ob = envolvente(f'mano.{s}', pts, C, 0.0036, cono=16, alisa=30, u=96, v=64, planos=PLm, k=0.0015)
    _cortar(ob, [(mun + axm * 0.004, -axm), (kn + axm * 0.006, axm)])
    piezas[f'mano.{s}'] = (ob, f'wrist.{s}', 0.0024, dorso, C)
    for i in range(1, 6):
        for j in range(1, 4):
            b = f'finger{i}-{j}.{s}'
            if b not in Mo.arm.data.bones:
                continue
            if i > 1 and j == 1:
                ob = _tubo(f'dedo{i}{j}.{s}', Mo, b, dorso, margen=0.0007, n=22, m=7, ini=0.04, fin=1.0,
                           arco=math.radians(80))
            else:
                ob = _tubo(f'dedo{i}{j}.{s}', Mo, b, dorso, margen=0.0009, n=28, m=7, ini=0.0 if j == 1 else -0.01,
                           fin=1.0 if j < 3 else 0.97, punta=(j == 3))
            piezas[f'dedo{i}{j}.{s}'] = (ob, b, 0.0011)
    return piezas


# ------------------------------------------------------------------ todas las piezas
def construir(P, guantes=True):
    arm = P.arm
    Mo = Molde(arm)          # la ropa se pega a la piel al cerrarse cada pieza (javi.ceñir): la armadura va ceñida
    MET = mat_metal('metal', '#464a50', 0.30, 0.5, coat=0.55)
    MET2 = mat_metal('titanio', '#a9adb2', 0.25, 0.35, coat=0.25)
    COM = mat_compuesto()
    VIS = mat_visor()
    T = {}
    orden = [0]

    def pieza(nombre, hueso, obs, mats=(MET, COM), grosor=0.0045, bisagra=None, sub=1, modo='una', entra=(0, -1, 0),
              bisagras=None, mats_obs=None):
        """modo: 'una' (se encaja desde `entra`), 'cierre' (las mitades se juntan), 'bisagra' (se cierran girando en su
        bisagra, una por mitad o la misma para las dos), 'visor' (todas giran juntas en la bisagra), 'desliza' (anillo
        que entra a lo largo de `entra`)."""
        obs = obs if isinstance(obs, (list, tuple)) else [obs]
        for i, o in enumerate(obs):
            acabar(o, mats_obs[i] if mats_obs else mats, grosor, sub=sub)
        if bisagra is not None and bisagras is None:
            bisagras = [bisagra] * len(obs)
        cen = [np.mean([v.co[:] for v in o.data.vertices], 0) for o in obs]
        T[nombre] = {'obs': obs, 'hueso': hueso, 'rest': [o.matrix_world.copy() for o in obs], 'bisagra': bisagra,
                     'bisagras': bisagras, 'modo': modo if bisagras is None or modo != 'una' else 'bisagra',
                     'entra': _u(entra), 'centros': cen, 'centro': np.mean(cen, 0), 'orden': orden[0]}
        orden[0] += 1
        return T[nombre]

    for s, sx in (('L', 1.0), ('R', -1.0)):
        # --- bota: el pie y el tobillo, suela plana
        tob = Mo.J(f'foot.{s}')
        w = Mo.w(f'foot.{s}') + 0.6 * Mo.w(f'lowerleg02.{s}')
        w = np.maximum(w, ((Mo.X[:, 2] < 0.10) & (sx * Mo.X[:, 0] > 0.02)).astype(float))
        pts = Mo.X[(w >= 0.45) & (Mo.X[:, 2] < tob[2] + 0.10)]
        cen = np.array([tob[0], (pts[:, 1].min() + pts[:, 1].max()) / 2 + 0.01, 0.055])
        sx = 1 if s == 'L' else -1
        PB = [((0, -0.45, 0.89), 0.011), ((0, -0.97, 0.22), 0.010), ((0, 0.95, 0.28), 0.011),
              ((1, 0.04, 0.10), 0.009), ((-1, 0.04, 0.10), 0.009),
              ((0.72, -0.58, 0.38), 0.010), ((-0.72, -0.58, 0.38), 0.010),
              ((sx * 0.80, 0.0, 0.60), 0.010), ((-sx * 0.80, 0.0, 0.60), 0.010)]
        ob = envolvente(f'bota.{s}', pts, cen, 0.016, cono=18, alisa=60, u=128, v=88, planos=PB, k=0.0022)
        _aplanar_suela(ob, 0.0)
        _cortar(ob, [(tob + np.array([0, 0, 0.085]), [0, 0, 1])])
        _abocinar(ob, tob, tob[2] - 0.005, tob[2] + 0.085, 0.017)
        fr, bk = partir(ob, tob + np.array([0, -0.01, 0]), (0, 1, 0))
        pieza(f'bota.{s}', f'foot.{s}', [fr, bk], grosor=0.006, modo='cierre')
        # --- espinillera: delante (con su línea de luz) / detrás
        rod = Mo.J(f'lowerleg01.{s}')
        ax = _u(tob - rod)
        w = Mo.w(f'lowerleg01.{s}', f'lowerleg02.{s}') + 0.5 * Mo.w(f'foot.{s}')
        ob = cascaron(Mo, w, 0.45, 0.019, [(rod + ax * 0.045, -ax), (tob - ax * 0.035, ax)], nombre=f'espinilla.{s}',
                      minimo=0.015, facetas=(rod, tob, 8, 0.0))
        a_, b_ = partir(ob, (rod + tob) / 2, [0, 1, 0])
        luz(a_, (rod + tob) / 2 + np.array([0, -0.05, 0.03]), [1, 0, 0], ax, [0, -1, 0], l=0.09)
        pieza(f'espinilla.{s}', f'lowerleg01.{s}', [a_, b_], bisagra=((rod + tob) / 2 + np.array([sx * 0.06, 0, 0]), ax))
        # --- rodillera
        c = rod + np.array([0, -0.045, 0.0])
        d = np.linalg.norm(Mo.X - c, axis=1)
        ob = cascaron(Mo, (d < 0.075).astype(float), 0.5, 0.030, [(c + np.array([0, 0.03, 0]), [0, 1, 0])], suaviza=30,
                      nombre=f'rodillera.{s}', minimo=0.025)
        pieza(f'rodillera.{s}', f'lowerleg01.{s}', ob, mats=(MET2, COM), grosor=0.006, entra=(sx * 0.2, -1, 0.15))
        # --- muslo: delante / detrás, desde la ingle
        cad = Mo.J(f'upperleg01.{s}')
        ax = _u(rod - cad)
        w = Mo.w(f'upperleg01.{s}', f'upperleg02.{s}') + 0.4 * Mo.w(f'lowerleg01.{s}')
        ob = cascaron(Mo, w, 0.45, 0.019, [(np.array([0, 0, 0.90]), [0, 0, 1]), (rod - ax * 0.05, ax)], nombre=f'muslo.{s}',
                      minimo=0.015, facetas=(cad, rod, 10, 0.0))
        a_, b_ = partir(ob, (cad + rod) / 2, [0, 1, 0])
        luz(a_, (cad + rod) / 2 + np.array([sx * 0.05, -0.03, -0.02]), np.array([0, 0, 1]) - ax * ax[2], ax, [sx * 0.7, -0.7, 0],
            l=0.11)
        pieza(f'muslo.{s}', f'upperleg01.{s}', [a_, b_], bisagra=((cad + rod) / 2 + np.array([sx * 0.07, 0, 0]), ax))

    # --- cadera: cinturón, placa de la ingle y placa de atrás
    w = Mo.w('spine05', 'pelvis.L', 'pelvis.R', 'root') + 0.6 * Mo.w('upperleg01.L', 'upperleg01.R')
    ob = cascaron(Mo, w, 0.3, 0.022, [(np.array([0, 0, 0.976]), [0, 0, 1]), (np.array([0, 0, 0.893]), [0, 0, -1])], suaviza=26,
                  nombre='cadera', minimo=0.018)
    cR, cL = partir(ob, (0, 0, 0.93), (1, 0, 0))
    pieza('cadera', 'spine05', [cL, cR], mats=(MET2, COM), grosor=0.006, modo='cierre')
    zona = (np.abs(Mo.X[:, 0]) < 0.10) & (Mo.X[:, 2] > 0.78) & (Mo.X[:, 2] < 0.93)
    ob = cascaron(Mo, (zona & (Mo.X[:, 1] < -0.02)).astype(float), 0.5, 0.024, [(np.array([0, 0, 0.90]), [0, 0, 1])],
                  suaviza=30, nombre='ingle', minimo=0.019)
    pieza('ingle', 'spine05', ob, grosor=0.005, entra=(0, -1, -0.35))
    zona = (np.abs(Mo.X[:, 0]) < 0.15) & (Mo.X[:, 2] > 0.80) & (Mo.X[:, 2] < 0.93) & (Mo.X[:, 1] > 0.03)
    ob = cascaron(Mo, zona.astype(float), 0.5, 0.024, [(np.array([0, 0, 0.905]), [0, 0, 1])], suaviza=30, nombre='gluteo',
                  minimo=0.019)
    pieza('gluteo', 'spine05', ob, grosor=0.005, entra=(0, 1, -0.2))
    # --- abdomen: tres bandas
    w = Mo.w('spine04', 'spine05', 'spine03') + 0.4 * Mo.w('pelvis.L', 'pelvis.R')
    for i, (z0, z1) in enumerate(((0.980, 1.019), (1.022, 1.061), (1.064, 1.104))):
        ob = cascaron(Mo, w, 0.3, 0.023, [(np.array([0, 0, z1]), [0, 0, 1]), (np.array([0, 0, z0]), [0, 0, -1])], suaviza=26,
                      nombre=f'abdomen{i}', minimo=0.019)
        aR, aL = partir(ob, (0, 0, 1.0), (1, 0, 0))
        pieza(f'abdomen{i}', 'spine04', [aL, aR], grosor=0.005, modo='cierre')
    # --- pecho (dos mitades que se cierran en el esternón) y espalda
    cue = Mo.J('neck01')
    hL, hR = Mo.J('upperarm01.L'), Mo.J('upperarm01.R')
    w = Mo.w('spine01', 'spine02', 'spine03', 'clavicle.L', 'clavicle.R') + 0.7 * Mo.w('shoulder01.L', 'shoulder01.R') + 0.5 * Mo.w('spine04')
    planos = [(cue + np.array([0, 0, -0.012]), [0, 0, 1]), (np.array([0, 0, 1.106]), [0, 0, -1])]
    for h_, sx in ((hL, 1), (hR, -1)):
        planos.append((h_ + np.array([-sx * 0.028, 0, 0]), [sx, 0, 0]))
    tor = cascaron(Mo, w, 0.35, 0.025, planos, suaviza=55, nombre='torso', minimo=0.020)
    yc = float((hL[1] + hR[1]) / 2) + 0.01
    pecho, espalda = partir(tor, (0, yc, 1.3), (0, 1, 0), hueco=0.002)
    pR, pL = partir(pecho, (0, 0, 1.3), (1, 0, 0), hueco=0.0015)      # pR = −X (la derecha de la persona)
    luz(espalda, (0, 0.12, 1.30), [1, 0, 0], [0, 0, 1], [0, 1, 0], l=0.13)
    for o, sx in ((pL, 1), (pR, -1)):
        luz(o, (sx * 0.075, -0.13, 1.215), [0.25 * sx, 0, 1], [1 * sx, 0, -0.25], [0, -1, 0], l=0.045)
    pieza('espalda', 'spine02', espalda, grosor=0.006, entra=(0, 1, 0.1))
    pieza('pecho', 'spine02', [pL, pR], grosor=0.006, modo='bisagra',
          bisagras=[(np.array([0.165, -0.03, 1.30]), np.array([0, 0, 1.0])), (np.array([-0.165, -0.03, 1.30]), np.array([0, 0, 1.0]))])
    # --- cuello
    w = Mo.w('neck01', 'neck02', 'neck03') + 0.7 * Mo.w('spine01') + 0.5 * Mo.w('clavicle.L', 'clavicle.R')
    ob = cascaron(Mo, w, 0.4, 0.019, [(cue + np.array([0, 0, -0.05]), [0, 0, -1]), (Mo.J('head') + np.array([0, 0, -0.012]), [0, 0, 1])],
                  suaviza=24, nombre='cuello', minimo=0.016)
    cf, cb_ = partir(ob, cue + np.array([0, -0.005, 0]), (0, 1, 0))
    pieza('cuello', 'neck02', [cf, cb_], mats=(COM, COM), grosor=0.004, modo='cierre')

    for s, sx in (('L', 1.0), ('R', -1.0)):
        # --- hombrera
        hom = Mo.J(f'upperarm01.{s}')
        c = hom + np.array([sx * 0.01, 0.0, 0.035])
        d = np.linalg.norm(Mo.X - c, axis=1)
        ob = cascaron(Mo, (d < 0.115).astype(float), 0.5, 0.030, [(c + np.array([0, 0, -0.075]), [0, 0, -1]),
                      (np.array([sx * 0.118, 0, 0]), [-sx, 0, 0])], suaviza=34, nombre=f'hombrera.{s}', minimo=0.025)
        pieza(f'hombrera.{s}', f'shoulder01.{s}', ob, mats=(MET2, COM), grosor=0.005, entra=(sx * 0.6, 0.1, 1))
        # --- brazo
        codo = Mo.J(f'lowerarm01.{s}')
        ax = _u(codo - hom)
        w = Mo.w(f'upperarm01.{s}', f'upperarm02.{s}') + 0.5 * Mo.w(f'lowerarm01.{s}')
        ob = cascaron(Mo, w, 0.45, 0.017, [(hom + ax * 0.075, -ax), (codo - ax * 0.018, ax)], nombre=f'brazo.{s}', minimo=0.013,
                      facetas=(hom, codo, 8, math.pi / 8))
        corte = _u(np.cross(ax, [0, -1, 0]))
        a_, b_ = partir(ob, (hom + codo) / 2, corte)
        pieza(f'brazo.{s}', f'upperarm01.{s}', [a_, b_], bisagra=((hom + codo) / 2 + np.array([0, 0.05, 0]), ax))
        # --- antebrazo: dos mitades con la bisagra por detrás; la de fuera lleva la línea de luz
        mun = Mo.J(f'wrist.{s}')
        ax = _u(mun - codo)
        w = Mo.w(f'lowerarm01.{s}', f'lowerarm02.{s}') + 0.9 * Mo.w(f'wrist.{s}') + 0.4 * Mo.w(f'upperarm02.{s}')
        ob = cascaron(Mo, w, 0.45, 0.012, [(codo + ax * 0.03, -ax), (mun + ax * 0.012, ax)], nombre=f'antebrazo.{s}',
                      minimo=0.010, facetas=(codo, mun, 8, 0.0))
        corte = _u(np.cross(ax, [0, -1, 0]))
        a_, b_ = partir(ob, (codo + mun) / 2, corte)
        ca = np.mean([v.co[:] for v in a_.data.vertices], 0)
        cb = np.mean([v.co[:] for v in b_.data.vertices], 0)
        fuera = a_ if ca[2] > cb[2] else b_                  # la mitad de arriba / fuera (con el brazo en A)
        up = _u(np.array([0, 0, 1.0]) - ax * ax[2])
        luz(fuera, (codo + mun) / 2 + up * 0.03, [0, 1, 0], ax, up, l=0.08)
        pieza(f'antebrazo.{s}', f'lowerarm01.{s}', [a_, b_], bisagra=((codo + mun) / 2 + np.array([0, -0.042, 0]), ax))
        # --- codera: anillo de dos mitades sobre la articulación (tapa el hueco entre brazo y antebrazo)
        axu = _u(codo - hom)
        d = np.linalg.norm(Mo.X - codo, axis=1)
        ob = cascaron(Mo, (d < 0.075).astype(float), 0.5, 0.029, [(codo + ax * 0.034, ax), (codo - axu * 0.036, -axu)],
                      suaviza=30, nombre=f'codera.{s}', minimo=0.025)
        c1, c2 = partir(ob, codo, _u(np.cross(ax, [0, -1, 0])))
        pieza(f'codera.{s}', f'lowerarm01.{s}', [c1, c2], mats=(MET2, COM), grosor=0.005, modo='cierre')
        if guantes:
            for n_, v_ in guante(Mo, s).items():
                if n_.startswith('mano'):
                    o, b, gr, dorso, C_ = v_
                    ma, mb = partir(o, C_, dorso)
                    pieza(n_, b, [ma, mb], grosor=gr, mats=(MET2, COM), modo='cierre')
                else:
                    o, b, gr = v_
                    pieza(n_, b, o, grosor=gr, mats=(MET, COM), modo='desliza', entra=Mo.J(b, 'tail') - Mo.J(b))
    # --- casco
    K = casco(Mo, (MET, MET2, COM, VIS))
    luz(K['visera'], (0, -0.15, 1.687), [0, 0, 1], [1, 0, 0], [0, -1, 0], w=0.0016, l=0.065)
    pieza('casco', 'head', [K['casco.L'], K['casco.R']], grosor=0.006, modo='cierre')
    bc = (K['C'] + np.array([0, 0.01, 0.0]), np.array([1.0, 0, 0]))
    pieza('cara', 'head', [K['cara'], K['visera']], grosor=0.006, modo='visor', bisagras=[bc, bc],
          mats_obs=[(MET, COM), (VIS, COM)])
    K['visera'].modifiers['grosor'].thickness = 0.002
    T['_mats'] = {'metal': MET, 'titanio': MET2, 'compuesto': COM, 'visor': VIS}
    T['_casco_c'] = K['C']
    Mo.borrar()
    return T


def piezas(T):
    return {k: v for k, v in T.items() if not k.startswith('_')}


def puesta(T):
    for n, p in piezas(T).items():
        for o, M in zip(p['obs'], p['rest']):
            o.matrix_world = M


if __name__ == '__main__':
    import time
    import escena as E
    t0 = time.time()
    salida = sys.argv[1] if len(sys.argv) > 1 else '/tmp/traje.jpg'
    pct = int(sys.argv[2]) if len(sys.argv) > 2 else 40
    spp = int(sys.argv[3]) if len(sys.argv) > 3 else 24
    vistas = (sys.argv[4] if len(sys.argv) > 4 else 'frente').split(',')
    luz_on = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
    E.limpiar()
    E.mundo_negro()
    E.suelo()
    E.foco(y=-0.45, z=4.1)
    E.relleno()
    R_ = E.reflejos()
    E.rebote()
    import javi
    P = javi.construir(n_pelo=30000)
    javi.cenir_todo(P, 1.0)
    T = construir(P)
    encender(T, luz_on)
    for p_ in piezas(T).values():
        for o in p_['obs']:
            o['luz_on'] = 1.0
    E.solo_metal(R_, [o for p_ in piezas(T).values() for o in p_['obs']])
    if getattr(P, 'aplastar', None) and 'pelo' in P.objs:
        P.objs['pelo'].hide_render = True
    print('traje en %.1f s (%d piezas)' % (time.time() - t0, len(piezas(T))))
    camaras = {'frente': ((0.0, -4.2, 1.05), (0.0, 0.0, 0.92), 50), 'tres_cuartos': ((2.6, -3.2, 1.25), (0.0, 0.0, 1.0), 50),
               'detalle': ((0.75, -1.05, 1.45), (0.12, -0.05, 1.32), 50), 'casco': ((0.35, -0.75, 1.72), (0.0, -0.05, 1.66), 60),
               'mano': ((0.9, -0.75, 0.95), (0.42, -0.02, 0.86), 55),
               'casco_frente': ((0.0, -0.78, 1.69), (0.0, -0.05, 1.665), 55), 'casco_lado': ((-0.62, -0.42, 1.74), (0, -0.03, 1.67), 55),
               'botas': ((0.55, -1.05, 0.32), (0.05, -0.04, 0.10), 40)}
    E.ajustes(pct, spp, int(os.environ.get('HILOS', '0')))
    cam = None
    for v in vistas:
        pos, mira, lente = camaras[v]
        if cam is None:
            cam = E.camara(pos, mira, lente)
        else:
            E.poner_camara(cam, pos, mira, lente)
        ruta = salida.replace('.jpg', f'_{v}.jpg')
        E.render(ruta, cam)
        print('total %.1f s → %s' % (time.time() - t0, ruta))
