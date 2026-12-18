"""Anatomía del cuello para «Almohada cervical» (Blender 5.3.1, Cycles): base del cráneo, columna C1–C7 y T1–T3 con
sus discos, y los músculos de la nuca con fibras (trapecio alto, esplenio de la cabeza, semiespinoso de la cabeza,
elevador de la escápula y esternocleidomastoideo), todo pegado al esqueleto de MakeHuman para que siga las poses.

    import anatomia as AN
    arm, cuerpo = AN.cuerpo_mh()            # provisional: el cuerpo MakeHuman con su esqueleto (o los de persona/mh_blender.py)
    A = AN.construir(arm, cuerpo)           # piezas + huesos por vértebra (añadidos al mismo esqueleto) + materiales
    AN.posar_cuello(arm, 'cuello_doblado_alta', 1.0)   # solo si no está el posar() de la persona
    AN.revelar(A, t, centro='lado_d')       # la piel del cuello se abre limpia (t 0→1)
    AN.tension(A, t)                        # músculos tensos (rojo vivo, contraídos, fibra marcada) ↔ en reposo
    AN.marcar_nuca(A, t)                    # plano C: la nuca se abre y sus músculos se marcan en rojo

Mallas: BodyParts3D (CC BY-SA 2.1 JP, ver FUENTES.md), bajadas con fetch_bp3d.py a cache/bp3d/.
Ejes: los del cuerpo MakeHuman en Blender (metros, Z arriba, mira a −Y, su izquierda en +X); BodyParts3D usa los mismos
ejes en milímetros, así que basta escala + traslación (S, T) para meterlo en el cuello de MakeHuman.
"""
import base64
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fetch_bp3d import PIEZAS  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
KIT = os.path.join(REPO, 'bomberados', 'plantillas', 'realismo', 'cache')
BP3D = os.path.join(HERE, 'cache', 'bp3d')

# BodyParts3D (mm, persona de 1,65 m) → cuerpo «hombre» de MakeHuman (1,79 m): cráneo 6–7 mm bajo la piel de la
# coronilla y del occipucio, apófisis espinosas de C3–C5 ≈ 3,5 cm bajo la piel de la nuca, C7 ≈ 1,5 cm.
S = 1.08
T = np.array([0.0, 0.037, 0.015])

HUESOS = ['occipital', 'parietal_d', 'parietal_i', 'temporal_d', 'temporal_i', 'frontal', 'esfenoides', 'mandibula',
          'hioides', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'T1', 'T2', 'T3', 'clavicula_d', 'clavicula_i',
          'escapula_d', 'escapula_i', 'costilla1_d', 'costilla1_i', 'costilla2_d', 'costilla2_i', 'manubrio',
          'maxilar_d', 'maxilar_i', 'cigomatico_d', 'cigomatico_i', 'nasal_d', 'nasal_i', 'etmoides', 'vomer',
          'palatino_d', 'palatino_i', 'lagrimal_d', 'lagrimal_i']
CARA = ['maxilar_d', 'maxilar_i', 'cigomatico_d', 'cigomatico_i', 'nasal_d', 'nasal_i', 'etmoides', 'vomer', 'palatino_d',
        'palatino_i', 'lagrimal_d', 'lagrimal_i']
DELANTE = ['traquea', 'tiroides', 'esofago']
PROFUNDOS = ['escaleno_ant_d', 'escaleno_ant_i', 'escaleno_med_d', 'escaleno_med_i', 'escaleno_post_d', 'escaleno_post_i',
             'largo_cabeza_d', 'largo_cabeza_i', 'largo_cuello_sup_d', 'largo_cuello_sup_i', 'largo_cuello_ver_d',
             'largo_cuello_ver_i', 'largo_cuello_inf_d', 'largo_cuello_inf_i']
DISCOS = ['disco_C2', 'disco_C3', 'disco_C4', 'disco_C5', 'disco_C6', 'disco_C7', 'disco_T1', 'disco_T2', 'disco_T3']
MUSCULOS = ['trapecio_desc_d', 'trapecio_desc_i', 'trapecio_trans_d', 'trapecio_trans_i', 'esplenio_d', 'esplenio_i',
            'semiespinoso_d', 'semiespinoso_i', 'elevador_d', 'elevador_i', 'esternocleido_d', 'esternocleido_i']
NUCA = [m for m in MUSCULOS if not m.startswith('esternocleido')]
CRANEO = ['occipital', 'parietal_d', 'parietal_i', 'temporal_d', 'temporal_i', 'frontal', 'esfenoides', 'mandibula'] + CARA

# vértebras de la cadena (de abajo arriba). Cada una es un hueso «anat_X» que nace en el disco de debajo.
CADENA = ['T2', 'T1', 'C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1', 'occ']
# parte de la flexión total del cuello (neck01·neck02·neck03 de MakeHuman) que se lleva cada articulación
# (C7/T1 … C1/C2); la cabeza sobre el atlas copia el hueso «head». Más movimiento en C4–C6, como en la columna real.
REPARTO = {'T2': 0.0, 'T1': 0.0, 'C7': 0.10, 'C6': 0.15, 'C5': 0.18, 'C4': 0.18, 'C3': 0.15, 'C2': 0.12, 'C1': 0.12}
CUELLO_MH = ['neck01', 'neck02', 'neck03']


# ----------------------------------------------------------------------------------------------------------- mallas
def leer_stl(path):
    d = open(path, 'rb').read()
    if d[:5] == b'solid' and b'facet' in d[:400]:
        v = np.array([[float(x) for x in ln.split()[1:4]] for ln in d.decode(errors='ignore').splitlines()
                      if ln.strip().startswith('vertex')])
    else:
        n = int(np.frombuffer(d[80:84], '<u4')[0])
        a = np.frombuffer(d[84:84 + n * 50], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]))
        v = a['v'].reshape(-1, 3).astype(np.float64)
    key = np.round(v, 4)
    u, inv = np.unique(key, axis=0, return_inverse=True)
    f = inv.reshape(-1, 3)
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    return u, f


# BodyParts3D tiene el tórax más grueso y más adelantado respecto al cráneo que el cuerpo «hombre» de MakeHuman: se
# corrige con un giro de 3° de lo que hay bajo el cráneo (repartido por el cuello, como una postura) y comprimiendo lo que
# está por delante de los cuerpos vertebrales en la base del cuello (clavícula, esternocleidomastoideo, tiroides). Lo
# que aún asome de los tejidos blandos se mete bajo la piel con un ajuste suave (_conformar). Medido con encaje.py.
WARP = dict(a=math.radians(3.0), piv_z=1.62, piv_y=-0.046, alto=0.14, za=1.56, zb=1.44, yc=-0.075, sy=0.6, dy0=0.006)
BLANDOS_MARGEN = 0.003      # grasa + piel mínima sobre los músculos
_CACHE = {}
CRANEO_C = np.array([0.0, -0.062, 1.70])


def _warp(p):
    w = WARP
    t = np.clip((w['piv_z'] - p[:, 2]) / w['alto'], 0, 1); t = t * t * (3 - 2 * t)
    c, s_ = np.cos(w['a'] * t), np.sin(w['a'] * t)
    dy, dz = p[:, 1] - w['piv_y'], p[:, 2] - w['piv_z']
    q = np.c_[p[:, 0], w['piv_y'] + c * dy - s_ * dz, w['piv_z'] + s_ * dy + c * dz]
    h = np.clip((w['za'] - q[:, 2]) / (w['za'] - w['zb']), 0, 1); h = h * h * (3 - 2 * h)
    fr = q[:, 1] < w['yc']
    q[:, 1] += h * (w['dy0'] + np.where(fr, (q[:, 1] - w['yc']) * (w['sy'] - 1), 0))
    return q


def piel_reposo(cuerpo='hombre'):
    """Piel exterior del cuerpo MakeHuman en reposo (sin el interior de la boca ni los ojos): puntos, normales y árbol."""
    if cuerpo in _CACHE:
        return _CACHE[cuerpo]
    from mathutils.bvhtree import BVHTree
    from scipy.spatial import cKDTree
    m = json.load(open(os.path.join(KIT, f'mh_{cuerpo}.json')))
    P = np.frombuffer(base64.b64decode(m['pos']), np.float32).reshape(-1, 3).astype(float)
    I = np.frombuffer(base64.b64decode(m['idx']), np.uint32).reshape(-1, 3)
    R = np.frombuffer(base64.b64decode(m['reg']), np.uint8)
    B = np.c_[P[:, 0], -P[:, 2], P[:, 1]]
    fn = np.cross(B[I[:, 1]] - B[I[:, 0]], B[I[:, 2]] - B[I[:, 0]])
    N = np.zeros_like(B)
    for k in range(3):
        np.add.at(N, I[:, k], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    bvh = BVHTree.FromPolygons([tuple(x) for x in B.tolist()], I.tolist())
    zona = (R != 9) & (B[:, 2] > 1.25)
    fuera = np.zeros(len(B), bool)
    for i in np.nonzero(zona)[0]:
        hit = bvh.ray_cast(Vector(B[i] + N[i] * 2e-4), Vector(N[i]), 0.6)
        fuera[i] = hit[0] is None
    sel = fuera
    _CACHE[cuerpo] = (B[sel], N[sel], cKDTree(B[sel]))
    return _CACHE[cuerpo]


def dist_piel(p):
    """Distancia con signo a la piel (> 0 fuera), por el vértice de piel más cercano y su normal."""
    Bs, Ns, tree = piel_reposo()
    _, i = tree.query(p)
    return ((p - Bs[i]) * Ns[i]).sum(1), Ns[i]


def _conformar(v, f, margen, iters=4):
    """Mete bajo la piel (a «margen» de ella) lo que asome, con un desplazamiento suavizado por la malla."""
    import scipy.sparse as sp
    n = len(v)
    e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]
    Aj = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    Aj.data[:] = 1.0
    deg = np.asarray(Aj.sum(1)).ravel() + 1e-9
    v = v.copy()
    for _ in range(iters):
        d, nn = dist_piel(v)
        empuje = np.maximum(d + margen, 0)
        if empuje.max() < 2e-4:
            break
        D = -nn * empuje[:, None]
        for _ in range(12):     # el desplazamiento se reparte por los vecinos (sin abolladuras)
            D = 0.5 * D + 0.5 * (Aj @ D) / deg[:, None]
            D = np.where((empuje > 0)[:, None] & (np.linalg.norm(D, axis=1) < empuje)[:, None], -nn * empuje[:, None], D)
        v = v + D
    return v


def pieza(nombre, blando=False):
    """Vértices (m, en el cuerpo MakeHuman en reposo) y caras de una pieza de BodyParts3D, encajada en la piel."""
    key = ('p', nombre)
    if key in _CACHE:
        return _CACHE[key]
    v, f = leer_stl(os.path.join(BP3D, PIEZAS[nombre] + '.stl'))
    v = _warp(v * 0.001 * S + T)
    if nombre in CRANEO:      # el cráneo de BodyParts3D es algo grande para la cabeza de MakeHuman: 4,5 % menos (≥ 2 mm de cuero cabelludo)
        v = CRANEO_C + (v - CRANEO_C) * np.array([0.93, 0.955, 0.955])
    if blando or nombre.startswith('clavicula'):
        v = _conformar(v, f, BLANDOS_MARGEN if blando else 0.004)
    _CACHE[key] = (v, f)
    return v, f


def malla(nombre, v, f, col):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v.tolist(), [], f.tolist())
    me.update()
    me.validate()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(nombre, me)
    col.objects.link(ob)
    return ob


def atributo(me, nombre, datos, tipo='FLOAT_VECTOR'):
    if nombre in me.attributes:
        me.attributes.remove(me.attributes[nombre])
    a = me.attributes.new(nombre, tipo, 'POINT')
    a.data.foreach_set('vector' if tipo == 'FLOAT_VECTOR' else 'value', np.asarray(datos, np.float32).ravel())


def coleccion(nombre):
    c = bpy.data.collections.get(nombre) or bpy.data.collections.new(nombre)
    if c.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(c)
    return c


# ------------------------------------------------------------------------------------- cuerpo MakeHuman provisional
def cuerpo_mh(cuerpo='hombre', col=None):
    """Cuerpo MakeHuman horneado por el kit (bomberados/plantillas/realismo/bake_mh.py) con su esqueleto, en Blender
    (Z arriba, mira a −Y, pies en z = 0). Provisional hasta que esté persona/mh_blender.py (mismos huesos)."""
    col = col or coleccion('persona')
    m = json.load(open(os.path.join(KIT, f'mh_{cuerpo}.json')))

    def arr(k, dt, n):
        return np.frombuffer(base64.b64decode(m[k]), dt).reshape(-1, n)

    def bl(p):  # three.js (Y arriba, mira a +Z) → Blender
        p = np.asarray(p, np.float64)
        return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)

    P = bl(arr('pos', np.float32, 3)); UV = arr('uv', np.float32, 2)
    SI = arr('si', np.uint16, 4); SW = arr('sw', np.float32, 4); I = arr('idx', np.uint32, 3)
    ad = bpy.data.armatures.new('mh_' + cuerpo)
    arm = bpy.data.objects.new('mh_' + cuerpo, ad)
    col.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    nombres = [b['n'] for b in m['huesos']]
    for b in m['huesos']:
        eb = ad.edit_bones.new(b['n'])
        eb.head = Vector(bl(b['h'])); eb.tail = Vector(bl(b['t']))
        if (eb.tail - eb.head).length < 1e-4:
            eb.tail = eb.head + Vector((0, 0, 0.01))
        eb.roll = 0.0
    for b in m['huesos']:
        if b['p'] >= 0:
            ad.edit_bones[b['n']].parent = ad.edit_bones[nombres[b['p']]]
    bpy.ops.object.mode_set(mode='OBJECT')
    # malla (las costuras de UV ya vienen separadas: se suelda por posición para que la piel sea continua)
    key = np.round(P, 6)
    u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    me = bpy.data.meshes.new('cuerpo_' + cuerpo)
    me.from_pydata(P[first].tolist(), [], inv[I].tolist())
    me.update()
    uvl = me.uv_layers.new(name='UVMap')
    loops_v = np.zeros(len(me.loops), np.int64)
    me.loops.foreach_get('vertex_index', loops_v)
    uvl.data.foreach_set('uv', UV[I.ravel()].astype(np.float32).ravel())
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new('cuerpo_' + cuerpo, me)
    col.objects.link(ob)
    ob.parent = arm
    gr = {n: ob.vertex_groups.new(name=n) for n in nombres}
    Wv = {}
    for j, vi in enumerate(first):
        for k in range(4):
            if SW[vi, k] > 1e-4:
                Wv.setdefault(nombres[SI[vi, k]], []).append((j, float(SW[vi, k])))
    for n, lst in Wv.items():
        for j, w in lst:
            gr[n].add([j], w, 'REPLACE')
    mod = ob.modifiers.new('esqueleto', 'ARMATURE'); mod.object = arm
    atributo(me, 'rest', P[first])
    return arm, ob


# --------------------------------------------------------------------------------------------------- materiales
def _nt(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return nt


def _n(nt, tipo, **kw):
    n = nt.nodes.new(tipo)
    for k, v in kw.items():
        if k == 'op':
            n.operation = v
        elif k == 'nombre':
            n.name = n.label = v
        else:
            setattr(n, k, v)
    return n


def _in(nt, nodo, i, val):
    """Conecta una salida o pone un valor en la entrada i del nodo."""
    if isinstance(val, bpy.types.NodeSocket):
        nt.links.new(val, nodo.inputs[i])
    else:
        nodo.inputs[i].default_value = val


def _mat(nt, op, a, b=None, vec=False):
    n = _n(nt, 'ShaderNodeVectorMath' if vec else 'ShaderNodeMath', op=op)
    _in(nt, n, 0, a)
    if b is not None:
        _in(nt, n, 1, b)
    if vec:
        return n.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs['Vector']
    return n.outputs[0]


def _mix(nt, f, a, b):
    n = _n(nt, 'ShaderNodeMix', data_type='RGBA')
    _in(nt, n, 'Factor', f); _in(nt, n, 6, a); _in(nt, n, 7, b)
    return n.outputs[2]


def _principled(nt, **kw):
    p = _n(nt, 'ShaderNodeBsdfPrincipled')
    for k, v in kw.items():
        _in(nt, p, k, v)
    return p


def mat_hueso(nombre='hueso', color=(0.70, 0.60, 0.45)):
    """Hueso de verdad: marfil con poros finos, manchas suaves y oscuro en los recovecos."""
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    nt = _nt(m)
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    poro = _n(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    _in(nt, poro, 'Vector', rest); _in(nt, poro, 'Scale', 900.0); _in(nt, poro, 'Detail', 3.0); _in(nt, poro, 'Roughness', 0.6)
    mancha = _n(nt, 'ShaderNodeTexNoise')
    _in(nt, mancha, 'Vector', rest); _in(nt, mancha, 'Scale', 60.0); _in(nt, mancha, 'Detail', 4.0)
    ao = _n(nt, 'ShaderNodeAmbientOcclusion', only_local=True, samples=8)
    _in(nt, ao, 'Distance', 0.006)
    base = _mix(nt, _mat(nt, 'MULTIPLY', mancha.outputs['Fac'], 0.35), (*color, 1), (color[0] * 0.86, color[1] * 0.80, color[2] * 0.66, 1))
    osc = _mix(nt, _mat(nt, 'SUBTRACT', 1.0, ao.outputs['AO']), base, (color[0] * 0.45, color[1] * 0.36, color[2] * 0.25, 1))
    bump = _n(nt, 'ShaderNodeBump')
    _in(nt, bump, 'Strength', 0.25); _in(nt, bump, 'Distance', 0.0004); _in(nt, bump, 'Height', poro.outputs['Fac'])
    p = _principled(nt, **{'Base Color': osc, 'Roughness': 0.48, 'Subsurface Weight': 0.12, 'Subsurface Scale': 0.003,
                          'Normal': bump.outputs['Normal']})
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.6, 0.35)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def mat_disco():
    """Disco intervertebral: anillo fibroso blanco perlado con algo de azul (cartílago), láminas concéntricas muy suaves."""
    m = bpy.data.materials.get('disco')
    if m:
        return m
    m = bpy.data.materials.new('disco')
    nt = _nt(m)
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    lam = _n(nt, 'ShaderNodeTexWave', wave_type='RINGS', rings_direction='Z')
    _in(nt, lam, 'Vector', rest); _in(nt, lam, 'Scale', 70.0); _in(nt, lam, 'Distortion', 2.0)
    col = _mix(nt, _mat(nt, 'MULTIPLY', lam.outputs['Fac'], 0.25), (0.78, 0.82, 0.86, 1), (0.62, 0.68, 0.76, 1))
    p = _principled(nt, **{'Base Color': col, 'Roughness': 0.32, 'Subsurface Weight': 0.35, 'Subsurface Scale': 0.003})
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def mat_musculo(nombre):
    """Músculo rojo con fibras que siguen la dirección de cada músculo (atributos «rest» y «fibra»): fascículos de
    ≈ 3 mm y fibras de < 1 mm estirados a lo largo de la fibra, fascia húmeda. Nodos de control (valores 0–1):
    «tension» (más rojo, fibra más marcada) y «resalte» (rojo más vivo para marcar la nuca)."""
    m = bpy.data.materials.new('musculo_' + nombre)
    nt = _nt(m)
    ten = _n(nt, 'ShaderNodeValue', nombre='tension'); ten.outputs[0].default_value = 0.0
    res = _n(nt, 'ShaderNodeValue', nombre='resalte'); res.outputs[0].default_value = 0.0
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    fib = _n(nt, 'ShaderNodeAttribute', attribute_name='fibra').outputs['Vector']
    fibn = _mat(nt, 'NORMALIZE', fib, vec=True)
    # q = rest − d·(rest·d)·(1 − k): comprime la coordenada a lo largo de la fibra → ruido estirado en esa dirección
    a = _mat(nt, 'DOT_PRODUCT', rest, fibn, vec=True)
    sc = _n(nt, 'ShaderNodeVectorMath', op='SCALE')
    _in(nt, sc, 0, fibn); _in(nt, sc, 'Scale', _mat(nt, 'MULTIPLY', a, 0.96))
    q = _mat(nt, 'SUBTRACT', rest, sc.outputs['Vector'], vec=True)
    fasc = _n(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    _in(nt, fasc, 'Vector', q); _in(nt, fasc, 'Scale', 260.0)
    fina = _n(nt, 'ShaderNodeTexNoise')
    _in(nt, fina, 'Vector', q); _in(nt, fina, 'Scale', 1400.0); _in(nt, fina, 'Detail', 2.0)
    surco = _n(nt, 'ShaderNodeMapRange')
    _in(nt, surco, 'Value', fasc.outputs['Distance']); _in(nt, surco, 1, 0.0); _in(nt, surco, 2, 0.12)
    rel = _mat(nt, 'ADD', _mat(nt, 'MULTIPLY', surco.outputs[0], 0.75), _mat(nt, 'MULTIPLY', fina.outputs['Fac'], 0.25))
    # color: reposo granate apagado → tenso rojo vivo; los surcos entre fascículos, más oscuros
    reposo = (0.30, 0.040, 0.032, 1); tenso = (0.50, 0.030, 0.022, 1)
    viva = _mix(nt, _mat(nt, 'MAXIMUM', ten.outputs[0], res.outputs[0]), reposo, tenso)
    surco_col = _mix(nt, ten.outputs[0], (0.16, 0.025, 0.022, 1), (0.20, 0.02, 0.018, 1))
    contraste = _mat(nt, 'ADD', 0.55, _mat(nt, 'MULTIPLY', ten.outputs[0], 0.35))
    f = _mat(nt, 'POWER', rel, _mat(nt, 'DIVIDE', 1.0, contraste))
    col = _mix(nt, f, surco_col, viva)
    bump = _n(nt, 'ShaderNodeBump')
    _in(nt, bump, 'Strength', _mat(nt, 'ADD', 0.35, _mat(nt, 'MULTIPLY', ten.outputs[0], 0.4)))
    _in(nt, bump, 'Distance', 0.0006); _in(nt, bump, 'Height', rel)
    p = _principled(nt, **{'Base Color': col, 'Roughness': 0.42, 'Subsurface Weight': 0.25, 'Subsurface Scale': 0.004,
                          'Coat Weight': 0.18, 'Coat Roughness': 0.25, 'Normal': bump.outputs['Normal']})
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.25, 0.15)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def grupo_revelar():
    """Grupo de nodos «revelar_piel» (entrada Shader = la piel; salida Shader): dentro de una esfera alrededor de
    «centro» (coordenadas de reposo del cuerpo, atributo «rest») de radio t·radio la piel desaparece con un borde
    limpio (una franja fina de dermis y grasa amarillenta, sin brillo). Por dentro (caras traseras) la carne es roja
    oscura, para que el hueco se lea como cuerpo y no como una cáscara."""
    g = bpy.data.node_groups.get('revelar_piel')
    if g:
        return g
    g = bpy.data.node_groups.new('revelar_piel', 'ShaderNodeTree')
    g.interface.new_socket('Shader', in_out='INPUT', socket_type='NodeSocketShader')
    g.interface.new_socket('Shader', in_out='OUTPUT', socket_type='NodeSocketShader')
    nt = g
    gi = _n(nt, 'NodeGroupInput'); go = _n(nt, 'NodeGroupOutput')
    t = _n(nt, 'ShaderNodeValue', nombre='t'); t.outputs[0].default_value = 0.0
    c = _n(nt, 'ShaderNodeCombineXYZ', nombre='centro')
    r = _n(nt, 'ShaderNodeValue', nombre='radio'); r.outputs[0].default_value = 0.08
    esc = _n(nt, 'ShaderNodeCombineXYZ', nombre='forma')     # estira la esfera (elipsoide)
    for i in range(3):
        esc.inputs[i].default_value = 1.0
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    dv = _mat(nt, 'DIVIDE', _mat(nt, 'SUBTRACT', rest, c.outputs[0], vec=True), esc.outputs[0], vec=True)
    d = _mat(nt, 'LENGTH', dv, vec=True)
    R = _mat(nt, 'MULTIPLY', t.outputs[0], r.outputs[0])
    dentro = _mat(nt, 'LESS_THAN', d, R)
    borde = _mat(nt, 'MULTIPLY', _mat(nt, 'LESS_THAN', d, _mat(nt, 'ADD', R, 0.0035)),
                 _mat(nt, 'GREATER_THAN', t.outputs[0], 0.001))
    geo = _n(nt, 'ShaderNodeNewGeometry')
    carne = _principled(nt, **{'Base Color': (0.10, 0.018, 0.015, 1), 'Roughness': 0.7})
    dermis = _principled(nt, **{'Base Color': (0.78, 0.62, 0.38, 1), 'Roughness': 0.55, 'Subsurface Weight': 0.3,
                               'Subsurface Scale': 0.002})
    mx1 = _n(nt, 'ShaderNodeMixShader')
    _in(nt, mx1, 0, borde); nt.links.new(gi.outputs[0], mx1.inputs[1]); nt.links.new(dermis.outputs[0], mx1.inputs[2])
    mx2 = _n(nt, 'ShaderNodeMixShader')
    _in(nt, mx2, 0, geo.outputs['Backfacing']); nt.links.new(mx1.outputs[0], mx2.inputs[1]); nt.links.new(carne.outputs[0], mx2.inputs[2])
    tr = _n(nt, 'ShaderNodeBsdfTransparent')
    mx3 = _n(nt, 'ShaderNodeMixShader')
    _in(nt, mx3, 0, dentro); nt.links.new(mx2.outputs[0], mx3.inputs[1]); nt.links.new(tr.outputs[0], mx3.inputs[2])
    nt.links.new(mx3.outputs[0], go.inputs[0])
    return g


def envolver_piel(mat):
    """Mete el grupo «revelar_piel» entre el sombreador de un material de piel (el de la persona) y su salida."""
    nt = mat.node_tree
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
    if out.inputs[0].links and out.inputs[0].links[0].from_node.type == 'GROUP' and \
            out.inputs[0].links[0].from_node.node_tree.name == 'revelar_piel':
        return out.inputs[0].links[0].from_node
    src = out.inputs[0].links[0].from_socket
    gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = grupo_revelar(); gn.name = 'revelar_piel'
    nt.links.new(src, gn.inputs[0]); nt.links.new(gn.outputs[0], out.inputs[0])
    return gn


def mat_piel_provisional():
    """Piel clara-media con dispersión (para las muestras; la de verdad la pone la persona)."""
    m = bpy.data.materials.get('piel_provisional')
    if m:
        return m
    m = bpy.data.materials.new('piel_provisional')
    nt = _nt(m)
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    poro = _n(nt, 'ShaderNodeTexNoise'); _in(nt, poro, 'Vector', rest); _in(nt, poro, 'Scale', 1500.0); _in(nt, poro, 'Detail', 2.0)
    tono = _n(nt, 'ShaderNodeTexNoise'); _in(nt, tono, 'Vector', rest); _in(nt, tono, 'Scale', 40.0)
    col = _mix(nt, _mat(nt, 'MULTIPLY', tono.outputs['Fac'], 0.4), (0.72, 0.50, 0.40, 1), (0.66, 0.42, 0.34, 1))
    bump = _n(nt, 'ShaderNodeBump'); _in(nt, bump, 'Strength', 0.12); _in(nt, bump, 'Distance', 0.0003)
    _in(nt, bump, 'Height', poro.outputs['Fac'])
    p = _principled(nt, **{'Base Color': col, 'Roughness': 0.5, 'Subsurface Weight': 0.35, 'Subsurface Scale': 0.006,
                          'Normal': bump.outputs['Normal']})
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


# ----------------------------------------------------------------------------------------------------- esqueleto
def _centro(nombre):
    v, _ = pieza(nombre)
    return (v.min(0) + v.max(0)) / 2, v


def pivotes():
    """Punto de giro de cada vértebra de la cadena (en el cuerpo MakeHuman, reposo): el centro del disco de debajo;
    C1 gira sobre el axis (encima del cuerpo de C2) y el cráneo sobre los cóndilos del occipital (encima de C1)."""
    P = {}
    for v in ['T2', 'T1', 'C7', 'C6', 'C5', 'C4', 'C3']:
        debajo = {'T2': 'disco_T2', 'T1': 'disco_T1', 'C7': 'disco_C7', 'C6': 'disco_C6', 'C5': 'disco_C5',
                  'C4': 'disco_C4', 'C3': 'disco_C3'}[v]
        P[v] = _centro(debajo)[0]
    P['C2'] = _centro('disco_C2')[0]
    c2c, c2v = _centro('C2'); c1c, c1v = _centro('C1')
    cuerpo_c2 = c2v[c2v[:, 1] < np.percentile(c2v[:, 1], 30)]          # parte delantera de C2 (cuerpo + diente)
    P['C1'] = np.array([0.0, cuerpo_c2[:, 1].mean(), c2v[:, 2].max() - 0.010 * S])
    P['occ'] = np.array([0.0, c1c[1] + 0.004, c1v[:, 2].max() - 0.002])
    P['top'] = P['occ'] + np.array([0, 0, 0.08])
    return P


def preparar_esqueleto(arm, P):
    """Añade al esqueleto los huesos «anat_*» (uno por vértebra y el cráneo) con restricciones que reparten la flexión
    del cuello de MakeHuman (neck01·neck02·neck03) entre las articulaciones C7/T1 … C1/C2 y copian «head» en C0/C1."""
    ad = arm.data
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.view_layer.objects:
        o.select_set(o is arm)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = ad.edit_bones
    if 'anat_T2' not in eb:
        ref = eb['neck02']; ref_h = eb['head']
        padre = eb['spine01']
        for k in CADENA:
            b = eb.new('anat_' + k)
            b.head = Vector(P[k])
            r = ref_h if k == 'occ' else ref
            b.tail = b.head + (r.tail - r.head).normalized() * 0.02
            b.roll = r.roll
            b.parent = padre
            padre = b
    bpy.ops.object.mode_set(mode='OBJECT')
    pb = arm.pose.bones
    for k in CADENA:
        b = pb['anat_' + k]
        for c in list(b.constraints):
            b.constraints.remove(c)
        b.rotation_mode = 'QUATERNION'
        if k == 'occ':
            c = b.constraints.new('COPY_ROTATION'); c.target = arm; c.subtarget = 'head'
            c.owner_space = c.target_space = 'LOCAL'; c.mix_mode = 'AFTER'; c.influence = 1.0
        elif REPARTO[k] > 0:
            for n in CUELLO_MH:
                c = b.constraints.new('COPY_ROTATION'); c.target = arm; c.subtarget = n
                c.owner_space = c.target_space = 'LOCAL'; c.mix_mode = 'AFTER'; c.influence = REPARTO[k]


def _pesos_cadena(V, P, hombros=True):
    """Pesos de cada vértice (reposo) entre los huesos de la cadena según dónde cae a lo largo de la columna."""
    pts = np.array([P[k] for k in CADENA] + [P['top']])
    seg_a, seg_b = pts[:-1], pts[1:]
    best = np.full(len(V), np.inf); u = np.zeros(len(V))
    for i, (a, b) in enumerate(zip(seg_a, seg_b)):
        ab = b - a
        s = np.clip(((V - a) @ ab) / (ab @ ab), -0.5 if i == 0 else 0.0, 1.0 if i < len(seg_a) - 1 else 3.0)
        d = np.linalg.norm(V - (a + s[:, None] * ab), axis=1)
        m = d < best
        best[m] = d[m]; u[m] = i + s[m]
    W = {}
    nombres = ['spine01'] + ['anat_' + k for k in CADENA]        # «centro» del hueso i en u = i − 0.5 (spine01 en −0.5)
    x = np.clip(u + 0.5, 0, len(nombres) - 1)                        # índice fraccionario en «nombres»
    lo = np.floor(x).astype(int); fr = x - lo
    hi = np.minimum(lo + 1, len(nombres) - 1)
    for j, n in enumerate(nombres):
        W[n] = np.where(lo == j, 1 - fr, 0) + np.where(hi == j, fr, 0) * (hi != lo)
    if hombros:  # los lados del trapecio y del elevador van con la cintura escapular
        ax = np.abs(V[:, 0])
        bajo = 1 - np.clip((V[:, 2] - (P['C6'][2])) / 0.05, 0, 1)
        wsh = np.clip((ax - 0.07) / 0.08, 0, 1) ** 1.5 * bajo
        lado = np.where(V[:, 0] > 0, 'L', 'R')
        for n in W:
            W[n] = W[n] * (1 - wsh)
        for s in 'LR':
            W[f'clavicle.{s}'] = np.where(lado == s, wsh, 0.0)
    return W


def _aplicar_pesos(ob, arm, W):
    for n, w in W.items():
        idx = np.nonzero(w > 1e-3)[0]
        if not len(idx):
            continue
        g = ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)
        for i in idx:
            g.add([int(i)], float(w[i]), 'REPLACE')
    mod = ob.modifiers.new('esqueleto', 'ARMATURE'); mod.object = arm
    ob.parent = arm


# ------------------------------------------------------------------------------------------------------- fibras
def _fibras(nombre, V):
    """Dirección de las fibras (reposo) y posición a lo largo de ellas (0–1) en cada vértice."""
    c = V.mean(0)
    if nombre.startswith(('trapecio', 'esplenio')):
        # abanicos: las fibras convergen en la inserción (trapecio → tercio lateral de la clavícula/acromion;
        # esplenio → apófisis mastoides, arriba y afuera)
        if nombre.startswith('trapecio'):
            ax = np.abs(V[:, 0]); sel = ax > np.percentile(ax, 96)
        else:
            sc = V[:, 2] + 0.6 * np.abs(V[:, 0]); sel = sc > np.percentile(sc, 96)
        p = V[sel].mean(0)
        d = V - p
        L = np.linalg.norm(d, axis=1)
        d = d / np.maximum(L, 1e-6)[:, None]
        s = 1 - L / L.max()
        return d, s
    U, Sv, Vt = np.linalg.svd(V - c, full_matrices=False)
    ax = Vt[0] * (1 if Vt[0][2] >= 0 else -1)
    pr = (V - c) @ ax
    s = (pr - pr.min()) / (np.ptp(pr) + 1e-9)
    return np.repeat(ax[None], len(V), 0), s


def _forma_tensa(ob, d, s, V):
    """Clave de forma «tenso»: el vientre se abomba ≈ 2 mm y el músculo se acorta un 3 % hacia su centro."""
    me = ob.data
    me.update()
    Nn = np.zeros(len(V) * 3); me.vertices.foreach_get('normal', Nn); Nn = Nn.reshape(-1, 3)
    ob.shape_key_add(name='base', from_mix=False)
    k = ob.shape_key_add(name='tenso', from_mix=False)
    vientre = np.sin(np.pi * np.clip(s, 0, 1)) ** 0.8
    c = V.mean(0)
    along = ((c - V) * d).sum(1)[:, None] * d
    nv = V + Nn * (0.002 * vientre)[:, None] + along * 0.03
    k.data.foreach_set('co', nv.astype(np.float32).ravel())
    k.slider_min = -1.0
    k.value = 0.0


# ------------------------------------------------------------------------------------------------------ construir
def construir(arm, cuerpo=None, col=None, cuerpo_piel=True, contexto=True):
    """Crea huesos, discos y músculos dentro del cuerpo, pegados al esqueleto «arm» (el de MakeHuman). Si se da el
    cuerpo, su material de piel se envuelve con «revelar_piel». Devuelve un dict con los objetos y materiales."""
    col = col or coleccion('anatomia')
    P = pivotes()
    preparar_esqueleto(arm, P)
    A = {'arm': arm, 'cuerpo': cuerpo, 'obj': {}, 'mat_musc': {}, 'P': P}
    hueso = mat_hueso(); disco = mat_disco()
    hueso_rig = {'C1': 'anat_C1', 'C2': 'anat_C2', 'C3': 'anat_C3', 'C4': 'anat_C4', 'C5': 'anat_C5', 'C6': 'anat_C6',
                 'C7': 'anat_C7', 'T1': 'anat_T1', 'T2': 'anat_T2', 'T3': 'spine01',
                 'clavicula_d': 'clavicle.R', 'clavicula_i': 'clavicle.L', 'escapula_d': 'shoulder01.R',
                 'escapula_i': 'shoulder01.L', 'costilla1_d': 'spine01', 'costilla1_i': 'spine01', 'costilla2_d': 'spine01',
                 'costilla2_i': 'spine01', 'manubrio': 'spine01'}
    for n in HUESOS:
        if n.startswith(('costilla', 'manubrio')):
            continue                      # no se ven y el pecho de MakeHuman es más fino que el de BodyParts3D
        if not contexto and n.startswith(('clavicula', 'escapula', 'hioides')):
            continue
        if cuerpo is not None and (n in CARA or n == 'mandibula'):
            continue                      # la cara de MakeHuman no coincide con el cráneo de BodyParts3D: con piel, fuera
        v, f = pieza(n)
        if n.startswith('escapula'):
            v, f = _decimar(v, f, 0.3)
        ob = malla(n, v, f, col)
        ob.data.materials.append(hueso)
        atributo(ob.data, 'rest', v)
        if n in CRANEO:
            W = {'anat_occ': np.ones(len(v))}
        elif n == 'hioides':
            W = {'anat_C3': np.ones(len(v))}
        else:
            W = {hueso_rig[n]: np.ones(len(v))}
        _aplicar_pesos(ob, arm, W)
        A['obj'][n] = ob
    # discos: arriba con la vértebra de encima, abajo con la de debajo
    vecinos = {'disco_C2': ('C3', 'C2'), 'disco_C3': ('C4', 'C3'), 'disco_C4': ('C5', 'C4'), 'disco_C5': ('C6', 'C5'),
               'disco_C6': ('C7', 'C6'), 'disco_C7': ('T1', 'C7'), 'disco_T1': ('T2', 'T1'), 'disco_T2': ('T3', 'T2'),
               'disco_T3': ('T4', 'T3')}
    for n in DISCOS:
        v, f = pieza(n)
        ob = malla(n, v, f, col)
        ob.data.materials.append(disco)
        atributo(ob.data, 'rest', v)
        lo, hi = vecinos[n]
        z = v[:, 2]; s = np.clip((z - z.min()) / (np.ptp(z) + 1e-9), 0, 1)
        s = s * s * (3 - 2 * s)
        b_lo = 'spine01' if lo in ('T3', 'T4') else 'anat_' + lo
        b_hi = 'spine01' if hi == 'T3' else 'anat_' + hi
        W = {b_lo: 1 - s}
        W[b_hi] = W.get(b_hi, 0) + s
        _aplicar_pesos(ob, arm, W)
        A['obj'][n] = ob
    cart = mat_disco()
    for n in DELANTE[:2]:
        v, f = pieza(n, blando=True)
        ob = malla(n, v, f, col)
        ob.data.materials.append(cart)
        atributo(ob.data, 'rest', v)
        _aplicar_pesos(ob, arm, _pesos_cadena(v, P, hombros=False))
        A['obj'][n] = ob
    for n in MUSCULOS + PROFUNDOS + ['esofago']:
        v, f = pieza(n, blando=True)
        ob = malla(n, v, f, col)
        mm = mat_musculo(n)
        ob.data.materials.append(mm)
        d, s = _fibras(n, v)
        atributo(ob.data, 'rest', v); atributo(ob.data, 'fibra', d)
        _forma_tensa(ob, d, s, v)
        _aplicar_pesos(ob, arm, _pesos_cadena(v, P, hombros=n.startswith(('trapecio', 'elevador', 'esternocleido', 'escaleno'))))
        A['obj'][n] = ob; A['mat_musc'][n] = mm
    if cuerpo is not None and cuerpo_piel:
        if not cuerpo.data.materials:
            cuerpo.data.materials.append(mat_piel_provisional())
        for mt in cuerpo.data.materials:
            envolver_piel(mt)
    return A


def _decimar(v, f, ratio):
    me = bpy.data.meshes.new('tmp'); me.from_pydata(v.tolist(), [], f.tolist()); me.update()
    ob = bpy.data.objects.new('tmp', me); bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new('d', 'DECIMATE'); mod.ratio = ratio
    dg = bpy.context.evaluated_depsgraph_get()
    em = ob.evaluated_get(dg).to_mesh()
    V = np.array([x.co[:] for x in em.vertices]); F = np.array([p.vertices[:] for p in em.polygons if len(p.vertices) == 3])
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return V, F


# --------------------------------------------------------------------------------------------------------- poses
POSES_CUELLO = {
    # (grados de flexión + / extensión −) de neck01, neck02, neck03 y head; el cuerpo, como lo deje la persona
    'cuello_doblado_alta': (8.0, 8.0, 8.0, 6.0),     # ≈ 30° en total
    'cuello_hundido': (-6.0, -6.0, -5.0, -5.0),      # ≈ −22°: la cabeza cae hacia atrás
    'boca_arriba': (0.0, 0.0, 0.0, 0.0),
    'de_lado': (0.0, 0.0, 0.0, 0.0),
}


def posar_cuello(arm, nombre, t=1.0):
    """Pose provisional del cuello (solo si no está el posar() de la persona): giro alrededor del eje X del esqueleto
    (flexión hacia delante positiva), con t de 0 (neutro) a 1."""
    ang = POSES_CUELLO[nombre]
    for b, a in zip(CUELLO_MH + ['head'], ang):
        pb = arm.pose.bones[b]
        pb.rotation_mode = 'QUATERNION'
        ml = arm.data.bones[b].matrix_local.to_3x3()
        R = Matrix.Rotation(math.radians(-a * t), 3, 'X')   # −X: la cabeza va hacia −Y (delante)
        pb.rotation_quaternion = (ml.inverted() @ R @ ml).to_quaternion()


def angulo_cuello(A):
    """Ángulo (grados) entre la dirección C7→C2 en reposo y en la pose actual, y entre T1 y el cráneo: para comprobar."""
    arm = A['arm']
    bpy.context.view_layer.update()
    def pt(b):
        return np.array((arm.matrix_world @ arm.pose.bones[b].head)[:])
    a = pt('anat_C2') - pt('anat_C7')
    r = A['P']['C2'] - A['P']['C7']
    c = np.dot(a, r) / np.linalg.norm(a) / np.linalg.norm(r)
    return math.degrees(math.acos(np.clip(c, -1, 1)))


# ------------------------------------------------------------------------------------------------------- efectos
CENTROS = {
    # centro de la ventana en la piel (reposo del cuerpo) y radio final: a un lado del cuello o en la nuca
    'lado_d': ((-0.055, -0.020, 1.555), 0.075, (1.0, 1.15, 1.15)),
    'lado_i': ((0.055, -0.020, 1.555), 0.075, (1.0, 1.15, 1.15)),
    'nuca': ((0.0, 0.035, 1.560), 0.075, (1.35, 1.0, 1.15)),
}


def _ventanas(A):
    out = []
    cu = A.get('cuerpo')
    mats = list(cu.data.materials) if cu is not None else []
    for mt in mats + A.get('pieles_extra', []):
        for n in mt.node_tree.nodes:
            if n.type == 'GROUP' and n.node_tree and n.node_tree.name == 'revelar_piel':
                out.append(n)
    return out


def revelar(A, t, centro='lado_d', frame=None):
    """La piel del cuello se abre desde el centro hacia fuera (t 0 → 1) con un borde limpio, sin estelas ni brillos.
    centro: 'lado_d' (lado derecho de la persona), 'lado_i', 'nuca' o (x, y, z) en el reposo del cuerpo."""
    g = grupo_revelar()
    c, r, forma = CENTROS[centro] if isinstance(centro, str) else (centro, 0.085, (1, 1, 1.25))
    t = float(np.clip(t, 0, 1))
    te = t * t * (3 - 2 * t)
    nt = g
    for i in range(3):
        nt.nodes['centro'].inputs[i].default_value = c[i]
        nt.nodes['forma'].inputs[i].default_value = forma[i]
    nt.nodes['radio'].outputs[0].default_value = r
    nt.nodes['t'].outputs[0].default_value = te
    if frame is not None:
        nt.nodes['t'].outputs[0].keyframe_insert('default_value', frame=frame)


def tension(A, t, musculos=None, frame=None):
    """t = 1: músculos tensos (rojo vivo, contraídos con el vientre abombado, fibra marcada); t = 0: en reposo."""
    t = float(np.clip(t, 0, 1))
    for n in (musculos or MUSCULOS + PROFUNDOS):
        mm = A['mat_musc'][n]
        v = mm.node_tree.nodes['tension'].outputs[0]
        v.default_value = t
        k = A['obj'][n].data.shape_keys.key_blocks['tenso']
        k.value = t
        if frame is not None:
            v.keyframe_insert('default_value', frame=frame); k.keyframe_insert('value', frame=frame)


def marcar_nuca(A, t, frame=None):
    """Plano C («nuca»): la piel de la nuca se abre y los músculos de la nuca se ponen tensos y rojo vivo; los demás
    (esternocleidomastoideo) se quedan como están."""
    revelar(A, t, 'nuca', frame)
    tension(A, t, NUCA, frame)
    for n in NUCA:
        v = A['mat_musc'][n].node_tree.nodes['resalte'].outputs[0]
        v.default_value = float(np.clip(t, 0, 1))
        if frame is not None:
            v.keyframe_insert('default_value', frame=frame)


def vista_lateral(A, lado='d'):
    """Para ver la columna de lado (planos A, B y F): del lado de la cámara se quitan las capas que la tapan
    (esternocleidomastoideo, escalenos, largos del cuello y de la cabeza y elevador de la escápula), como en una
    disección; quedan el trapecio, el esplenio y el semiespinoso de ese lado y todo lo del otro lado."""
    tapan = ['esternocleido', 'escaleno_ant', 'escaleno_med', 'escaleno_post', 'largo_cabeza', 'largo_cuello_sup',
             'largo_cuello_ver', 'largo_cuello_inf', 'elevador']
    for n in A['obj']:
        A['obj'][n].hide_render = A['obj'][n].hide_viewport = False
    for t in tapan:
        mostrar(A, f'{t}_{lado}', False)


def mostrar(A, nombres, visible=True):
    for n in ([nombres] if isinstance(nombres, str) else nombres):
        A['obj'][n].hide_render = A['obj'][n].hide_viewport = not visible
