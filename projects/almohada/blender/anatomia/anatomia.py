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
Z_CORTE = 1.455     # reposo: altura de T2/T3; por debajo no se ve nada (la ventana acaba antes)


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
        movido = np.linalg.norm(D, axis=1) > 1e-5
        if movido.any():     # alisa la zona movida (sin arrugas) y la de alrededor
            zona = (Aj @ movido.astype(float)) > 0
            zona |= movido
            for _ in range(6):
                L = (Aj @ v) / deg[:, None]
                v = np.where(zona[:, None], 0.5 * v + 0.5 * L, v)
    d, nn = dist_piel(v)
    v = v - nn * np.maximum(d + margen, 0)[:, None]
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
        if nombre.startswith('temporal'):
            v[:, 0] = CRANEO_C[0] + (v[:, 0] - CRANEO_C[0]) * 0.96
    if blando:   # nada que cuelgue por debajo de T3 (el esófago y los músculos siguen hacia el tórax): se cortan
        zc = Z_CORTE - (0.035 if nombre.startswith('trapecio') else 0.0)
        f = f[v[f].mean(1)[:, 2] > zc]
        usados = np.unique(f); mapa = -np.ones(len(v), int); mapa[usados] = np.arange(len(usados))
        v, f = v[usados], mapa[f]
    if blando or nombre.startswith('clavicula') or nombre in ('parietal_d', 'parietal_i', 'frontal', 'temporal_d', 'temporal_i'):
        v = _conformar(v, f, BLANDOS_MARGEN if blando else (0.004 if nombre.startswith('clavicula') else 0.0025))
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
    """Disco intervertebral: fibrocartílago blanco azulado, algo translúcido (mucha dispersión), con las láminas
    concéntricas del anillo fibroso muy finas (la forma de riñón es la de la malla de BodyParts3D)."""
    m = bpy.data.materials.get('disco')
    if m:
        return m
    m = bpy.data.materials.new('disco')
    nt = _nt(m)
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    lam = _n(nt, 'ShaderNodeTexWave', wave_type='RINGS', rings_direction='Z')
    _in(nt, lam, 'Vector', rest); _in(nt, lam, 'Scale', 260.0); _in(nt, lam, 'Distortion', 1.2)
    _in(nt, lam, 'Detail', 1.0)
    col = _mix(nt, _mat(nt, 'MULTIPLY', lam.outputs['Fac'], 0.18), (0.66, 0.74, 0.84, 1), (0.52, 0.60, 0.74, 1))
    bump = _n(nt, 'ShaderNodeBump'); _in(nt, bump, 'Strength', 0.08); _in(nt, bump, 'Distance', 0.0002)
    _in(nt, bump, 'Height', lam.outputs['Fac'])
    p = _principled(nt, **{'Base Color': col, 'Roughness': 0.30, 'Subsurface Weight': 0.85, 'Subsurface Scale': 0.004,
                          'Transmission Weight': 0.12, 'Coat Weight': 0.15, 'Coat Roughness': 0.2,
                          'Normal': bump.outputs['Normal']})
    p.inputs['Subsurface Radius'].default_value = (0.7, 0.85, 1.0)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def mat_traquea():
    """Tráquea y tiroides: cartílago blanco rosado bajo una mucosa fina, sin brillo de plástico."""
    m = bpy.data.materials.get('traquea')
    if m:
        return m
    m = bpy.data.materials.new('traquea')
    nt = _nt(m)
    p = _principled(nt, **{'Base Color': (0.62, 0.44, 0.40, 1), 'Roughness': 0.45, 'Subsurface Weight': 0.5,
                          'Subsurface Scale': 0.004})
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.45, 0.35)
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
    rest = _n(nt, 'ShaderNodeAttribute', attribute_name='rloc').outputs['Vector']     # reposo, desde el centro del músculo
    fib = _n(nt, 'ShaderNodeAttribute', attribute_name='fibra').outputs['Vector']
    fibn = _mat(nt, 'NORMALIZE', fib, vec=True)
    # q = rest − d·(rest·d)·(1 − k): comprime la coordenada a lo largo de la fibra → ruido estirado en esa dirección
    a = _mat(nt, 'DOT_PRODUCT', rest, fibn, vec=True)
    sc = _n(nt, 'ShaderNodeVectorMath', op='SCALE')
    _in(nt, sc, 0, fibn); _in(nt, sc, 'Scale', _mat(nt, 'MULTIPLY', a, 0.96))
    q = _mat(nt, 'SUBTRACT', rest, sc.outputs['Vector'], vec=True)
    tendon = _n(nt, 'ShaderNodeAttribute', attribute_name='tendon').outputs['Fac']
    fasc = _n(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    _in(nt, fasc, 'Vector', q); _in(nt, fasc, 'Scale', 260.0)
    fina = _n(nt, 'ShaderNodeTexNoise')
    _in(nt, fina, 'Vector', q); _in(nt, fina, 'Scale', 1100.0); _in(nt, fina, 'Detail', 1.0)
    surco = _n(nt, 'ShaderNodeMapRange')
    _in(nt, surco, 'Value', fasc.outputs['Distance']); _in(nt, surco, 1, 0.0); _in(nt, surco, 2, 0.12)
    rel = _mat(nt, 'ADD', _mat(nt, 'MULTIPLY', surco.outputs[0], 0.82), _mat(nt, 'MULTIPLY', fina.outputs['Fac'], 0.18))
    # color: reposo granate apagado → tenso rojo vivo; los surcos entre fascículos, más oscuros
    reposo = (0.30, 0.040, 0.032, 1); tenso = (0.50, 0.030, 0.022, 1)
    viva = _mix(nt, _mat(nt, 'MAXIMUM', ten.outputs[0], res.outputs[0]), reposo, tenso)
    surco_col = _mix(nt, ten.outputs[0], (0.16, 0.025, 0.022, 1), (0.20, 0.02, 0.018, 1))
    contraste = _mat(nt, 'ADD', 0.55, _mat(nt, 'MULTIPLY', ten.outputs[0], 0.35))
    f = _mat(nt, 'POWER', rel, _mat(nt, 'DIVIDE', 1.0, contraste))
    col = _mix(nt, f, surco_col, viva)
    # tendones y aponeurosis: blanco nacarado con la fibra apenas marcada
    col = _mix(nt, tendon, col, _mix(nt, _mat(nt, 'MULTIPLY', fina.outputs['Fac'], 0.5), (0.80, 0.74, 0.68, 1), (0.66, 0.58, 0.54, 1)))
    bump = _n(nt, 'ShaderNodeBump')
    _in(nt, bump, 'Strength', _mat(nt, 'ADD', 0.25, _mat(nt, 'MULTIPLY', ten.outputs[0], 0.25)))
    _in(nt, bump, 'Distance', 0.0006); _in(nt, bump, 'Height', rel)
    p = _principled(nt, **{'Base Color': col, 'Roughness': 0.48, 'Subsurface Weight': 0.25, 'Subsurface Scale': 0.004,
                          'Coat Weight': 0.10, 'Coat Roughness': 0.3, 'Normal': bump.outputs['Normal']})
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.25, 0.15)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


FUNDIDO = 0.025      # ancho del fundido suave del borde (m)
VELO = 0.10          # lo que queda de piel en el centro (un velo translúcido, no un agujero)


def grupo_revelar():
    """Grupo de nodos «revelar_piel» (entrada Shader = la piel; salida Shader): alrededor de «centro» (coordenadas de
    reposo del cuerpo, atributo «rest») la piel se vuelve translúcida — queda un velo del VELO % — con un fundido suave de
    FUNDIDO (2,5 cm) hacia la piel normal: sin borde duro, sin grosor ni pared. La zona crece y se aclara con t.
    Por dentro (caras traseras fuera de la zona) la carne es roja oscura."""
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
    # radio exterior: crece de 0,4·radio a radio (+ fundido); dentro, transparencia = t·(1 − VELO)
    R = _mat(nt, 'ADD', _mat(nt, 'MULTIPLY', r.outputs[0], _mat(nt, 'ADD', 0.4, _mat(nt, 'MULTIPLY', t.outputs[0], 0.6))), FUNDIDO)
    mr = _n(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHERSTEP')
    _in(nt, mr, 'Value', d); _in(nt, mr, 1, _mat(nt, 'SUBTRACT', R, FUNDIDO)); _in(nt, mr, 2, R)
    _in(nt, mr, 3, 1.0); _in(nt, mr, 4, 0.0)
    trans = _mat(nt, 'MULTIPLY', mr.outputs[0], _mat(nt, 'MULTIPLY', t.outputs[0], 1.0 - VELO))
    geo = _n(nt, 'ShaderNodeNewGeometry')
    carne = _principled(nt, **{'Base Color': (0.10, 0.018, 0.015, 1), 'Roughness': 0.7})
    mx2 = _n(nt, 'ShaderNodeMixShader')
    _in(nt, mx2, 0, geo.outputs['Backfacing']); nt.links.new(gi.outputs[0], mx2.inputs[1]); nt.links.new(carne.outputs[0], mx2.inputs[2])
    tr = _n(nt, 'ShaderNodeBsdfTransparent')
    mx3 = _n(nt, 'ShaderNodeMixShader')
    _in(nt, mx3, 0, trans); nt.links.new(mx2.outputs[0], mx3.inputs[1]); nt.links.new(tr.outputs[0], mx3.inputs[2])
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
    col = _mix(nt, _mat(nt, 'MULTIPLY', tono.outputs['Fac'], 0.4), (0.62, 0.40, 0.30, 1), (0.56, 0.34, 0.25, 1))
    bump = _n(nt, 'ShaderNodeBump'); _in(nt, bump, 'Strength', 0.12); _in(nt, bump, 'Distance', 0.0003)
    _in(nt, bump, 'Height', poro.outputs['Fac'])
    p = _principled(nt, **{'Base Color': col, 'Roughness': 0.5, 'Subsurface Weight': 0.35, 'Subsurface Scale': 0.006,
                          'Normal': bump.outputs['Normal']})
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2)
    out = _n(nt, 'ShaderNodeOutputMaterial')
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


# ----------------------------------------------------------------------------------------------------- esqueleto
def _pesos_kit(cuerpo='hombre'):
    """Pesos de la piel de MakeHuman (los mismos que usa la persona): puntos de reposo, nombres de huesos y matriz de pesos."""
    k = ('w', cuerpo)
    if k in _CACHE:
        return _CACHE[k]
    from scipy.spatial import cKDTree
    m = json.load(open(os.path.join(KIT, f'mh_{cuerpo}.json')))
    P = np.frombuffer(base64.b64decode(m['pos']), np.float32).reshape(-1, 3).astype(float)
    SI = np.frombuffer(base64.b64decode(m['si']), np.uint16).reshape(-1, 4)
    SW = np.frombuffer(base64.b64decode(m['sw']), np.float32).reshape(-1, 4)
    R = np.frombuffer(base64.b64decode(m['reg']), np.uint8)
    B = np.c_[P[:, 0], -P[:, 2], P[:, 1]]
    nombres = [b['n'] for b in m['huesos']]
    Wm = np.zeros((len(B), len(nombres)))
    for j in range(4):
        np.add.at(Wm, (np.arange(len(B)), SI[:, j].astype(int)), SW[:, j])
    sel = (R != 9) & (B[:, 2] > 1.2)
    _CACHE[k] = (cKDTree(B[sel]), Wm[sel], nombres)
    return _CACHE[k]


def pesos_mh(V, k=24):
    """Pesos de huesos de MakeHuman para puntos de dentro del cuerpo: media de los de la piel más cercana (1/d²).
    Así la anatomía se deforma con los mismos huesos y pesos que la piel y no se sale al posar."""
    tree, Wm, nombres = _pesos_kit()
    d, i = tree.query(np.atleast_2d(V), k=k)
    w = 1.0 / np.maximum(d, 1e-3) ** 2
    W = (Wm[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    W[W < 0.02] = 0
    W /= W.sum(1, keepdims=True)
    return {n: W[:, j] for j, n in enumerate(nombres) if W[:, j].max() > 0}


def _aplicar_pesos(ob, arm, W):
    n = len(ob.data.vertices)
    for b, w in W.items():
        w = np.broadcast_to(np.asarray(w, float), (n,)) if np.ndim(w) == 0 or len(np.atleast_1d(w)) == 1 else w
        idx = np.nonzero(w > 1e-3)[0]
        if not len(idx):
            continue
        g = ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)
        for val in np.unique(np.round(w[idx], 3)):
            sel = idx[np.round(w[idx], 3) == val]
            g.add(sel.tolist(), float(val), 'REPLACE')
    mod = ob.modifiers.new('esqueleto', 'ARMATURE'); mod.object = arm
    mod.use_deform_preserve_volume = True       # cuaterniones duales: las piezas rígidas no se encogen al girar
    ob.parent = arm


# ------------------------------------------------------------- columna: curva enganchada al tórax y a la cabeza
# Las vértebras C7…C1 van en una cadena de huesos «anat_C7» … «anat_C1» que sigue (Spline IK) una curva Bézier cuyo
# primer punto va con el tórax (hueso spine01, en el disco C7/T1) y el segundo con la cabeza (hueso head, en los
# cóndilos del occipital). Así el cráneo va exactamente con la cabeza de la persona, T1 con el tórax, y la flexión o la
# extensión se reparte suave por todo el cuello. Cada vértebra va en un hueso rígido hijo («anat_Cx_r», sin escala).
VERT_CADENA = ['C7', 'C6', 'C5', 'C4', 'C3', 'C2', 'C1']
# parte del giro tórax → cabeza que lleva cada vértebra (acumulada de abajo arriba): articulaciones C7/T1 0,10, C6/C7 0,12,
# C5/C6 0,15, C4/C5 0,14, C3/C4 0,12, C2/C3 0,10, C1/C2 0,10 y C0/C1 0,17 (más en C4–C6 y en la cabeza sobre el atlas)
ACUMULADO = [('C7', 0.10), ('C6', 0.22), ('C5', 0.37), ('C4', 0.51), ('C3', 0.63), ('C2', 0.73), ('C1', 0.83)]


def pivotes():
    """Puntos de giro (reposo): el disco de debajo de cada vértebra de la cadena, C1 sobre el axis y los cóndilos."""
    k = ('piv',)
    if k in _CACHE:
        return _CACHE[k]
    def cen(n):
        v, _ = pieza(n)
        return (v.min(0) + v.max(0)) / 2
    P = [cen(d) for d in ['disco_C7', 'disco_C6', 'disco_C5', 'disco_C4', 'disco_C3', 'disco_C2']]
    c2, _ = pieza('C2'); c1, _ = pieza('C1')
    frente = c2[c2[:, 1] < np.percentile(c2[:, 1], 30)]
    P.append(np.array([0.0, frente[:, 1].mean(), c2[:, 2].max() - 0.011]))       # C1/C2 (sobre el diente del axis)
    P.append(np.array([0.0, (c1.min(0)[1] + c1.max(0)[1]) / 2 + 0.004, c1[:, 2].max() - 0.002]))   # C0/C1 (cóndilos)
    P = np.array(P); P[:, 0] = 0.0
    _CACHE[k] = P
    return P


def _bezier(Q, t):
    t = np.asarray(t)[:, None]
    return (1 - t) ** 3 * Q[0] + 3 * (1 - t) ** 2 * t * Q[1] + 3 * (1 - t) * t ** 2 * Q[2] + t ** 3 * Q[3]


def _ajustar_tramo(P, t0=None, d0=None):
    """Cúbica con extremos fijos (P[0], P[-1]); si d0 se da, la primera asa va en esa dirección."""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    t = d / d[-1]
    for _ in range(8):
        b0, b1, b2, b3 = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3
        rhs = P - b0[:, None] * P[0] - b3[:, None] * P[-1]
        if d0 is None:
            X, *_ = np.linalg.lstsq(np.c_[b1, b2], rhs, rcond=None)
            Q = np.array([P[0], X[0], X[1], P[-1]])
        else:   # Q1 = P0 + a·d0 (a escalar), Q2 libre
            M = np.zeros((len(P) * 3, 4)); r = (rhs - b1[:, None] * P[0]).ravel()
            for i in range(len(P)):
                M[i * 3:i * 3 + 3, 0] = b1[i] * d0
                M[i * 3:i * 3 + 3, 1:] = np.eye(3) * b2[i]
            X, *_ = np.linalg.lstsq(M, r, rcond=None)
            Q = np.array([P[0], P[0] + X[0] * d0, X[1:], P[-1]])
        ts = np.linspace(0, 1, 2001); C = _bezier(Q, ts)
        t = np.array([ts[np.argmin(np.linalg.norm(C - p, axis=1))] for p in P]); t[0], t[-1] = 0, 1
    return Q, t


MEDIO = 3      # pivote del punto central de la curva (disco C4/C5), enganchado al hueso neck01


def ajustar_bezier(P):
    """Dos cúbicas (pivotes 0…MEDIO y MEDIO…final) con la tangente continua en el punto central. Devuelve los
    puntos de control (7), el parámetro de cada pivote a lo largo de toda la curva (0–1, por tramos) y el error."""
    Q1, t1 = _ajustar_tramo(P[:MEDIO + 1])
    dmid = Q1[3] - Q1[2]; dmid /= np.linalg.norm(dmid)
    Q2, t2 = _ajustar_tramo(P[MEDIO:], d0=dmid)
    Q = np.r_[Q1, Q2[1:]]
    B = np.r_[_bezier(Q1, t1), _bezier(Q2, t2)[1:]]
    err = np.linalg.norm(B - P, axis=1).max()
    return Q, B, err


def preparar_columna(arm, col):
    """Crea la curva enganchada y la cadena de huesos de la columna en el esqueleto «arm» (en su pose de reposo)."""
    P = pivotes()
    Q, B, err = ajustar_bezier(P)           # B: cabezas de los huesos sobre la curva (≤ «err» de los pivotes)
    ad = arm.data
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.view_layer.objects:
        o.select_set(o is arm)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = ad.edit_bones
    if 'anat_C7' not in eb:
        padre = eb['spine01']
        for i, k in enumerate(VERT_CADENA):
            b = eb.new('anat_' + k)
            b.head = Vector(B[i]); b.tail = Vector(B[i + 1]); b.roll = 0.0
            b.parent = padre; b.use_connect = i > 0
            r = eb.new('anat_' + k + '_r')
            r.head = b.head; r.tail = b.tail; r.roll = 0.0; r.parent = None
            padre = b
    bpy.ops.object.mode_set(mode='OBJECT')
    # vértebra rígida: el giro, mezcla del tórax y de la cabeza con el reparto anatómico (cuaterniones duales);
    # la posición, la del hueso de la cadena sobre la curva
    for k, f in ACUMULADO:
        if k not in VERT_CADENA:
            continue
        pb = arm.pose.bones['anat_' + k + '_r']
        for c in list(pb.constraints):
            pb.constraints.remove(c)
        c = pb.constraints.new('ARMATURE'); c.use_deform_preserve_volume = True
        for hb, w in (('spine01', 1 - f), ('head', f)):
            t = c.targets.new(); t.target = arm; t.subtarget = hb; t.weight = w
        c2 = pb.constraints.new('COPY_LOCATION'); c2.target = arm; c2.subtarget = 'anat_' + k
        c2.owner_space = c2.target_space = 'WORLD'
    # curva en el espacio del esqueleto: tórax, mitad del cuello (neck01) y cabeza
    cu = bpy.data.curves.new('columna_curva', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
    pts = sp.bezier_points
    for p in pts:
        p.handle_left_type = p.handle_right_type = 'FREE'
    pts[0].co = Vector(Q[0]); pts[0].handle_right = Vector(Q[1]); pts[0].handle_left = Vector(2 * Q[0] - Q[1])
    pts[1].co = Vector(Q[3]); pts[1].handle_left = Vector(Q[2]); pts[1].handle_right = Vector(Q[4])
    pts[2].co = Vector(Q[6]); pts[2].handle_left = Vector(Q[5]); pts[2].handle_right = Vector(2 * Q[6] - Q[5])
    ob = bpy.data.objects.new('columna_curva', cu); col.objects.link(ob)
    ob.parent = arm; ob.hide_render = True
    bpy.context.view_layer.update()
    for idx, hb in (([0, 1, 2], 'spine01'), ([3, 4, 5], 'neck01'), ([6, 7, 8], 'head')):
        h = ob.modifiers.new('gancho_' + hb, 'HOOK'); h.object = arm; h.subtarget = hb
        h.vertex_indices_set(idx)
        h.matrix_inverse = (arm.matrix_world @ ad.bones[hb].matrix_local).inverted() @ ob.matrix_world
    c = arm.pose.bones['anat_C1'].constraints.new('SPLINE_IK')
    c.target = ob; c.chain_count = len(VERT_CADENA)
    c.use_even_divisions = False; c.use_chain_offset = False; c.use_curve_radius = False
    c.y_scale_mode = 'FIT_CURVE'; c.xz_scale_mode = 'NONE'
    return Q, err


def pesos_columna(V):
    """Pesos de la columna para puntos de dentro: entre los huesos rígidos de las vértebras según la altura (en reposo);
    por debajo de C7/T1 el tórax (spine01) y por encima de los cóndilos la cabeza (head)."""
    P = pivotes()
    z = np.atleast_2d(V)[:, 2]
    nombres = ['spine01'] + ['anat_' + k + '_r' for k in VERT_CADENA] + ['head']
    # centro de cada hueso en altura: spine01 por debajo del primer pivote, cada vértebra entre sus dos pivotes
    zc = np.r_[P[0, 2] - 0.015, (P[:-1, 2] + P[1:, 2]) / 2, P[-1, 2] + 0.02]
    x = np.interp(z, zc, np.arange(len(nombres)))
    lo = np.floor(x).astype(int); fr = x - lo; hi = np.minimum(lo + 1, len(nombres) - 1)
    W = {}
    for j, n in enumerate(nombres):
        w = np.where(lo == j, 1 - fr, 0.0) + np.where((hi == j) & (hi != lo), fr, 0.0)
        if w.max() > 0:
            W[n] = w
    return W


def pesos_blandos(V, hondo=0.012):
    """Tejidos blandos: junto a la piel siguen a la piel (pesos_mh); a «hondo» o más, a la columna (pesos_columna)."""
    d, _ = dist_piel(V)
    a = np.clip(1 + d / hondo, 0, 1)[:, None]          # d < 0 dentro
    Wp, Wc = pesos_mh(V), pesos_columna(V)
    W = {}
    for b in set(Wp) | set(Wc):
        W[b] = a[:, 0] * Wp.get(b, 0) + (1 - a[:, 0]) * Wc.get(b, 0)
    return W


def _rigido(v):
    """Pesos iguales en toda la pieza (se mueve entera, sin deformarse): los del centro de la pieza."""
    W = pesos_mh(((v.min(0) + v.max(0)) / 2)[None])
    return {b: float(w[0]) for b, w in W.items()}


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
        return d, s, p
    U, Sv, Vt = np.linalg.svd(V - c, full_matrices=False)
    ax = Vt[0] * (1 if Vt[0][2] >= 0 else -1)
    pr = (V - c) @ ax
    s = (pr - pr.min()) / (np.ptp(pr) + 1e-9)
    return np.repeat(ax[None], len(V), 0), s, c


def _tendones(nombre, V, s):
    """0 = carne, 1 = tendón: los extremos de cada músculo y, en el trapecio, la aponeurosis en rombo de C6–T3."""
    def ss(x):
        x = np.clip(x, 0, 1)
        return x * x * (3 - 2 * x)
    if nombre.startswith('trapecio'):
        ax = np.abs(V[:, 0])
        zc = 1.505
        rombo = ax + 0.55 * np.abs(V[:, 2] - zc)
        t = 1 - ss((rombo - 0.020) / 0.008)
        t = np.maximum(t, (1 - ss((ax - 0.0012) / 0.0018)) * 0.8)      # línea media fina (rafe)
        return t
    if nombre.startswith(('esplenio', 'semiespinoso')):
        return 1 - ss((s - 0.0) / 0.08)
    return np.maximum(1 - ss(s / 0.07), 1 - ss((1 - s) / 0.07))


def _forma_tensa(ob, d, s, V):
    """Clave de forma «tenso»: el vientre se abomba ≈ 1,4 mm y el músculo se acorta un 3 % hacia su centro."""
    me = ob.data
    me.update()
    Nn = np.zeros(len(V) * 3); me.vertices.foreach_get('normal', Nn); Nn = Nn.reshape(-1, 3)
    ob.shape_key_add(name='base', from_mix=False)
    k = ob.shape_key_add(name='tenso', from_mix=False)
    vientre = np.sin(np.pi * np.clip(s, 0, 1)) ** 0.8
    c = V.mean(0)
    along = ((c - V) * d).sum(1)[:, None] * d
    nv = V + Nn * (0.0014 * vientre)[:, None] + along * 0.03
    k.data.foreach_set('co', nv.astype(np.float32).ravel())
    k.slider_min = -1.0
    k.value = 0.0


# ------------------------------------------------------------------------------------------------------ construir
def construir(arm, cuerpo=None, col=None, cuerpo_piel=True, contexto=True, extras=()):
    """Crea huesos, discos y músculos dentro del cuerpo, pegados al esqueleto «arm» de MakeHuman (los mismos nombres de
    huesos: head, neck01–03, spine01, clavicle.L/R, shoulder01.L/R…). Cada pieza lleva los pesos de la piel de alrededor
    (pesos_mh): el cráneo va con «head», cada vértebra entera con los pesos de su altura, los discos entre la vértebra de
    encima y la de debajo, y los músculos vértice a vértice. Si se da el cuerpo, su piel se envuelve con «revelar_piel»."""
    col = col or coleccion('anatomia')
    A = {'arm': arm, 'cuerpo': cuerpo, 'obj': {}, 'mat_musc': {}, 'rigidos': {}}
    A['bezier'], err = preparar_columna(arm, col)
    print(f'columna: la curva pasa a ≤ {err * 1000:.1f} mm de los pivotes')
    hueso = mat_hueso(); disco = mat_disco()
    fijo = {'clavicula_d': 'clavicle.R', 'clavicula_i': 'clavicle.L', 'escapula_d': 'shoulder01.R', 'escapula_i': 'shoulder01.L'}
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
            W = {'head': 1.0}
        elif n in fijo:
            W = {fijo[n]: 1.0}
        elif n in VERT_CADENA:
            W = {'anat_' + n + '_r': 1.0}
        elif n in ('T1', 'T2', 'T3'):
            W = {'spine01': 1.0}
        elif n == 'hioides':
            Wc = pesos_columna(((v.min(0) + v.max(0)) / 2)[None])
            W = {b: float(w[0]) for b, w in Wc.items()}
        else:
            W = _rigido(v)
        A['rigidos'][n] = W
        _aplicar_pesos(ob, arm, W)
        A['obj'][n] = ob
    # discos: arriba con la vértebra de encima, abajo con la de debajo
    vecinos = {'disco_C2': ('C3', 'C2'), 'disco_C3': ('C4', 'C3'), 'disco_C4': ('C5', 'C4'), 'disco_C5': ('C6', 'C5'),
               'disco_C6': ('C7', 'C6'), 'disco_C7': ('T1', 'C7'), 'disco_T1': ('T2', 'T1'), 'disco_T2': ('T3', 'T2'),
               'disco_T3': (None, 'T3')}
    for n in DISCOS:
        v, f = pieza(n)
        ob = malla(n, v, f, col)
        ob.data.materials.append(disco)
        atributo(ob.data, 'rest', v)
        lo, hi = vecinos[n]
        z = v[:, 2]; s = np.clip((z - z.min()) / (np.ptp(z) + 1e-9), 0, 1)
        s = s * s * (3 - 2 * s)
        Wl = A['rigidos'][lo] if lo else {'spine01': 1.0}
        Wh = A['rigidos'][hi]
        W = {}
        for b_, w in Wl.items():
            W[b_] = W.get(b_, 0) + w * (1 - s)
        for b_, w in Wh.items():
            W[b_] = W.get(b_, 0) + w * s
        _aplicar_pesos(ob, arm, W)
        A['obj'][n] = ob
    cart = mat_traquea()
    for n in DELANTE[:2]:
        v, f = pieza(n, blando=True)
        ob = malla(n, v, f, col)
        ob.data.materials.append(cart)
        atributo(ob.data, 'rest', v)
        _aplicar_pesos(ob, arm, pesos_blandos(v, hondo=0.02))
        A['obj'][n] = ob
    for n in MUSCULOS + PROFUNDOS + ['esofago']:
        v, f = pieza(n, blando=True)
        ob = malla(n, v, f, col)
        mm = mat_musculo(n)
        ob.data.materials.append(mm)
        d, s, c0 = _fibras(n, v)
        atributo(ob.data, 'rest', v); atributo(ob.data, 'fibra', d); atributo(ob.data, 'rloc', v - c0)
        atributo(ob.data, 'tendon', _tendones(n, v, s), 'FLOAT')
        _forma_tensa(ob, d, s, v)
        # los de delante (esternocleidomastoideo, esófago) siguen más a la piel: al doblar, la garganta se comprime
        _aplicar_pesos(ob, arm, pesos_blandos(v, hondo=0.02 if n.startswith(('esternocleido', 'esofago')) else 0.012))
        A['obj'][n] = ob; A['mat_musc'][n] = mm
    if cuerpo is not None and 'rest' not in cuerpo.data.attributes:
        V = np.zeros(len(cuerpo.data.vertices) * 3); cuerpo.data.vertices.foreach_get('co', V)
        atributo(cuerpo.data, 'rest', V.reshape(-1, 3))       # reposo en el espacio del esqueleto (para la ventana)
    if cuerpo is not None and cuerpo_piel:
        if not cuerpo.data.materials:
            cuerpo.data.materials.append(mat_piel_provisional())
        for mt in cuerpo.data.materials:
            envolver_piel(mt)
    # ropa que llega al cuello (la camiseta de la persona): también translúcida en la zona
    A['pieles_extra'] = []
    for ob in extras:
        if ob is None:
            continue
        if 'rest' not in ob.data.attributes:
            V = np.zeros(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', V)
            atributo(ob.data, 'rest', V.reshape(-1, 3))
        for mt in ob.data.materials:
            envolver_piel(mt); A['pieles_extra'].append(mt)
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
        R = Matrix.Rotation(math.radians(a * t), 3, 'X')    # +X: la cabeza va hacia −Y (delante)
        pb.rotation_quaternion = (ml.inverted() @ R @ ml).to_quaternion()


def angulo_cuello(A):
    """Flexión acumulada (grados, + hacia delante) de cada vértebra y del cráneo respecto al tórax (spine01), y el
    hueco entre C1 y los cóndilos (mm): para comprobar las posturas."""
    arm = A['arm']
    bpy.context.view_layer.update()

    def giro(b):
        pb = arm.pose.bones[b]; rb = arm.data.bones[b]
        R = pb.matrix.to_3x3() @ rb.matrix_local.to_3x3().inverted()
        return R
    Rt = giro('spine01')
    out = {}
    for k in VERT_CADENA + ['head']:
        b = 'head' if k == 'head' else 'anat_' + k + '_r'
        R = Rt.inverted() @ giro(b)
        e = R.to_euler('XYZ')
        out[k] = round(math.degrees(e.x), 1)
    # continuidad: final de la cadena (cola de anat_C1) frente al punto de los cóndilos llevado por la cabeza
    occ = Vector(pivotes()[-1])
    hb = arm.pose.bones['head']; rb = arm.data.bones['head']
    occ_cab = hb.matrix @ rb.matrix_local.inverted() @ occ
    out['hueco_C1_mm'] = round((arm.pose.bones['anat_C1'].tail - occ_cab).length * 1000, 1)
    return out


# ------------------------------------------------------------------------------------------------------- efectos
CENTROS = {
    # centro de la ventana en la piel (reposo del cuerpo) y radio final: a un lado del cuello o en la nuca
    # (sin llegar a la mandíbula ni a la oreja: con piel no hay huesos de la cara detrás)
    'lado_d': ((-0.055, -0.008, 1.555), 0.062, (1.0, 1.15, 1.15)),
    'lado_i': ((0.055, -0.008, 1.555), 0.062, (1.0, 1.15, 1.15)),
    'nuca': ((0.0, 0.035, 1.540), 0.068, (1.6, 1.0, 1.05)),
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
    """La piel del cuello se vuelve translúcida desde el centro (t 0 → 1), con un fundido suave de 2,5 cm, sin estelas ni brillos.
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
